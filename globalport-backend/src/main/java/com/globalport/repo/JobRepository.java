package com.globalport.repo;

import com.globalport.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId);
    List<Job> findByRecruiterSuspendedFalseOrderByCreatedAtDesc();
}
