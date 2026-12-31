package com.globalport.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class StoredFile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public Long ownerId;
    public String name;
    public String contentType;
    @Column(length = 5 * 1024 * 1024) public byte[] data;
}
