package com.guerra.medview.integration;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Part of the JSON answered by the external ViaCEP API (https://viacep.com.br).
 * For a CEP that does not exist it answers 200 with {"erro": true}.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ViaCepResponse(
        String cep,
        String logradouro,
        String bairro,
        String localidade,
        String uf,
        Object erro
) {

    public boolean notFound() {
        return erro != null && !"false".equalsIgnoreCase(String.valueOf(erro));
    }
}
