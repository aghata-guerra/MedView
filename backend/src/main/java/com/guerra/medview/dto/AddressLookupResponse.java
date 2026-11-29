package com.guerra.medview.dto;

/** Address found for a CEP, in the same shape the patient form uses (plus the neighborhood). */
public record AddressLookupResponse(String cep, String street, String neighborhood, String city, String state) {
}
