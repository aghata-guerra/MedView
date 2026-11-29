package com.guerra.medview.dto;

import com.guerra.medview.model.Triage;

import java.time.LocalDateTime;

public record TriageResponse(
        Long id,
        Long patientId,
        String patientName,
        Long doctorId,
        String doctorName,
        LocalDateTime triagedAt,
        int ageAtTriage,
        int systolicPressure,
        int diastolicPressure,
        int glucoseMgDl,
        boolean fasting,
        boolean diabetes,
        boolean hypertension,
        boolean cardiovascularDisease,
        boolean kidneyDisease,
        boolean obesity,
        String notes
) {

    public static TriageResponse from(Triage t) {
        return new TriageResponse(
                t.getId(),
                t.getPatient().getId(),
                t.getPatient().getName(),
                t.getDoctor().getId(),
                t.getDoctor().getName(),
                t.getTriagedAt(),
                t.getAgeAtTriage(),
                t.getSystolicPressure(),
                t.getDiastolicPressure(),
                t.getGlucoseMgDl(),
                t.isFasting(),
                t.isDiabetes(),
                t.isHypertension(),
                t.isCardiovascularDisease(),
                t.isKidneyDisease(),
                t.isObesity(),
                t.getNotes());
    }
}
