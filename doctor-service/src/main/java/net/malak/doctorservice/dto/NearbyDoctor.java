package net.malak.doctorservice.dto;

public record NearbyDoctor(Long id, String fullName, String specialty, String address,
                           String city, String phone, Double latitude, Double longitude,
                           double distanceKm, boolean availableToday) {}