package com.globalport.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/** Same checks as the website's demo mode. The admin always makes the decision. */
public final class VerificationRules {
    private static final Set<String> FREE_MAIL = Set.of("gmail.com", "yahoo.com", "yahoo.in", "outlook.com",
            "hotmail.com", "live.com", "icloud.com", "proton.me", "protonmail.com", "rediffmail.com");
    private static final Pattern HR_WORDS = Pattern.compile("\\b(hr|human resources?|recruit\\w*|talent|people)\\b");

    public record Details(String email, String company, String hrId, String designation, String website,
            boolean hasIdCard, String offerText, boolean duplicateHrId) {}

    public record Check(String label, boolean ok) {}

    public record Review(boolean recommend, int score, List<Check> checks, String summary, String message) {}

    public static Review review(Details d) {
        String domain = d.email().substring(d.email().indexOf('@') + 1).toLowerCase();
        String site = host(d.website());
        String company = squash(d.company());
        String offer = text(d.offerText());
        String label = squash(domain.split("\\.")[0]);

        boolean workEmail = !FREE_MAIL.contains(domain);
        boolean domainMatch = !site.isEmpty() && (domain.equals(site) || domain.endsWith("." + site));
        boolean nameMatch = !company.isEmpty() && label.contains(company.substring(0, Math.min(6, company.length())));
        boolean hrId = d.hrId() != null && d.hrId().matches("(?=.*\\d)[A-Za-z0-9/_-]{3,20}");
        boolean designation = HR_WORDS.matcher(text(d.designation())).find();
        boolean offerOk = !offer.isEmpty() && squash(offer).contains(company) && HR_WORDS.matcher(offer).find();
        boolean unique = !d.duplicateHrId();

        List<Check> checks = List.of(
                new Check("Work email, not a free mail service", workEmail),
                new Check("Email domain matches the company website", domainMatch),
                new Check("Company name matches the email domain", nameMatch),
                new Check("HR ID has a valid format", hrId),
                new Check("Designation is an HR or hiring role", designation),
                new Check("HR ID is not used by another account", unique),
                new Check("Company ID card photo uploaded (open it and check it)", d.hasIdCard()),
                new Check("Offer letter shows the company and an HR position", offerOk));

        boolean core = workEmail && domainMatch && hrId && designation && unique;
        boolean documents = d.hasIdCard() && offerOk && hrId && unique;
        boolean recommend = core || documents;

        List<String> ask = new ArrayList<>();
        if (!recommend) {
            if (!d.hasIdCard()) ask.add("a photo of your company ID card");
            if (!offerOk) ask.add("your offer letter showing your HR position (PDF or DOCX)");
            if (!workEmail || !domainMatch) ask.add("your official company email address and website");
            if (!hrId) ask.add("your correct HR ID");
            if (!designation) ask.add("your exact HR designation");
            if (!unique) ask.add("proof that this HR ID belongs to you");
        }
        int score = Math.round(100f * checks.stream().filter(Check::ok).count() / checks.size());
        return new Review(recommend, score, checks,
                recommend ? "The details are consistent. Recommended: approve."
                        : "Not enough proof yet. Recommended: ask for more details.",
                recommend ? "" : "Please send " + (ask.isEmpty() ? "more proof of your role" : String.join(", ", ask)) + ".");
    }

    private static String text(String s) {
        return s == null ? "" : s.toLowerCase();
    }

    private static String host(String url) {
        return text(url).trim().replaceFirst("^https?://", "").replaceFirst("^www\\.", "").split("[/?#:]", 2)[0];
    }

    private static String squash(String s) {
        return text(s).replaceAll("\\b(pvt|private|ltd|limited|inc|llp|technologies|solutions)\\b", "").replaceAll("[^a-z0-9]", "");
    }

    private VerificationRules() {}
}
