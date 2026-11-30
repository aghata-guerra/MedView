package com.guerra.medview;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Patient endpoints now require authentication; the tests authenticate with a mock JWT.
 * The real login flow is covered by AuthApiTest.
 */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:medview-api;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class PatientApiTest {

    private static final String PATIENT_JSON =
            "{\"name\":\"Maria Silva\",\"birthDate\":\"1980-05-20\",\"address\":{\"street\":\"Rua A\",\"city\":\"Recife\",\"state\":\"PE\"}}";

    private static final String UPDATED_JSON =
            "{\"name\":\"Maria Souza\",\"birthDate\":\"1981-06-21\",\"address\":{\"street\":\"Rua B\",\"city\":\"Olinda\",\"state\":\"PE\"}}";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(post("/api/v1/patients").contentType(MediaType.APPLICATION_JSON).content(PATIENT_JSON))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registerReturns201WithLocationAndBody() throws Exception {
        mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON).content(PATIENT_JSON))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Maria Silva"))
                .andExpect(jsonPath("$.birthDate").value("1980-05-20"))
                .andExpect(jsonPath("$.address.city").value("Recife"));
    }

    @Test
    void registerWithoutBirthDateReturns400() throws Exception {
        String json = "{\"name\":\"Sem Data\",\"address\":{\"street\":\"Rua A\",\"city\":\"Recife\",\"state\":\"PE\"}}";
        mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.birthDate").exists());
    }

    @Test
    void registerWithFutureBirthDateReturns400() throws Exception {
        String json = "{\"name\":\"Futuro\",\"birthDate\":\"2999-01-01\",\"address\":{\"street\":\"Rua A\",\"city\":\"Recife\",\"state\":\"PE\"}}";
        mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.birthDate").exists());
    }

    @Test
    void searchByNameIsCaseInsensitiveAndPartial() throws Exception {
        String json = "{\"name\":\"Zelda Busca\",\"birthDate\":\"1990-01-01\",\"address\":{\"street\":\"Rua A\",\"city\":\"Recife\",\"state\":\"PE\"}}";
        mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/patients").param("name", "zELd").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Zelda Busca"));

        mockMvc.perform(get("/api/v1/patients").param("name", "nobody-with-this-name").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(get("/api/v1/patients").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void registerWithInvalidBodyReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void findUnknownPatientReturns404() throws Exception {
        mockMvc.perform(get("/api/v1/patients/999999").with(jwt()))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateUnknownPatientReturns404() throws Exception {
        mockMvc.perform(put("/api/v1/patients/999999").with(jwt()).contentType(MediaType.APPLICATION_JSON).content(UPDATED_JSON))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteUnknownPatientReturns404() throws Exception {
        mockMvc.perform(delete("/api/v1/patients/999999").with(jwt()))
                .andExpect(status().isNotFound());
    }

    @Test
    void transferFlagIsSavedAndDefaultsToFalse() throws Exception {
        String base = "{\"name\":\"Transfer\",\"birthDate\":\"1970-01-01\",\"address\":{\"street\":\"Rua A\",\"city\":\"Recife\",\"state\":\"PE\"}";
        mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON).content(base + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.transferredFromAnotherHospital").value(false));

        mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON)
                        .content(base + ",\"transferredFromAnotherHospital\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.transferredFromAnotherHospital").value(true));
    }

    @Test
    void fullCrudFlow() throws Exception {
        String body = mockMvc.perform(post("/api/v1/patients").with(jwt()).contentType(MediaType.APPLICATION_JSON).content(PATIENT_JSON))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(body, "$.id");

        mockMvc.perform(get("/api/v1/patients/" + id).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Maria Silva"));

        mockMvc.perform(put("/api/v1/patients/" + id).with(jwt()).contentType(MediaType.APPLICATION_JSON).content(UPDATED_JSON))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/patients/" + id).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Maria Souza"))
                .andExpect(jsonPath("$.birthDate").value("1981-06-21"))
                .andExpect(jsonPath("$.address.city").value("Olinda"));

        mockMvc.perform(delete("/api/v1/patients/" + id).with(jwt()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/patients/" + id).with(jwt()))
                .andExpect(status().isNotFound());
    }
}
