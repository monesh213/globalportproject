package com.globalport.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.globalport.model.*;
import com.globalport.repo.*;
import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import com.globalport.service.PublicService;

/**
 * Demo data: six made-up companies, one approved HR account each, and 400 IT jobs.
 * Runs only with SEED_DEMO=true. Keep it off on a public server.
 */
@Component
@ConditionalOnProperty(name = "app.seed.demo", havingValue = "true")
public class DemoSeeder implements ApplicationRunner {
    private final UserRepository users;
    private final JobRepository jobs;
    private final PasswordEncoder encoder;
    private final ObjectMapper json;
    private final String password;
    private final TransactionTemplate transaction;
    private final PublicService publicService;

    public DemoSeeder(UserRepository users, JobRepository jobs, PasswordEncoder encoder, ObjectMapper json,
            @Value("${app.seed.password}") String password, TransactionTemplate transaction, PublicService publicService) {
        this.users = users;
        this.jobs = jobs;
        this.encoder = encoder;
        this.json = json;
        this.password = password;
        this.transaction = transaction;
        this.publicService = publicService;
    }

    @Override
    public void run(ApplicationArguments args) throws IOException {
        if (password.length() < 8) throw new IllegalStateException("SEED_DEMO_PASSWORD needs 8 characters or more");
        JsonNode data;
        try (InputStream in = new ClassPathResource("demo-data.json").getInputStream()) {
            data = json.readTree(in);
        }
        transaction.executeWithoutResult(status -> save(data));
        // The site is already answering requests: drop a job list cached while we were still saving.
        publicService.changed();
    }

    private void save(JsonNode data) {
        Map<String, AppUser> created = new HashMap<>();
        for (JsonNode hr : data.path("recruiters")) {
            String email = hr.path("email").asText();
            if (users.findByEmail(email).isPresent()) continue; // already seeded
            AppUser u = new AppUser();
            u.email = email;
            u.name = hr.path("name").asText();
            u.role = Role.RECRUITER;
            u.passwordHash = encoder.encode(password);
            u.company = hr.path("company").asText();
            u.hrId = hr.path("id").asText().toUpperCase() + "-HR";
            u.designation = "HR Manager";
            u.website = "https://" + email.substring(email.indexOf('@') + 1);
            u.verifyStatus = "APPROVED";
            u.plan = "R_ANNUAL";
            u.planUntil = Instant.now().plus(Duration.ofDays(365));
            created.put(hr.path("id").asText(), users.save(u));
        }
        for (JsonNode item : data.path("jobs")) {
            AppUser recruiter = created.get(item.path("recruiterId").asText());
            if (recruiter == null) continue;
            ObjectNode details = item.deepCopy();
            details.remove("id");
            details.remove("recruiterId");
            Job job = new Job();
            job.recruiter = recruiter;
            job.title = item.path("title").asText();
            job.company = recruiter.company;
            job.createdAt = Instant.ofEpochMilli(item.path("createdAt").asLong());
            job.detailsJson = details.toString();
            jobs.save(job);
        }
    }
}
