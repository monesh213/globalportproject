package com.globalport.web;

import com.globalport.model.AppUser;
import com.globalport.model.Application;
import com.globalport.model.Job;
import com.globalport.repo.ApplicationRepository;
import com.globalport.repo.JobRepository;
import com.globalport.service.JobMatchService;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/candidate/applications")
public class CandidateController {
    private final ApplicationRepository applications;
    private final JobRepository jobs;

    private final JobMatchService matching;

    public CandidateController(ApplicationRepository applications, JobRepository jobs, JobMatchService matching) {
        this.applications = applications;
        this.jobs = jobs;
        this.matching = matching;
    }

    @GetMapping
    List<Map<String, Object>> mine(@AuthenticationPrincipal AppUser me) {
        return applications.findByCandidateId(me.id).stream().map(ApplicationView::of).toList();
    }

    @PostMapping("/{jobKey}")
    void apply(@AuthenticationPrincipal AppUser me, @PathVariable String jobKey) {
        if (!jobKey.matches("p?\\d{1,12}")) throw ApiError.bad("Unknown job.");
        Job job = null;
        if (jobKey.startsWith("p")) {
            job = jobs.findById(Long.valueOf(jobKey.substring(1))).filter(j -> !j.recruiter.suspended)
                    .orElseThrow(ApiError::notFound);
        }
        if (applications.findByCandidateIdAndJobKey(me.id, jobKey).isPresent()) return;
        Application a = new Application();
        a.candidate = me;
        a.jobKey = jobKey;
        if (job != null && matching.shouldShortlist(me, job)) {
            a.status = "shortlisted";
            a.autoShortlisted = true;
        }
        applications.save(a);
    }

    @DeleteMapping("/{jobKey}")
    void withdraw(@AuthenticationPrincipal AppUser me, @PathVariable String jobKey) {
        applications.findByCandidateIdAndJobKey(me.id, jobKey).ifPresent(applications::delete);
    }
}
