package com.guerra.medview.dto;

import com.guerra.medview.model.Patient;

import java.time.LocalDate;

public record PatientResponse(Long id, String name, LocalDate birthDate, AddressResponse address) {

    public static PatientResponse from(Patient patient) {
        return new PatientResponse(patient.getId(), patient.getName(), patient.getBirthDate(),
                AddressResponse.from(patient.getAddress()));
    }
}
