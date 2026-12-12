package net.malak.doctorservice.dto;

import jakarta.validation.constraints.*;

public record DoctorRequest(
        @NotBlank String fullName,
        @NotBlank String specialty,
        @NotBlank String address,
        @NotBlank String city,
        String phone,
        @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude
) {}