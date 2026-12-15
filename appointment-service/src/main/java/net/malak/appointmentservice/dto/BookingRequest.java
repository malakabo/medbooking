package net.malak.appointmentservice.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalTime;

public record BookingRequest(
        @NotNull Long doctorId,
        @NotNull LocalDate date,
        @NotNull LocalTime startTime,
        @NotBlank String patientName,
        String patientPhone,
        String reason
) {}