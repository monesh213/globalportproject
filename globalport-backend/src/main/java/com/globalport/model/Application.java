package com.globalport.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"candidate_id", "jobKey"}))
public class Application {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "candidate_id") public AppUser candidate;
    /** "p12" is recruiter job 12; a plain number is one of the built-in listings in the website. */
    @Column(name = "jobKey", nullable = false) public String jobKey;
    public String status = "applied";
    public Instant createdAt = Instant.now();
    /** True when the match score shortlisted the candidate, before any recruiter action. */
    public boolean autoShortlisted;

    // Set by the recruiter when the application moves to "interview".
    public String interviewDate;
    public String interviewTime;
    public String interviewType;
    public boolean interviewConfirmed;
    @Column(length = 300) public String interviewLink;
}
