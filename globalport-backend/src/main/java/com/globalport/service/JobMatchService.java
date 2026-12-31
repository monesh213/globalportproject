package com.globalport.service;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.globalport.model.AppUser;
import com.globalport.model.Job;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

/** One place that scores a candidate against a job, used when applying and on the recruiter dashboard. */
@Service
public class JobMatchService {
    public static final int AUTO_SHORTLIST = 60;

    private final Views views;

    public JobMatchService(Views views) {
        this.views = views;
    }

    public Matcher.Result match(AppUser candidate, Job job) {
        ObjectNode profile = views.parse(candidate.profileJson);
        ObjectNode details = views.parse(job.detailsJson);
        List<String> required = new ArrayList<>();
        details.path("tags").forEach(t -> required.add(t.asText()));
        StringBuilder resume = new StringBuilder(profile.path("resume").path("text").asText(""));
        profile.path("skills").forEach(s -> resume.append(' ').append(s.asText()));
        return Matcher.match(resume.toString(), required,
                details.path("desc").asText() + " " + details.path("roles").toString());
    }

    public boolean shouldShortlist(AppUser candidate, Job job) {
        boolean hasResume = views.parse(candidate.profileJson).path("resume").isObject();
        return hasResume && match(candidate, job).score() >= AUTO_SHORTLIST;
    }
}
