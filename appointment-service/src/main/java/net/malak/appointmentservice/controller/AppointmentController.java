package net.malak.appointmentservice.controller;

import jakarta.validation.Valid;
import net.malak.appointmentservice.dto.*;
import net.malak.appointmentservice.entity.*;
import net.malak.appointmentservice.service.AppointmentService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService service;

    public AppointmentController(AppointmentService service) {
        this.service = service;
    }

    // ---------- Patient ----------

    @GetMapping("/slots")
    public List<Slot> slots(@RequestParam("doctorId") Long doctorId,
                            @RequestParam("date") LocalDate date) {
        return service.freeSlots(doctorId, date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Appointment book(@RequestHeader("X-User-Id") Long userId,
                            @RequestHeader("X-User-Role") String role,
                            @Valid @RequestBody BookingRequest request) {
        requirePatient(role);
        return service.book(userId, request);
    }

    @GetMapping("/mine")
    public List<Appointment> mine(@RequestHeader("X-User-Id") Long userId,
                                  @RequestHeader("X-User-Role") String role) {
        requirePatient(role);
        return service.mine(userId);
    }

    // Annulation : par le patient (son rendez-vous) ou par le cabinet
    @PutMapping("/{id}/cancel")
    public Appointment cancel(@PathVariable("id") Long id,
                              @RequestHeader("X-User-Id") Long userId,
                              @RequestHeader("X-User-Role") String role,
                              @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        if ("PATIENT".equals(role)) {
            return service.cancelByPatient(userId, id);
        }
        return service.cancelByStaff(service.resolveDoctorId(role, userId, employerId), id);
    }

    // ---------- Secrétaire / médecin ----------

    @GetMapping("/manage")
    public List<Appointment> manage(@RequestParam("date") LocalDate date,
                                    @RequestHeader("X-User-Id") Long userId,
                                    @RequestHeader("X-User-Role") String role,
                                    @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        return service.forDay(service.resolveDoctorId(role, userId, employerId), date);
    }

    @PutMapping("/{id}/confirm")
    public Appointment confirm(@PathVariable("id") Long id,
                               @RequestHeader("X-User-Id") Long userId,
                               @RequestHeader("X-User-Role") String role,
                               @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        Long doctorId = service.resolveDoctorId(role, userId, employerId);
        return service.transition(doctorId, id, Set.of(AppointmentStatus.EN_ATTENTE), AppointmentStatus.CONFIRME);
    }

    @PutMapping("/{id}/refuse")
    public Appointment refuse(@PathVariable("id") Long id,
                              @RequestHeader("X-User-Id") Long userId,
                              @RequestHeader("X-User-Role") String role,
                              @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        Long doctorId = service.resolveDoctorId(role, userId, employerId);
        return service.transition(doctorId, id, Set.of(AppointmentStatus.EN_ATTENTE), AppointmentStatus.REFUSE);
    }

    @PutMapping("/{id}/complete")
    public Appointment complete(@PathVariable("id") Long id,
                                @RequestHeader("X-User-Id") Long userId,
                                @RequestHeader("X-User-Role") String role,
                                @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        Long doctorId = service.resolveDoctorId(role, userId, employerId);
        return service.transition(doctorId, id, Set.of(AppointmentStatus.CONFIRME), AppointmentStatus.TERMINE);
    }

    // Empêchement du médecin : annule la journée et la bloque
    @PostMapping("/day-off")
    public Map<String, Integer> dayOff(@RequestParam("date") LocalDate date,
                                       @RequestHeader("X-User-Id") Long userId,
                                       @RequestHeader("X-User-Role") String role,
                                       @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        Long doctorId = service.resolveDoctorId(role, userId, employerId);
        return Map.of("cancelled", service.dayOff(doctorId, date));
    }

    // Rouvre une journée bloquée
    @DeleteMapping("/day-off")
    public Map<String, String> reopen(@RequestParam("date") LocalDate date,
                                      @RequestHeader("X-User-Id") Long userId,
                                      @RequestHeader("X-User-Role") String role,
                                      @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        service.reopenDay(service.resolveDoctorId(role, userId, employerId), date);
        return Map.of("status", "reopened");
    }

    @GetMapping("/day-off")
    public Map<String, Boolean> isDayOff(@RequestParam("date") LocalDate date,
                                         @RequestHeader("X-User-Id") Long userId,
                                         @RequestHeader("X-User-Role") String role,
                                         @RequestHeader(name = "X-Employer-Id", required = false) Long employerId) {
        Long doctorId = service.resolveDoctorId(role, userId, employerId);
        return Map.of("blocked", service.isBlocked(doctorId, date));
    }

    private void requirePatient(String role) {
        if (!"PATIENT".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }
}