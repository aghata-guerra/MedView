package com.guerra.medview.dto;

import com.guerra.medview.model.Referral;
import com.guerra.medview.model.RiskLevel;
import com.guerra.medview.model.Triage;

import java.time.LocalDateTime;
import java.util.List;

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
        String notes,
        RiskLevel riskLevel,
        Integer riskScore,
        List<String> riskReasons,
        Referral referral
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
                t.getNotes(),
                t.getRiskLevel(),
                t.getRiskScore(),
                List.copyOf(t.getRiskReasons()),
                t.getReferral());
    }
}
