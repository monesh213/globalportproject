package com.globalport.web;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.globalport.model.AppUser;
import com.globalport.model.StoredFile;
import com.globalport.repo.*;
import com.globalport.service.PublicService;
import com.globalport.service.Views;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** Public data, the signed-in user's profile, and uploaded files. */
@RestController
@RequestMapping("/api")
public class MeController {
    private static final Set<String> TYPES = Set.of("application/pdf", "text/plain", "image/png", "image/jpeg", "image/webp",
            "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation");

    private final UserRepository users;
    private final FileRepository files;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final PublicService publicService;
    private final Views views;

    public MeController(UserRepository users, FileRepository files, JobRepository jobs,
            ApplicationRepository applications, PublicService publicService, Views views) {
        this.users = users;
        this.files = files;
        this.jobs = jobs;
        this.applications = applications;
        this.publicService = publicService;
        this.views = views;
    }

    @GetMapping("/public")
    Map<String, Object> publicInfo() {
        return publicService.info();
    }

    @GetMapping("/me")
    Map<String, Object> me(@AuthenticationPrincipal AppUser me) {
        return views.user(me);
    }

    @PutMapping("/me/profile")
    void saveProfile(@AuthenticationPrincipal AppUser me, @RequestBody ObjectNode profile) {
        if (profile.toString().length() > 100_000) throw ApiError.bad("The profile is too large.");
        me.profileJson = profile.toString();
        String name = profile.path("name").asText("").trim();
        if (!name.isEmpty() && name.length() <= 100) me.name = name;
        users.save(me);
    }

    @PostMapping("/files")
    Map<String, Object> upload(@AuthenticationPrincipal AppUser me, @RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty() || !TYPES.contains(String.valueOf(file.getContentType()))) {
            throw ApiError.bad("Upload a PDF, document, text file or photo.");
        }
        StoredFile f = new StoredFile();
        f.ownerId = me.id;
        String name = String.valueOf(file.getOriginalFilename()).replaceAll("[^\\p{L}\\p{N}. _-]", "_");
        f.name = name.length() > 150 ? name.substring(name.length() - 150) : name;
        f.contentType = file.getContentType();
        f.data = file.getBytes();
        files.save(f);
        return Map.of("id", f.id, "name", f.name, "type", f.contentType);
    }

    @GetMapping("/files/{id}")
    ResponseEntity<byte[]> download(@AuthenticationPrincipal AppUser me, @PathVariable Long id) {
        StoredFile f = files.findById(id).filter(x -> mayRead(me, x)).orElseThrow(ApiError::notFound);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(f.name).build().toString())
                .body(f.data);
    }

    @DeleteMapping("/files/{id}")
    void delete(@AuthenticationPrincipal AppUser me, @PathVariable Long id) {
        // Proof sent for verification stays until a new one is submitted.
        if (id.equals(me.idCardFile) || id.equals(me.offerFile)) return;
        files.findById(id).filter(f -> f.ownerId.equals(me.id)).ifPresent(files::delete);
    }

    /** Owner, admin, or a recruiter reading the resume of someone who applied to their job. */
    private boolean mayRead(AppUser me, StoredFile f) {
        if (f.ownerId.equals(me.id)) return true;
        return switch (me.role) {
            case ADMIN -> true;
            case CANDIDATE -> false;
            case RECRUITER -> "APPROVED".equals(me.verifyStatus)
                    && users.findById(f.ownerId).map(owner ->
                            views.parse(owner.profileJson).path("resume").path("file").path("id").asLong() == f.id).orElse(false)
                    && !applications.findByJobKeyIn(jobs.findByRecruiterIdOrderByCreatedAtDesc(me.id).stream().map(j -> "p" + j.id).toList())
                            .stream().filter(a -> a.candidate.id.equals(f.ownerId)).toList().isEmpty();
        };
    }
}
