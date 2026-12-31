package com.globalport.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class Job {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(optional = false) public AppUser recruiter;
    public String title;
    public String company;
    @Column(columnDefinition = "text") public String detailsJson;
    public Instant createdAt = Instant.now();
}
