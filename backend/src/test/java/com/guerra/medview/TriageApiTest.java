package com.guerra.medview;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end flow with the real JWT: register doctor, log in, create patient, triage.
 */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:medview-triage;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class TriageApiTest {

    private static final String EMAIL = "triage.doctor@med.com";
    private static final String PASSWORD = "secret123";

    private static final String TRIAGE_JSON = "{\"systolicPressure\":150,\"diastolicPressure\":95,"
            + "\"glucoseMgDl\":180,\"fasting\":true,\"diabetes\":true,\"hypertension\":true,\"notes\":\"first visit\"}";

    @Autowired
    private MockMvc mockMvc;

    private String token;

    @BeforeEach
    void authenticate() throws Exception {
        // Registering the same doctor again returns 409, which is fine: the login below still works.
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Dra. Triage\",\"email\":\"" + EMAIL + "\",\"cpf\":\"529.982.247-25\","
                        + "\"password\":\"" + PASSWORD + "\"}"));
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + EMAIL + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        token = "Bearer " + JsonPath.read(body, "$.token");
    }

    private Number createPatient(String name) throws Exception {
        String json = "{\"name\":\"" + name + "\",\"birthDate\":\"1980-05-20\","
                + "\"address\":{\"street\":\"Rua A\",\"city\":\"Recife\",\"state\":\"PE\"}}";
        String body = mockMvc.perform(post("/api/v1/patients").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(post("/api/v1/patients/1/triages").contentType(MediaType.APPLICATION_JSON).content(TRIAGE_JSON))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/triages/1")).andExpect(status().isUnauthorized());
    }

    @Test
    void registerTriageReturns201WithDoctorFromTokenAndComputedAge() throws Exception {
        Number patientId = createPatient("Paciente Um");

        mockMvc.perform(post("/api/v1/patients/" + patientId + "/triages").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(TRIAGE_JSON))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", org.hamcrest.Matchers.containsString("/api/v1/triages/")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.patientId").value(patientId.intValue()))
                .andExpect(jsonPath("$.patientName").value("Paciente Um"))
                .andExpect(jsonPath("$.doctorName").value("Dra. Triage"))
                .andExpect(jsonPath("$.ageAtTriage").isNumber())
                .andExpect(jsonPath("$.triagedAt").exists())
                .andExpect(jsonPath("$.systolicPressure").value(150))
                .andExpect(jsonPath("$.diabetes").value(true))
                .andExpect(jsonPath("$.obesity").value(false))
                .andExpect(jsonPath("$.riskLevel").isString())
                .andExpect(jsonPath("$.riskScore").isNumber())
                .andExpect(jsonPath("$.riskReasons").isArray())
                .andExpect(jsonPath("$.referral").isString());
    }

    @Test
    void invalidBodyReturns400WithFieldErrors() throws Exception {
        Number patientId = createPatient("Paciente Dois");

        mockMvc.perform(post("/api/v1/patients/" + patientId + "/triages").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"systolicPressure\":10}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.systolicPressure").exists())
                .andExpect(jsonPath("$.errors.diastolicPressure").exists())
                .andExpect(jsonPath("$.errors.glucoseMgDl").exists())
                .andExpect(jsonPath("$.errors.fasting").exists());
    }

    @Test
    void systolicNotGreaterThanDiastolicReturns422() throws Exception {
        Number patientId = createPatient("Paciente Tres");
        String json = "{\"systolicPressure\":80,\"diastolicPressure\":90,\"glucoseMgDl\":100,\"fasting\":true}";

        mockMvc.perform(post("/api/v1/patients/" + patientId + "/triages").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void unknownPatientReturns404() throws Exception {
        mockMvc.perform(post("/api/v1/patients/999999/triages").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(TRIAGE_JSON))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/patients/999999/triages").header("Authorization", token))
                .andExpect(status().isNotFound());
    }

    @Test
    void unknownTriageReturns404() throws Exception {
        mockMvc.perform(get("/api/v1/triages/999999").header("Authorization", token))
                .andExpect(status().isNotFound());
    }

    @Test
    void historyAndFindByIdWork() throws Exception {
        Number patientId = createPatient("Paciente Quatro");

        mockMvc.perform(get("/api/v1/patients/" + patientId + "/triages").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        String body = mockMvc.perform(post("/api/v1/patients/" + patientId + "/triages").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(TRIAGE_JSON))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Number triageId = JsonPath.read(body, "$.id");

        mockMvc.perform(get("/api/v1/triages/" + triageId).header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notes").value("first visit"));

        mockMvc.perform(get("/api/v1/patients/" + patientId + "/triages").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void patientWithTriagesCannotBeDeleted() throws Exception {
        Number patientId = createPatient("Paciente Cinco");
        mockMvc.perform(post("/api/v1/patients/" + patientId + "/triages").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(TRIAGE_JSON))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/v1/patients/" + patientId).header("Authorization", token))
                .andExpect(status().isConflict());
    }
}
