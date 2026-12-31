package com.globalport.web;

import com.globalport.model.*;
import com.globalport.repo.PaymentRepository;
import com.globalport.repo.UserRepository;
import com.globalport.service.Views;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * Test-mode subscriptions. No card or UPI details are ever received.
 * For real money, create an order with a gateway and activate the plan only after
 * verifying the gateway's signature on the server.
 */
@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private record Plan(String name, int price, int months, Role role) {}

    private static final Map<String, Plan> PLANS = Map.of(
            "MONTHLY", new Plan("Monthly Plan", 499, 1, Role.CANDIDATE),
            "ANNUAL", new Plan("Annual Plan", 3999, 12, Role.CANDIDATE),
            "R_MONTHLY", new Plan("Recruiter Plan", 999, 1, Role.RECRUITER),
            "R_ANNUAL", new Plan("Recruiter Annual Plan", 8999, 12, Role.RECRUITER));

    record Checkout(String planId, String method) {}

    private final PaymentRepository payments;
    private final UserRepository users;
    private final Views views;
    private final boolean testMode;

    public PaymentController(PaymentRepository payments, UserRepository users, Views views,
            @Value("${app.payments.test-mode}") boolean testMode) {
        this.payments = payments;
        this.users = users;
        this.views = views;
        this.testMode = testMode;
    }

    @PostMapping("/checkout")
    Map<String, Object> checkout(@AuthenticationPrincipal AppUser me, @RequestBody Checkout body) {
        if (!testMode) throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Online payment is not set up yet.");
        Plan plan = body.planId() == null ? null : PLANS.get(body.planId());
        if (plan == null || plan.role() != me.role) throw ApiError.bad("This plan is not available for your account.");
        me.plan = body.planId();
        me.planUntil = ZonedDateTime.now(ZoneId.of("Asia/Kolkata")).plusMonths(plan.months()).toInstant();
        users.save(me);
        Payment p = new Payment();
        p.userId = me.id;
        p.plan = plan.name();
        p.amount = plan.price(); // the server's price, never the browser's
        p.method = body.method();
        payments.save(p);
        return views.user(me);
    }

    @GetMapping
    List<Map<String, Object>> mine(@AuthenticationPrincipal AppUser me) {
        return payments.findByUserIdOrderByCreatedAtDesc(me.id).stream().map(p -> Map.<String, Object>of(
                "id", p.id, "plan", p.plan, "amount", p.amount, "at", p.createdAt.toEpochMilli())).toList();
    }
}
