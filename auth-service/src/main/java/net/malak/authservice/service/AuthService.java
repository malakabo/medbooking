package net.malak.authservice.service;

import lombok.RequiredArgsConstructor;
import net.malak.authservice.dto.*;
import net.malak.authservice.entity.*;
import net.malak.authservice.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserResponse register(RegisterRequest request) {
        return createUser(request, Role.PATIENT, null);
    }

    public UserResponse registerDoctor(RegisterRequest request) {
        return createUser(request, Role.MEDECIN, null);
    }

    public UserResponse registerSecretary(Long doctorUserId, RegisterRequest request) {
        return createUser(request, Role.SECRETAIRE, doctorUserId);
    }

    private UserResponse createUser(RegisterRequest request, Role role, Long employerId) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email déjà utilisé");
        }
        User user = userRepository.save(User.builder()
                .fullName(request.fullName())
                .email(request.email())
                .password(passwordEncoder.encode(request.password()))
                .phone(request.phone())
                .role(role)
                .employerId(employerId)
                .build());
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .filter(u -> passwordEncoder.matches(request.password(), u.getPassword()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Email ou mot de passe incorrect"));

        return new AuthResponse(jwtService.generateToken(user), user.getFullName(), user.getRole());
    }
    public List<UserResponse> secretariesOf(Long doctorUserId) {
        return userRepository.findByEmployerId(doctorUserId).stream()
                .map(u -> new UserResponse(u.getId(), u.getFullName(), u.getEmail(), u.getRole()))
                .toList();
    }
}