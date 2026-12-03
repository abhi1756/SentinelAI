package com.sentinelai.auth.controller;

import com.sentinelai.auth.model.Role;
import com.sentinelai.auth.model.User;
import com.sentinelai.auth.repository.UserRepository;
import com.sentinelai.auth.service.JwtService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthController(UserRepository userRepository, JwtService jwtService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String password = request.get("password");

        if (username == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username and password are required"));
        }

        return userRepository.findByUsername(username)
                .filter(user -> passwordEncoder.matches(password, user.getPassword()) && user.isEnabled())
                .map(user -> {
                    String token = jwtService.generateToken(user.getUsername(), user.getRole().name());
                    Map<String, Object> resp = new HashMap<>();
                    resp.put("token", token);
                    resp.put("username", user.getUsername());
                    resp.put("fullName", user.getFullName());
                    resp.put("role", user.getRole().name());
                    return ResponseEntity.ok((Object) resp);
                })
                .orElseGet(() -> ResponseEntity.status(401).body(Map.of("error", "Invalid credentials or account disabled")));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(401).body(Map.of("error", "Missing or invalid token"));
        }
        String token = authHeader.substring(7);
        if (!jwtService.isTokenValid(token)) {
            return ResponseEntity.status(401).body(Map.of("error", "Expired or invalid token"));
        }
        String username = jwtService.extractUsername(token);
        return userRepository.findByUsername(username)
                .map(user -> ResponseEntity.ok((Object) Map.of(
                        "username", user.getUsername(),
                        "fullName", user.getFullName(),
                        "role", user.getRole().name()
                )))
                .orElseGet(() -> ResponseEntity.status(404).body(Map.of("error", "User not found")));
    }

    @Bean
    public CommandLineRunner initUsers() {
        return args -> {
            if (!userRepository.existsByUsername("admin")) {
                User admin = new User("admin", passwordEncoder.encode("admin123"), "System Administrator", Role.ROLE_ADMIN);
                userRepository.save(admin);
            }
            if (!userRepository.existsByUsername("analyst")) {
                User analyst = new User("analyst", passwordEncoder.encode("analyst123"), "Security Analyst", Role.ROLE_ANALYST);
                userRepository.save(analyst);
            }
        };
    }
}
