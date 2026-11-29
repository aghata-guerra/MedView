package com.guerra.medview.service;

import com.guerra.medview.dto.AddressLookupResponse;
import com.guerra.medview.exception.CepNotFoundException;
import com.guerra.medview.exception.ExternalServiceUnavailableException;
import com.guerra.medview.exception.InvalidCepException;
import com.guerra.medview.integration.ViaCepResponse;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Looks up an address by CEP in the external ViaCEP API, so the doctor does not type it by hand. */
@Service
public class CepService {

    private final RestClient viaCepRestClient;

    public CepService(RestClient viaCepRestClient) {
        this.viaCepRestClient = viaCepRestClient;
    }

    public AddressLookupResponse lookup(String rawCep) {
        String cep = rawCep == null ? "" : rawCep.replaceAll("\\D", "");
        if (cep.length() != 8) {
            throw new InvalidCepException();
        }

        ViaCepResponse body;
        try {
            body = viaCepRestClient.get().uri("/ws/{cep}/json/", cep).retrieve().body(ViaCepResponse.class);
        } catch (RestClientException ex) {
            throw new ExternalServiceUnavailableException("ViaCEP", ex);
        }

        if (body == null || body.notFound()) {
            throw new CepNotFoundException(cep);
        }
        return new AddressLookupResponse(cep, text(body.logradouro()), text(body.bairro()),
                text(body.localidade()), text(body.uf()));
    }

    private static String text(String value) {
        return value == null ? "" : value;
    }
}
