package net.malak.appointmentservice.dto;

import java.time.DayOfWeek;
import java.time.LocalTime;

public record AvailabilityDto(DayOfWeek dayOfWeek, LocalTime startTime,
                              LocalTime endTime, Integer slotMinutes) {}