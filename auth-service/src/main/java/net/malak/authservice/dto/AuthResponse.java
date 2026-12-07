package net.malak.authservice.dto;

import net.malak.authservice.entity.Role;

public record AuthResponse(String token, String fullName, Role role) {}