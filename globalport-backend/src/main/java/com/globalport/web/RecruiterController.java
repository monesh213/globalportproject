package com.globalport.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.globalport.model.*;
import com.globalport.repo.*;
import com.globalport.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class RecruiterController {
    record FileRef(Long id) {}

    record Verification(@NotBlank @Size(max = 150) String company, @NotBlank @Size(max = 40) String hrId,
            @Size(max = 100) String designation, @Size(max = 200) String website, FileRef idCard, FileRef offerLetter) {}

    record NewJob(@NotBlank @Size(max = 150) String title, @NotBlank String state, @NotBlank String country,
            @NotBlank String sector, @NotBlank String type, String mode, String exp, String expMin, String expMax,
            @NotBlank String salary, String openings, String deadline, String education,
            @NotEmpty @Size(max = 30) List<@NotBlank String> tags, @NotEmpty @Size(max = 30) List<@NotBlank String> roles,
            @Size(min = 40, max = 5000) @NotNull String desc, @Size(max = 2000) String companyAbout, boolean visa) {}

    record Interview(@NotBlank @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}") String date,
            @NotBlank @Pattern(regexp = "\\d{2}:\\d{2}") String time,
            @NotNull @Pattern(regexp = "Video|Phone|Onsite") String type, boolean confirmed, @Size(max = 300) String link) {}

    record Status(@Pattern(regexp = "applied|shortlisted|interview|offer|rejected") @NotNull String status,
            @Valid Interview interview) {}

    private final UserRepository users;
    private final FileRepository files;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final PublicService publicService;
    private final Views views;
    private final ObjectMapper json;
    private final JobMatchService matching;

    public RecruiterController(UserRepository users, FileRepository files, JobRepository jobs,
            ApplicationRepository applications, PublicService publicService, Views views, ObjectMapper json,
            JobMatchService matching) {
        this.users = users;
        this.files = files;
        this.jobs = jobs;
        this.applications = applications;
        this.publicService = publicService;
        this.views = views;
        this.json = json;
        this.matching = matching;
    }

    /** Sending or changing details always returns the account to PENDING. */
    @PostMapping("/recruiter/verification")
    Map<String, Object> verify(@AuthenticationPrincipal AppUser me, @Valid @RequestBody Verification body) {
        me.company = body.company().trim();
        me.hrId = body.hrId().trim();
        me.designation = body.designation();
        me.website = body.website();
        StoredFile idCard = own(me, body.idCard());
        StoredFile offer = own(me, body.offerLetter());
        me.idCardFile = idCard == null ? null : idCard.id;
        me.offerFile = offer == null ? null : offer.id;
        me.offerText = offer == null ? "" : TextExtractor.extract(offer.contentType, offer.data);
        me.verifyStatus = "PENDING";
        me.verifyNote = "";
        users.save(me);
        views.log(me.email + " asked for verification (" + me.company + ")");
        return views.user(me);
    }

    private StoredFile own(AppUser me, FileRef ref) {
        if (ref == null || ref.id() == null) return null;
        return files.findById(ref.id()).filter(f -> f.ownerId.equals(me.id)).orElseThrow(ApiError::notFound);
    }

    @PostMapping("/recruiter/jobs")
    Object post(@AuthenticationPrincipal AppUser me, @Valid @RequestBody NewJob body) {
        requireApproved(me);
        if (!me.hasRecruiterPlan()) throw ApiError.forbidden("A recruiter plan is needed to post jobs.");
        Job job = new Job();
        job.recruiter = me;
        job.title = body.title().trim();
        job.company = me.company; // taken from the approved account, never from the request
        ObjectNode details = json.valueToTree(body);
        job.detailsJson = details.toString();
        jobs.save(job);
        publicService.changed();
        views.log(me.email + " posted \"" + job.title + "\"");
        return views.job(job);
    }

    @DeleteMapping("/jobs/{key}")
    void remove(@AuthenticationPrincipal AppUser me, @PathVariable String key) {
        if (!key.matches("p\\d{1,12}")) throw ApiError.notFound();
        Job job = jobs.findById(Long.valueOf(key.substring(1))).orElseThrow(ApiError::notFound);
        if (me.role != Role.ADMIN && !job.recruiter.id.equals(me.id)) throw ApiError.forbidden("This is not your job post.");
        applications.deleteAll(applications.findByJobKey(key));
        jobs.delete(job);
        publicService.changed();
        views.log(me.email + " removed \"" + job.title + "\"");
    }

    @GetMapping("/recruiter/dashboard")
    Map<String, Object> dashboard(@AuthenticationPrincipal AppUser me) {
        Map<String, Job> mine = new LinkedHashMap<>();
        jobs.findByRecruiterIdOrderByCreatedAtDesc(me.id).forEach(j -> mine.put("p" + j.id, j));
        List<Map<String, Object>> applicants = new ArrayList<>();
        // Candidate details are shown only while the recruiter is approved.
        if ("APPROVED".equals(me.verifyStatus)) {
            for (Application a : applications.findByJobKeyIn(mine.keySet())) {
                if (a.candidate.suspended) continue;
                Matcher.Result match = matching.match(a.candidate, mine.get(a.jobKey));
                Map<String, Object> row = ApplicationView.of(a);
                row.put("candidate", Map.of("id", a.candidate.id, "name", a.candidate.name, "email", a.candidate.email,
                        "profile", views.parse(a.candidate.profileJson)));
                row.put("score", match.score());
                row.put("matched", match.matched());
                row.put("missing", match.missing());
                applicants.add(row);
            }
        }
        applicants.sort(Comparator.comparingInt((Map<String, Object> m) -> (Integer) m.get("score")).reversed());
        return Map.of("jobs", mine.values().stream().map(views::job).toList(), "applicants", applicants);
    }

    /** The candidate's tracker reads this same status. */
    @PutMapping("/recruiter/applications/{id}")
    void setStatus(@AuthenticationPrincipal AppUser me, @PathVariable Long id, @Valid @RequestBody Status body) {
        requireApproved(me);
        Application a = applications.findById(id).orElseThrow(ApiError::notFound);
        boolean mine = jobs.findByRecruiterIdOrderByCreatedAtDesc(me.id).stream().anyMatch(j -> ("p" + j.id).equals(a.jobKey));
        if (!mine) throw ApiError.notFound();
        Interview interview = body.interview();
        if (interview != null) {
            a.interviewDate = interview.date();
            a.interviewTime = interview.time();
            a.interviewType = interview.type();
            a.interviewConfirmed = interview.confirmed();
            a.interviewLink = interview.link();
        } else if ("interview".equals(body.status()) && a.interviewDate == null) {
            throw ApiError.bad("Choose the interview date and time.");
        }
        a.status = body.status();
        applications.save(a);
    }

    private void requireApproved(AppUser me) {
        if (!"APPROVED".equals(me.verifyStatus)) throw ApiError.forbidden("The admin has not approved your account yet.");
    }
}
