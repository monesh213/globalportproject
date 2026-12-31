package com.globalport.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.globalport.model.*;
import com.globalport.repo.*;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Turns entities into the JSON the website expects. Password hashes never leave the server. */
@Component
public class Views {
    private final ObjectMapper json;
    private final FileRepository files;
    private final AuditRepository audit;

    public Views(ObjectMapper json, FileRepository files, AuditRepository audit) {
        this.json = json;
        this.files = files;
        this.audit = audit;
    }

    public ObjectNode parse(String text) {
        try {
            return (ObjectNode) json.readTree(text == null || text.isBlank() ? "{}" : text);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored JSON is broken", e);
        }
    }

    public Map<String, Object> user(AppUser u) {
        Map<String, Object> verification = new LinkedHashMap<>();
        verification.put("status", u.verifyStatus);
        verification.put("note", u.verifyNote);
        verification.put("company", u.company);
        verification.put("hrId", u.hrId);
        verification.put("designation", u.designation);
        verification.put("website", u.website);
        verification.put("idCard", file(u.idCardFile));
        verification.put("offerLetter", file(u.offerFile));
        verification.put("offerText", u.offerText);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", u.id);
        out.put("name", u.name);
        out.put("email", u.email);
        out.put("role", u.role.name().toLowerCase());
        out.put("suspended", u.suspended);
        out.put("createdAt", u.createdAt.toEpochMilli());
        out.put("profile", parse(u.profileJson));
        out.put("verification", verification);
        out.put("sub", u.plan == null ? null : Map.of("plan", u.plan, "until", u.planUntil.toEpochMilli()));
        return out;
    }

    private Map<String, Object> file(Long id) {
        if (id == null) return null;
        return files.findById(id).map(f -> Map.<String, Object>of("id", f.id, "name", f.name, "type", f.contentType)).orElse(null);
    }

    public JsonNode job(Job j) {
        ObjectNode node = parse(j.detailsJson);
        node.put("id", "p" + j.id);
        node.put("title", j.title);
        node.put("company", j.company);
        node.put("recruiterId", j.recruiter.id);
        node.put("createdAt", j.createdAt.toEpochMilli());
        return node;
    }

    public void log(String text) {
        AuditLog entry = new AuditLog();
        entry.text = text.length() > 500 ? text.substring(0, 500) : text;
        audit.save(entry);
    }
}
