package com.guerra.medview;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:medview-dashboard;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class DashboardApiTest {

    @Autowired
    private MockMvc mockMvc;

    private String login() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Dr. Dash\",\"email\":\"dash@med.com\",\"cpf\":\"529.982.247-25\",\"password\":\"secret123\"}"));
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"dash@med.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.read(body, "$.token");
    }

    private long summaryValue(String token, String field) throws Exception {
        String body = mockMvc.perform(get("/api/v1/dashboard/summary").header("Authorization", token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$." + field)).longValue();
    }

    @Test
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard/summary")).andExpect(status().isUnauthorized());
    }

    @Test
    void summaryCountsTodaysTriagesByLevel() throws Exception {
        String token = login();
        mockMvc.perform(get("/api/v1/dashboard/summary").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").exists())
                .andExpect(jsonPath("$.triagedToday").isNumber());

        long before = summaryValue(token, "triagedToday");
        long criticalBefore = summaryValue(token, "critical");
        long lowBefore = summaryValue(token, "low");

        String patientJson = "{\"name\":\"Dash Paciente\",\"birthDate\":\"1990-01-01\","
                + "\"address\":{\"street\":\"Rua A\",\"city\":\"Gravata\",\"state\":\"PE\"}}";
        String patientBody = mockMvc.perform(post("/api/v1/patients").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(patientJson))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number patientId = JsonPath.read(patientBody, "$.id");

        // Hypertensive crisis -> CRITICAL
        String critical = "{\"systolicPressure\":200,\"diastolicPressure\":125,\"glucoseMgDl\":90,\"fasting\":true}";
        // Normal values -> LOW
        String low = "{\"systolicPressure\":110,\"diastolicPressure\":70,\"glucoseMgDl\":85,\"fasting\":true}";
        for (String json : new String[]{critical, low}) {
            mockMvc.perform(post("/api/v1/patients/" + patientId + "/triages").header("Authorization", token)
                            .contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isCreated());
        }

        assertEquals(before + 2, summaryValue(token, "triagedToday"));
        assertEquals(criticalBefore + 1, summaryValue(token, "critical"));
        assertEquals(lowBefore + 1, summaryValue(token, "low"));
    }
}
