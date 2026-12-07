package net.malak.authservice.service;

import lombok.RequiredArgsConstructor;
import net.malak.authservice.dto.*;
import net.malak.authservice.entity.*;
import net.malak.authservice.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email déjà utilisé");
        }
        User user = userRepository.save(User.builder()
                .fullName(request.fullName())
                .email(request.email())
                .password(passwordEncoder.encode(request.password()))
                .phone(request.phone())
                .role(Role.PATIENT) // le client ne choisit jamais son rôle
                .build());
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }
}