package com.guerra.medview;

import com.guerra.medview.config.DemoDataLoader;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:medview-demo;DB_CLOSE_DELAY=-1",
        "spring.profiles.active=demo"})
@AutoConfigureMockMvc
class DemoDataApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private DemoDataLoader loader;

    @Test
    void demoDataCoversEveryRiskLevelAndIsNotDuplicated() throws Exception {
        loader.run(); // second run must do nothing

        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + DemoDataLoader.DEMO_EMAIL + "\",\"password\":\""
                                + DemoDataLoader.DEMO_PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String token = "Bearer " + JsonPath.read(body, "$.token");

        mockMvc.perform(get("/api/v1/dashboard/summary").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.triagedToday").value(10))
                .andExpect(jsonPath("$.critical").value(2))
                .andExpect(jsonPath("$.high").value(3))
                .andExpect(jsonPath("$.moderate").value(2))
                .andExpect(jsonPath("$.low").value(3));
    }
}
