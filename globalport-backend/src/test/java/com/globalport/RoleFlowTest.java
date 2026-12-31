package com.globalport;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:test;MODE=PostgreSQL",
        "spring.datasource.username=sa", "spring.datasource.password=",
        "app.jwt.secret=test-only-secret-test-only-secret-123456",
        "app.admin.email=owner@example.com", "app.admin.password=test-only-password",
        "app.payments.test-mode=true",
        "app.seed.demo=true", "app.seed.password=test-only-password"
})
@AutoConfigureMockMvc
class RoleFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private static final String JOB = """
            {"title":"Java Developer","state":"Chennai","country":"India","sector":"IT","type":"Full-time",
             "salary":"6 LPA","tags":["Java"],"roles":["Build APIs"],"visa":false,
             "desc":"We need a Java developer to build backend services for us."}""";

    private JsonNode post(String path, String token, String body) throws Exception {
        var request = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(path)
                .contentType(MediaType.APPLICATION_JSON).content(body);
        if (token != null) request.header("Authorization", "Bearer " + token);
        String response = mvc.perform(request).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return response.isEmpty() ? null : json.readTree(response);
    }

    @Test
    void onlyApprovedRecruitersPostAndOnlyTheOwnerApproves() throws Exception {
        // Nobody can register as admin.
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"X\",\"email\":\"x@y.com\",\"password\":\"password1\",\"role\":\"admin\"}"))
                .andExpect(status().isBadRequest());

        JsonNode hr = post("/api/auth/register", null,
                "{\"name\":\"HR\",\"email\":\"hr@acme.com\",\"password\":\"password1\",\"role\":\"recruiter\"}");
        String hrToken = hr.get("token").asText();
        long hrId = hr.get("user").get("id").asLong();

        mvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + hrToken)).andExpect(status().isForbidden());

        post("/api/payments/checkout", hrToken, "{\"planId\":\"R_MONTHLY\",\"method\":\"upi\"}");
        post("/api/recruiter/verification", hrToken,
                "{\"company\":\"Acme\",\"hrId\":\"HR-101\",\"designation\":\"HR Manager\",\"website\":\"acme.com\"}");
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/recruiter/jobs")
                .header("Authorization", "Bearer " + hrToken).contentType(MediaType.APPLICATION_JSON).content(JOB))
                .andExpect(status().isForbidden());

        String owner = post("/api/auth/login", null,
                "{\"email\":\"owner@example.com\",\"password\":\"test-only-password\"}").get("token").asText();
        mvc.perform(put("/api/admin/recruiters/" + hrId + "/decision").header("Authorization", "Bearer " + owner)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"APPROVED\"}")).andExpect(status().isOk());
        String jobId = post("/api/recruiter/jobs", hrToken, JOB).get("id").asText();

        String candidate = post("/api/auth/register", null,
                "{\"name\":\"C\",\"email\":\"c@mail.com\",\"password\":\"password1\",\"role\":\"candidate\"}").get("token").asText();
        mvc.perform(put("/api/me/profile").header("Authorization", "Bearer " + candidate)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"skills\":[\"Java\"],\"resume\":{\"name\":\"r.txt\",\"text\":\"Java developer, backend services\"}}"))
                .andExpect(status().isOk());
        post("/api/candidate/applications/" + jobId, candidate, "");
        mvc.perform(get("/api/candidate/applications").header("Authorization", "Bearer " + candidate))
                .andExpect(jsonPath("$[0].status").value("shortlisted"))
                .andExpect(jsonPath("$[0].auto").value(true));
        String board = mvc.perform(get("/api/recruiter/dashboard").header("Authorization", "Bearer " + hrToken))
                .andReturn().getResponse().getContentAsString();
        long application = json.readTree(board).get("applicants").get(0).get("id").asLong();
        mvc.perform(put("/api/recruiter/applications/" + application).header("Authorization", "Bearer " + hrToken)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"interview\"}")).andExpect(status().isBadRequest());
        mvc.perform(put("/api/recruiter/applications/" + application).header("Authorization", "Bearer " + hrToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"interview\",\"interview\":{\"date\":\"2027-01-12\",\"time\":\"10:30\",\"type\":\"Video\",\"confirmed\":true}}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/candidate/applications").header("Authorization", "Bearer " + candidate))
                .andExpect(jsonPath("$[0].status").value("interview"))
                .andExpect(jsonPath("$[0].interview.date").value("2027-01-12"));

        // Seeded demo recruiters can sign in and already have jobs.
        String demo = post("/api/auth/login", null,
                "{\"email\":\"hr@kaveritech.example\",\"password\":\"test-only-password\"}").get("token").asText();
        mvc.perform(get("/api/recruiter/dashboard").header("Authorization", "Bearer " + demo))
                .andExpect(jsonPath("$.jobs.length()").value(67));
    }
}
