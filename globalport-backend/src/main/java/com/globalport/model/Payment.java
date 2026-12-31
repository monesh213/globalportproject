package com.globalport.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class Payment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public Long userId;
    public String plan;
    public int amount;
    public String method;
    public Instant createdAt = Instant.now();
}
