package com.globalport.service;

import com.globalport.model.Setting;
import com.globalport.repo.JobRepository;
import com.globalport.repo.SettingRepository;
import java.util.Map;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

/** The busiest request (job list and announcement) is cached in memory with Caffeine. */
@Service
public class PublicService {
    private final JobRepository jobs;
    private final SettingRepository settings;
    private final Views views;

    public PublicService(JobRepository jobs, SettingRepository settings, Views views) {
        this.jobs = jobs;
        this.settings = settings;
        this.views = views;
    }

    @Cacheable("public")
    public Map<String, Object> info() {
        return Map.of("jobs", jobs.findByRecruiterSuspendedFalseOrderByCreatedAtDesc().stream().map(views::job).toList(),
                "announcement", settings.findById("announcement").map(s -> s.content).orElse(""));
    }

    public void announce(String text) {
        Setting s = new Setting();
        s.name = "announcement";
        s.content = text;
        settings.save(s);
    }

    @CacheEvict(value = "public", allEntries = true)
    public void changed() {
        // The annotation does the work.
    }
}
