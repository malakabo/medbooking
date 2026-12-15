package net.malak.appointmentservice.dto;

import java.time.LocalTime;

public record Slot(LocalTime startTime, LocalTime endTime) {}