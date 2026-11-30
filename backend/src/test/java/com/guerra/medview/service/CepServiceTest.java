package com.guerra.medview.service;

import com.guerra.medview.dto.AddressLookupResponse;
import com.guerra.medview.exception.CepNotFoundException;
import com.guerra.medview.exception.ExternalServiceUnavailableException;
import com.guerra.medview.exception.InvalidCepException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/** The external API is replaced by a mock server, so these tests do not need internet. */
class CepServiceTest {

    private MockRestServiceServer server;
    private CepService cepService;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://viacep.com.br");
        server = MockRestServiceServer.bindTo(builder).build();
        cepService = new CepService(builder.build());
    }

    @Test
    void returnsTheAddressFoundByViaCep() {
        server.expect(requestTo("https://viacep.com.br/ws/55640000/json/"))
                .andRespond(withSuccess("{\"cep\":\"55640-000\",\"logradouro\":\"Rua Exemplo\","
                        + "\"bairro\":\"Centro\",\"localidade\":\"Gravatá\",\"uf\":\"PE\",\"ibge\":\"2606002\"}",
                        MediaType.APPLICATION_JSON));

        AddressLookupResponse address = cepService.lookup("55640-000");

        assertEquals("55640000", address.cep());
        assertEquals("Rua Exemplo", address.street());
        assertEquals("Centro", address.neighborhood());
        assertEquals("Gravatá", address.city());
        assertEquals("PE", address.state());
        server.verify();
    }

    @Test
    void unknownCepIsNotFound() {
        server.expect(requestTo("https://viacep.com.br/ws/99999999/json/"))
                .andRespond(withSuccess("{\"erro\": true}", MediaType.APPLICATION_JSON));

        assertThrows(CepNotFoundException.class, () -> cepService.lookup("99999999"));
    }

    @Test
    void unknownCepIsNotFoundWhenErroComesAsText() {
        server.expect(requestTo("https://viacep.com.br/ws/99999999/json/"))
                .andRespond(withSuccess("{\"erro\": \"true\"}", MediaType.APPLICATION_JSON));

        assertThrows(CepNotFoundException.class, () -> cepService.lookup("99999999"));
    }

    @Test
    void invalidCepIsRejectedWithoutCallingTheExternalApi() {
        assertThrows(InvalidCepException.class, () -> cepService.lookup("123"));
        assertThrows(InvalidCepException.class, () -> cepService.lookup("abcdefgh"));
        assertThrows(InvalidCepException.class, () -> cepService.lookup(null));
        server.verify(); // no request was expected, none was made
    }

    @Test
    void failureOfTheExternalApiBecomesServiceUnavailable() {
        server.expect(requestTo("https://viacep.com.br/ws/55640000/json/"))
                .andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));

        assertThrows(ExternalServiceUnavailableException.class, () -> cepService.lookup("55640000"));
    }
}
