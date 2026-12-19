package net.malak.appointmentservice.service;

import net.malak.appointmentservice.dto.*;
import net.malak.appointmentservice.entity.*;
import net.malak.appointmentservice.repository.*;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;

@Service
public class AppointmentService {

    private static final ZoneId ZONE = ZoneId.of("Africa/Casablanca");
    private static final Set<AppointmentStatus> ACTIVE =
            Set.of(AppointmentStatus.EN_ATTENTE, AppointmentStatus.CONFIRME);

    private final AppointmentRepository repository;
    private final BlockedDayRepository blockedDays;
    private final RestClient doctorClient;

    public AppointmentService(AppointmentRepository repository, BlockedDayRepository blockedDays,
                              RestClient.Builder builder) {
        this.repository = repository;
        this.blockedDays = blockedDays;
        // "doctor-service" est résolu par Eureka (communication synchrone entre services)
        this.doctorClient = builder.baseUrl("http://doctor-service").build();
    }

    // ---------- Patient ----------

    public List<Slot> freeSlots(Long doctorId, LocalDate date) {
        if (blockedDays.existsByDoctorIdAndDate(doctorId, date)) {
            return List.of(); // journée bloquée (empêchement du médecin)
        }

        List<AvailabilityDto> schedule;
        try {
            schedule = doctorClient.get()
                    .uri("/api/doctors/{id}/availability", doctorId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<AvailabilityDto>>() {});
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "doctor-service indisponible");
        }
        if (schedule == null) schedule = List.of();

        Set<LocalTime> taken = new HashSet<>();
        repository.findByDoctorIdAndDateAndStatusIn(doctorId, date, ACTIVE)
                .forEach(a -> taken.add(a.getStartTime()));

        LocalDateTime now = LocalDateTime.now(ZONE);
        List<Slot> slots = new ArrayList<>();
        for (AvailabilityDto a : schedule) {
            if (a.dayOfWeek() != date.getDayOfWeek()) continue;
            int step = a.slotMinutes() == null ? 30 : a.slotMinutes();
            LocalTime t = a.startTime();
            while (!t.plusMinutes(step).isAfter(a.endTime())) {
                boolean past = LocalDateTime.of(date, t).isBefore(now);
                if (!past && !taken.contains(t)) {
                    slots.add(new Slot(t, t.plusMinutes(step)));
                }
                t = t.plusMinutes(step);
            }
        }
        slots.sort(Comparator.comparing(Slot::startTime));
        return slots;
    }

    public Appointment book(Long patientId, BookingRequest r) {
        Slot slot = freeSlots(r.doctorId(), r.date()).stream()
                .filter(s -> s.startTime().equals(r.startTime()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Créneau indisponible"));

        Appointment a = new Appointment();
        a.setDoctorId(r.doctorId());
        a.setPatientId(patientId);
        a.setPatientName(r.patientName());
        a.setPatientPhone(r.patientPhone());
        a.setReason(r.reason());
        a.setDate(r.date());
        a.setStartTime(slot.startTime());
        a.setEndTime(slot.endTime());
        return repository.save(a);
    }

    public List<Appointment> mine(Long patientId) {
        return repository.findByPatientIdOrderByDateDescStartTimeDesc(patientId);
    }

    public Appointment cancelByPatient(Long patientId, Long appointmentId) {
        Appointment a = repository.findById(appointmentId)
                .filter(x -> x.getPatientId().equals(patientId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!ACTIVE.contains(a.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce rendez-vous ne peut plus être annulé");
        }
        a.setStatus(AppointmentStatus.ANNULE);
        return repository.save(a);
    }

    // ---------- Secrétaire / médecin ----------

    // Retrouve l'id du profil médecin à partir du compte connecté
    public Long resolveDoctorId(String role, Long userId, Long employerId) {
        Long doctorUserId;
        if ("SECRETAIRE".equals(role) && employerId != null) {
            doctorUserId = employerId;
        } else if ("MEDECIN".equals(role)) {
            doctorUserId = userId;
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        try {
            DoctorRef doctor = doctorClient.get()
                    .uri("/api/doctors/by-user/{id}", doctorUserId)
                    .retrieve()
                    .body(DoctorRef.class);
            if (doctor == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil médecin introuvable");
            }
            return doctor.id();
        } catch (HttpClientErrorException.NotFound e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil médecin introuvable");
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "doctor-service indisponible");
        }
    }

    public List<Appointment> forDay(Long doctorId, LocalDate date) {
        return repository.findByDoctorIdAndDateOrderByStartTimeAsc(doctorId, date);
    }

    public Appointment transition(Long doctorId, Long appointmentId,
                                  Set<AppointmentStatus> allowedFrom, AppointmentStatus to) {
        Appointment a = repository.findById(appointmentId)
                .filter(x -> x.getDoctorId().equals(doctorId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!allowedFrom.contains(a.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Transition impossible depuis le statut " + a.getStatus());
        }
        a.setStatus(to);
        return repository.save(a);
    }

    public Appointment cancelByStaff(Long doctorId, Long appointmentId) {
        return transition(doctorId, appointmentId, ACTIVE, AppointmentStatus.ANNULE);
    }

    // Empêchement du médecin : annule tous les rendez-vous du jour et bloque la journée
    @Transactional
    public int dayOff(Long doctorId, LocalDate date) {
        List<Appointment> active = repository.findByDoctorIdAndDateAndStatusIn(doctorId, date, ACTIVE);
        active.forEach(a -> a.setStatus(AppointmentStatus.ANNULE));
        repository.saveAll(active);

        if (!blockedDays.existsByDoctorIdAndDate(doctorId, date)) {
            BlockedDay blocked = new BlockedDay();
            blocked.setDoctorId(doctorId);
            blocked.setDate(date);
            blockedDays.save(blocked);
        }
        return active.size();
    }

    @Transactional
    public void reopenDay(Long doctorId, LocalDate date) {
        blockedDays.deleteByDoctorIdAndDate(doctorId, date);
    }

    public boolean isBlocked(Long doctorId, LocalDate date) {
        return blockedDays.existsByDoctorIdAndDate(doctorId, date);
    }
}