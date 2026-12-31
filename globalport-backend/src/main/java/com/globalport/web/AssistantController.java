package com.globalport.web;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.globalport.model.AppUser;
import com.globalport.service.AiAdvisor;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** The browser never talks to Gemini directly; only signed-in users reach it, through here. */
@RestController
@RequestMapping("/api/assistant")
public class AssistantController {
    record Message(@NotNull @Pattern(regexp = "user|assistant") String role, @NotBlank @Size(max = 4000) String content) {}

    record Chat(@NotEmpty @Size(max = 12) List<@Valid Message> messages) {}

    private final AiAdvisor ai;
    private final Cache<Long, Integer> used = Caffeine.newBuilder().expireAfterWrite(Duration.ofMinutes(10)).maximumSize(10_000).build();

    public AssistantController(AiAdvisor ai) {
        this.ai = ai;
    }

    @PostMapping
    Map<String, String> chat(@AuthenticationPrincipal AppUser me, @Valid @RequestBody Chat body) {
        // Answers are slow and use the machine heavily, so each user gets a limit.
        if (used.asMap().merge(me.id, 1, Integer::sum) > 20) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait a few minutes before asking again.");
        }
        return Map.of("reply", ai.chat(body.messages().stream()
                .map(m -> Map.of("role", m.role(), "content", m.content())).toList()));
    }
}
