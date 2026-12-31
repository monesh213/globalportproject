package com.globalport.web;

import com.globalport.model.*;
import com.globalport.repo.*;
import com.globalport.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.web.bind.annotation.*;

/** Every path here needs the ADMIN role (see SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    record Decision(@Pattern(regexp = "APPROVED|REJECTED|MORE_INFO") @NotNull String status, @Size(max = 1000) String note) {}

    record Suspend(boolean suspended) {}

    record Announcement(@NotNull @Size(max = 160) String text) {}

    private final UserRepository users;
    private final FileRepository files;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final PaymentRepository payments;
    private final AuditRepository audit;
    private final PublicService publicService;
    private final AiAdvisor ai;
    private final Views views;

    public AdminController(UserRepository users, FileRepository files, JobRepository jobs, ApplicationRepository applications,
            PaymentRepository payments, AuditRepository audit, PublicService publicService, AiAdvisor ai, Views views) {
        this.users = users;
        this.files = files;
        this.jobs = jobs;
        this.applications = applications;
        this.payments = payments;
        this.audit = audit;
        this.publicService = publicService;
        this.ai = ai;
        this.views = views;
    }

    @GetMapping("/dashboard")
    Map<String, Object> dashboard() {
        List<AppUser> all = users.findAll().stream().filter(u -> u.role != Role.ADMIN).toList();
        Map<Long, Object> reviews = new HashMap<>();
        all.stream().filter(u -> u.role == Role.RECRUITER).forEach(u -> reviews.put(u.id, VerificationRules.review(details(u, all))));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("users", all.stream().map(views::user).toList());
        out.put("jobs", jobs.findAll().stream().map(views::job).toList());
        out.put("applications", applications.findAll().stream().map(a -> Map.of("id", a.id, "jobId", a.jobKey,
                "candidateId", a.candidate.id, "status", a.status)).toList());
        out.put("payments", payments.findAll().stream().map(p -> Map.of("id", p.id, "userId", p.userId, "plan", p.plan,
                "amount", p.amount, "at", p.createdAt.toEpochMilli())).toList());
        out.put("audit", audit.findTop100ByOrderByCreatedAtDesc().stream()
                .map(a -> Map.of("id", a.id, "text", a.text, "at", a.createdAt.toEpochMilli())).toList());
        out.put("announcement", publicService.info().get("announcement"));
        out.put("reviews", reviews);
        return out;
    }

    private VerificationRules.Details details(AppUser u, List<AppUser> all) {
        boolean duplicate = u.hrId != null && u.company != null && all.stream().anyMatch(o -> !o.id.equals(u.id)
                && u.hrId.equalsIgnoreCase(o.hrId) && u.company.equalsIgnoreCase(o.company));
        return new VerificationRules.Details(u.email, u.company, u.hrId, u.designation, u.website,
                u.idCardFile != null, u.offerText, duplicate);
    }

    @PostMapping("/recruiters/{id}/ai-review")
    Map<String, String> aiReview(@PathVariable Long id) {
        AppUser u = recruiter(id);
        List<StoredFile> proofs = new ArrayList<>();
        if (u.idCardFile != null) files.findById(u.idCardFile).ifPresent(proofs::add);
        if (u.offerFile != null) files.findById(u.offerFile).ifPresent(proofs::add);
        String text = "Name: " + u.name + "\nEmail: " + u.email + "\nCompany: " + u.company + "\nHR ID: " + u.hrId
                + "\nDesignation: " + u.designation + "\nWebsite: " + u.website
                + "\nText read from the offer letter: " + u.offerText;
        return Map.of("opinion", ai.opinion(text, proofs));
    }

    @PutMapping("/recruiters/{id}/decision")
    void decide(@PathVariable Long id, @Valid @RequestBody Decision body) {
        AppUser u = recruiter(id);
        if ("NONE".equals(u.verifyStatus)) throw ApiError.bad("This recruiter has not submitted details.");
        u.verifyStatus = body.status();
        u.verifyNote = body.note() == null ? "" : body.note();
        users.save(u);
        views.log(body.status() + ": " + u.email);
    }

    @PutMapping("/users/{id}/suspended")
    void suspend(@PathVariable Long id, @RequestBody Suspend body) {
        AppUser u = users.findById(id).filter(x -> x.role != Role.ADMIN).orElseThrow(ApiError::notFound);
        u.suspended = body.suspended();
        users.save(u);
        publicService.changed();
        views.log((body.suspended() ? "Suspended: " : "Restored: ") + u.email);
    }

    @PutMapping("/announcement")
    void announce(@Valid @RequestBody Announcement body) {
        publicService.announce(body.text().trim());
        publicService.changed();
        views.log("Announcement updated");
    }

    private AppUser recruiter(Long id) {
        return users.findById(id).filter(u -> u.role == Role.RECRUITER).orElseThrow(ApiError::notFound);
    }
}
