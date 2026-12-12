package net.malak.doctorservice.dto;

import java.time.DayOfWeek;
import java.time.LocalTime;

public record AvailabilityRequest(DayOfWeek dayOfWeek, LocalTime startTime,
                                  LocalTime endTime, Integer slotMinutes) {}