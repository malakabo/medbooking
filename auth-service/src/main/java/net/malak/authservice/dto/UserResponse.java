package net.malak.authservice.dto;

import net.malak.authservice.entity.Role;

public record UserResponse(Long id, String fullName, String email, Role role) {}
