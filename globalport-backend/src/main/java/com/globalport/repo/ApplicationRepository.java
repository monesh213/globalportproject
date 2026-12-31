package com.globalport.repo;

import com.globalport.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findByCandidateId(Long candidateId);
    Optional<Application> findByCandidateIdAndJobKey(Long candidateId, String jobKey);
    List<Application> findByJobKeyIn(Collection<String> jobKeys);
    List<Application> findByJobKey(String jobKey);
}
