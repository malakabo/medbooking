package net.malak.appointmentservice.service;

import net.malak.appointmentservice.dto.*;
import net.malak.appointmentservice.entity.*;
import net.malak.appointmentservice.repository.AppointmentRepository;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;

@Service
public class AppointmentService {

    private static final ZoneId ZONE = ZoneId.of("Africa/Casablanca");
    private static final List<AppointmentStatus> ACTIVE =
            List.of(AppointmentStatus.EN_ATTENTE, AppointmentStatus.CONFIRME);

    private final AppointmentRepository repository;
    private final RestClient doctorClient;

    public AppointmentService(AppointmentRepository repository, RestClient.Builder builder) {
        this.repository = repository;
        // "doctor-service" est résolu par Eureka (communication synchrone entre services)
        this.doctorClient = builder.baseUrl("http://doctor-service").build();
    }

    // Créneaux libres d'un médecin pour une date donnée
    public List<Slot> freeSlots(Long doctorId, LocalDate date) {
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
}