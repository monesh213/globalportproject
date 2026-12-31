package com.globalport.service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/** Resume-to-job match: required skills (70%) and description keywords (30%). */
public final class Matcher {
    private static final Set<String> STOP = Set.of("with", "that", "this", "have", "will", "your", "from", "work",
            "role", "team", "years", "experience", "looking", "candidate", "required", "skills", "strong", "good",
            "build", "developer", "engineer", "services", "about", "their", "they", "join", "company");

    public record Result(int score, List<String> matched, List<String> missing) {}

    public static Result match(String resumeText, List<String> required, String jobText) {
        String resume = resumeText.toLowerCase().replaceAll("\\s+", " ");
        List<String> matched = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        for (String skill : required) (has(resume, skill) ? matched : missing).add(skill);

        Set<String> words = new HashSet<>();
        for (String w : jobText.toLowerCase().split("[^a-z]+")) if (w.length() > 3 && !STOP.contains(w)) words.add(w);
        double wordShare = words.isEmpty() ? 0 : (double) words.stream().filter(w -> has(resume, w)).count() / words.size();
        double skillShare = required.isEmpty() ? wordShare : (double) matched.size() / required.size();
        return new Result((int) Math.round(70 * skillShare + 30 * wordShare), matched, missing);
    }

    private static boolean has(String text, String term) {
        return Pattern.compile("(?<![a-z0-9+#])" + Pattern.quote(term.toLowerCase()) + "(?![a-z0-9+#])").matcher(text).find();
    }

    private Matcher() {}
}
