package com.globalport.web;

import com.globalport.model.Application;
import java.util.LinkedHashMap;
import java.util.Map;

/** The application as the website reads it, for both the candidate and the recruiter. */
final class ApplicationView {
    static Map<String, Object> of(Application a) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", a.id);
        out.put("jobId", a.jobKey);
        out.put("status", a.status);
        out.put("auto", a.autoShortlisted);
        out.put("at", a.createdAt.toEpochMilli());
        if (a.interviewDate != null) {
            out.put("interview", Map.of("date", a.interviewDate, "time", a.interviewTime, "type", a.interviewType,
                    "confirmed", a.interviewConfirmed, "link", a.interviewLink == null ? "" : a.interviewLink));
        }
        return out;
    }

    private ApplicationView() {}
}
