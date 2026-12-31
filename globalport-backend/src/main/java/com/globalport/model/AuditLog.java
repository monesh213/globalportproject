package com.globalport.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class AuditLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(length = 500) public String text;
    public Instant createdAt = Instant.now();
}
