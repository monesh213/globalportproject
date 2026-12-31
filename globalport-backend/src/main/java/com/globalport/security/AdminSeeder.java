package com.globalport.security;

import com.globalport.model.AppUser;
import com.globalport.model.Role;
import com.globalport.repo.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the single owner account from environment variables. */
@Component
public class AdminSeeder implements ApplicationRunner {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final String email;
    private final String password;

    public AdminSeeder(UserRepository users, PasswordEncoder encoder,
            @Value("${app.admin.email}") String email, @Value("${app.admin.password}") String password) {
        this.users = users;
        this.encoder = encoder;
        this.email = email.trim().toLowerCase();
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.existsByRole(Role.ADMIN)) return;
        if (password.length() < 12) throw new IllegalStateException("ADMIN_PASSWORD needs 12 characters or more");
        if (users.findByEmail(email).isPresent()) throw new IllegalStateException("ADMIN_EMAIL already belongs to another account");
        AppUser admin = new AppUser();
        admin.email = email;
        admin.name = "Owner";
        admin.role = Role.ADMIN;
        admin.passwordHash = encoder.encode(password);
        users.save(admin);
    }
}
