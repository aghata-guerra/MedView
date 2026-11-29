package com.guerra.medview.exception;

public class PatientHasTriagesException extends RuntimeException {

    public PatientHasTriagesException(Long patientId) {
        super("Patient " + patientId + " already has triages and cannot be deleted");
    }
}
