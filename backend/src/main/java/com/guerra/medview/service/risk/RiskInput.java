package com.guerra.medview.service.risk;

/** Clinical data used by the risk engine (kept apart from the database entities). */
public record RiskInput(
        int age,
        int systolicPressure,
        int diastolicPressure,
        int glucoseMgDl,
        boolean fasting,
        boolean diabetes,
        boolean hypertension,
        boolean cardiovascularDisease,
        boolean kidneyDisease,
        boolean obesity
) {
}
