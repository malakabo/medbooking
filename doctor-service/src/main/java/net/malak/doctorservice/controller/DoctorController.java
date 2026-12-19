package net.malak.doctorservice.controller;

import jakarta.validation.Valid;
import net.malak.doctorservice.dto.DoctorRequest;
import net.malak.doctorservice.entity.*;
import net.malak.doctorservice.repository.DoctorRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final DoctorRepository repository;

    public DoctorController(DoctorRepository repository) {
        this.repository = repository;
    }

    // Le médecin crée son profil
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Doctor create(@RequestHeader("X-User-Id") Long userId,
                         @RequestHeader("X-User-Role") String role,
                         @Valid @RequestBody DoctorRequest r) {
        requireRole(role, "MEDECIN");
        if (repository.existsByUserId(userId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Profil déjà créé");
        }
        Doctor d = new Doctor();
        d.setUserId(userId);
        d.setFullName(r.fullName());
        d.setSpecialty(r.specialty());
        d.setAddress(r.address());
        d.setCity(r.city());
        d.setPhone(r.phone());
        d.setLatitude(r.latitude());
        d.setLongitude(r.longitude());
        return repository.save(d);
    }

    // Médecins visibles : seulement les validés
    @GetMapping
    public List<Doctor> list() {
        return repository.findByStatus(DoctorStatus.VALIDE);
    }

    @GetMapping("/pending")
    public List<Doctor> pending(@RequestHeader("X-User-Role") String role) {
        requireRole(role, "ADMIN");
        return repository.findByStatus(DoctorStatus.EN_ATTENTE);
    }

    @PutMapping("/{id}/status")
    public Doctor updateStatus(@PathVariable("id") Long id,
                               @RequestParam("value") DoctorStatus value,
                               @RequestHeader("X-User-Role") String role) {
        requireRole(role, "ADMIN");
        Doctor d = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        d.setStatus(value);
        return repository.save(d);
    }

    private void requireRole(String actual, String expected) {
        if (!expected.equals(actual)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }
    @GetMapping("/by-user/{userId}")
    public Doctor byUser(@PathVariable("userId") Long userId) {
        return repository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
    @GetMapping("/me")
    public Doctor me(@RequestHeader("X-User-Id") Long userId,
                     @RequestHeader("X-User-Role") String role) {
        requireRole(role, "MEDECIN");
        return repository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}