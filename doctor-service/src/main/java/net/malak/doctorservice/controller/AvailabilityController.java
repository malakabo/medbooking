package net.malak.doctorservice.controller;

import net.malak.doctorservice.dto.AvailabilityRequest;
import net.malak.doctorservice.entity.*;
import net.malak.doctorservice.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/doctors")
public class AvailabilityController {

    private final DoctorRepository doctors;
    private final AvailabilityRepository availabilities;

    public AvailabilityController(DoctorRepository doctors, AvailabilityRepository availabilities) {
        this.doctors = doctors;
        this.availabilities = availabilities;
    }

    // Horaires publics d'un médecin
    @GetMapping("/{id}/availability")
    public List<Availability> get(@PathVariable("id") Long id) {
        return availabilities.findByDoctorId(id);
    }

    // Le médecin remplace tout son planning hebdomadaire
    @PutMapping("/me/availability")
    @Transactional
    public List<Availability> replace(@RequestHeader("X-User-Id") Long userId,
                                      @RequestHeader("X-User-Role") String role,
                                      @RequestBody List<AvailabilityRequest> slots) {
        if (!"MEDECIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        Doctor doctor = doctors.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Créez d'abord votre profil"));

        List<Availability> entities = slots.stream().map(s -> {
            if (s.dayOfWeek() == null || s.startTime() == null || s.endTime() == null
                    || !s.endTime().isAfter(s.startTime())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Horaire invalide");
            }
            Availability a = new Availability();
            a.setDoctorId(doctor.getId());
            a.setDayOfWeek(s.dayOfWeek());
            a.setStartTime(s.startTime());
            a.setEndTime(s.endTime());
            a.setSlotMinutes(s.slotMinutes() == null || s.slotMinutes() < 10 ? 30 : s.slotMinutes());
            return a;
        }).toList();

        availabilities.deleteByDoctorId(doctor.getId());
        return availabilities.saveAll(entities);
    }
}