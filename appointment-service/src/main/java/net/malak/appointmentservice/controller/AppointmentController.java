package net.malak.appointmentservice.controller;

import jakarta.validation.Valid;
import net.malak.appointmentservice.dto.*;
import net.malak.appointmentservice.entity.Appointment;
import net.malak.appointmentservice.service.AppointmentService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService service;

    public AppointmentController(AppointmentService service) {
        this.service = service;
    }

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

    @PutMapping("/{id}/cancel")
    public Appointment cancel(@PathVariable("id") Long id,
                              @RequestHeader("X-User-Id") Long userId,
                              @RequestHeader("X-User-Role") String role) {
        requirePatient(role);
        return service.cancelByPatient(userId, id);
    }

    private void requirePatient(String role) {
        if (!"PATIENT".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }
}