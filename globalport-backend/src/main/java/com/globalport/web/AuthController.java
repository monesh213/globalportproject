package com.globalport.web;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.globalport.model.AppUser;
import com.globalport.model.Role;
import com.globalport.repo.UserRepository;
import com.globalport.security.JwtService;
import com.globalport.service.Views;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Duration;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    record Register(@NotBlank @Size(max = 100) String name, @NotBlank @Email String email,
            @Size(min = 8, max = 72) @NotNull String password, @Pattern(regexp = "candidate|recruiter") @NotNull String role) {}

    record Login(@NotBlank String email, @NotBlank String password) {}

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final Views views;
    private final Cache<String, Integer> failures = Caffeine.newBuilder().expireAfterWrite(Duration.ofMinutes(15)).maximumSize(10_000).build();

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt, Views views) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.views = views;
    }

    @PostMapping("/register")
    Map<String, Object> register(@Valid @RequestBody Register body) {
        String email = body.email().trim().toLowerCase();
        if (users.findByEmail(email).isPresent()) throw ApiError.bad("An account with this email already exists.");
        AppUser u = new AppUser();
        u.name = body.name().trim();
        u.email = email;
        u.role = Role.valueOf(body.role().toUpperCase()); // the pattern above rules out ADMIN
        u.passwordHash = encoder.encode(body.password());
        users.save(u);
        views.log("New " + body.role() + ": " + email);
        return session(u);
    }

    @PostMapping("/login")
    Map<String, Object> login(@Valid @RequestBody Login body) {
        String email = body.email().trim().toLowerCase();
        if (failures.asMap().getOrDefault(email, 0) >= 5) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Try again in 15 minutes.");
        }
        AppUser u = users.findByEmail(email).filter(x -> encoder.matches(body.password(), x.passwordHash)).orElse(null);
        if (u == null) {
            failures.asMap().merge(email, 1, Integer::sum);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password.");
        }
        if (u.suspended) throw ApiError.forbidden("This account is suspended.");
        failures.invalidate(email);
        return session(u);
    }

    private Map<String, Object> session(AppUser u) {
        return Map.of("token", jwt.create(u.id), "user", views.user(u));
    }
}
