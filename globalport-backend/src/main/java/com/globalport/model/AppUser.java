package com.globalport.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "app_user")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false, unique = true) public String email;
    @Column(nullable = false) public String passwordHash;
    @Column(nullable = false) public String name;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public Role role;
    public boolean suspended;
    public Instant createdAt = Instant.now();
    @Column(columnDefinition = "text") public String profileJson = "{}";

    // Recruiter verification. Only the admin can set APPROVED.
    public String verifyStatus = "NONE";
    @Column(length = 1000) public String verifyNote = "";
    public String company;
    public String hrId;
    public String designation;
    public String website;
    public Long idCardFile;
    public Long offerFile;
    @Column(columnDefinition = "text") public String offerText = "";

    public String plan;
    public Instant planUntil;

    public boolean hasRecruiterPlan() {
        return plan != null && plan.startsWith("R_") && planUntil != null && planUntil.isAfter(Instant.now());
    }
}
