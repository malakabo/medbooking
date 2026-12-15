package net.malak.authservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import net.malak.authservice.dto.*;
import net.malak.authservice.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
    @PostMapping("/register/doctor")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse registerDoctor(@Valid @RequestBody RegisterRequest request) {
        return authService.registerDoctor(request);
    }
    @PostMapping("/secretaries")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse registerSecretary(@RequestHeader("X-User-Id") Long userId,
                                          @RequestHeader("X-User-Role") String role,
                                          @Valid @RequestBody RegisterRequest request) {
        if (!"MEDECIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return authService.registerSecretary(userId, request);
    }
}
