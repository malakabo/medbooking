package net.malak.authservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import net.malak.authservice.dto.*;
import net.malak.authservice.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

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
}
