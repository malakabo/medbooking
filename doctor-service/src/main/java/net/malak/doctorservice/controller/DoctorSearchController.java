package net.malak.doctorservice.controller;

import net.malak.doctorservice.dto.NearbyDoctor;
import net.malak.doctorservice.entity.*;
import net.malak.doctorservice.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/doctors")
public class DoctorSearchController {

    private final DoctorRepository doctors;
    private final AvailabilityRepository availabilities;

    public DoctorSearchController(DoctorRepository doctors, AvailabilityRepository availabilities) {
        this.doctors = doctors;
        this.availabilities = availabilities;
    }

    @GetMapping("/nearby")
    public List<NearbyDoctor> nearby(@RequestParam("lat") double lat,
                                     @RequestParam("lng") double lng,
                                     @RequestParam(name = "radiusKm", defaultValue = "10") double radiusKm) {
        DayOfWeek today = LocalDate.now(ZoneId.of("Africa/Casablanca")).getDayOfWeek();
        Set<Long> availableToday = availabilities.findByDayOfWeek(today).stream()
                .map(Availability::getDoctorId)
                .collect(Collectors.toSet());

        return doctors.findByStatus(DoctorStatus.VALIDE).stream()
                .map(d -> new NearbyDoctor(d.getId(), d.getFullName(), d.getSpecialty(), d.getAddress(),
                        d.getCity(), d.getPhone(), d.getLatitude(), d.getLongitude(),
                        Math.round(distanceKm(lat, lng, d.getLatitude(), d.getLongitude()) * 10) / 10.0,
                        availableToday.contains(d.getId())))
                .filter(n -> n.distanceKm() <= radiusKm)
                .sorted(Comparator.comparingDouble(NearbyDoctor::distanceKm))
                .toList();
    }

    // Fiche d'un médecin validé (page de prise de rendez-vous)
    @GetMapping("/{id}")
    public Doctor one(@PathVariable("id") Long id) {
        return doctors.findById(id)
                .filter(d -> d.getStatus() == DoctorStatus.VALIDE)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    // Distance entre deux points GPS (formule de Haversine)
    private double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371 * 2 * Math.asin(Math.sqrt(a));
    }
}