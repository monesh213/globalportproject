package com.globalport.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class Setting {
    @Id public String name;
    @Column(length = 500) public String content;
}
