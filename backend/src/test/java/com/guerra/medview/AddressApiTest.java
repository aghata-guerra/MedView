package com.guerra.medview;

import com.guerra.medview.dto.AddressLookupResponse;
import com.guerra.medview.exception.CepNotFoundException;
import com.guerra.medview.exception.ExternalServiceUnavailableException;
import com.guerra.medview.exception.InvalidCepException;
import com.guerra.medview.service.CepService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:medview-address;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class AddressApiTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CepService cepService;

    @Test
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/addresses/cep/55640000")).andExpect(status().isUnauthorized());
    }

    @Test
    void returnsTheAddress() throws Exception {
        when(cepService.lookup("55640000")).thenReturn(
                new AddressLookupResponse("55640000", "Rua Exemplo", "Centro", "Gravatá", "PE"));

        mockMvc.perform(get("/api/v1/addresses/cep/55640000").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.street").value("Rua Exemplo"))
                .andExpect(jsonPath("$.city").value("Gravatá"))
                .andExpect(jsonPath("$.state").value("PE"));
    }

    @Test
    void invalidCepReturns400() throws Exception {
        when(cepService.lookup("123")).thenThrow(new InvalidCepException());

        mockMvc.perform(get("/api/v1/addresses/cep/123").with(jwt())).andExpect(status().isBadRequest());
    }

    @Test
    void unknownCepReturns404() throws Exception {
        when(cepService.lookup("99999999")).thenThrow(new CepNotFoundException("99999999"));

        mockMvc.perform(get("/api/v1/addresses/cep/99999999").with(jwt())).andExpect(status().isNotFound());
    }

    @Test
    void externalFailureReturns502() throws Exception {
        when(cepService.lookup("55640000")).thenThrow(new ExternalServiceUnavailableException("ViaCEP", null));

        mockMvc.perform(get("/api/v1/addresses/cep/55640000").with(jwt())).andExpect(status().isBadGateway());
    }
}
