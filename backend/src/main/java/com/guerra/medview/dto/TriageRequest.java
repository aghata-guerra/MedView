package com.guerra.medview.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Clinical data collected by the doctor during the triage.
 * Comorbidity flags that are omitted are treated as false.
 */
public record TriageRequest(
        @Schema(example = "150", description = "Systolic blood pressure (mmHg)")
        @NotNull @Min(50) @Max(300) Integer systolicPressure,

        @Schema(example = "95", description = "Diastolic blood pressure (mmHg)")
        @NotNull @Min(30) @Max(200) Integer diastolicPressure,

        @Schema(example = "180", description = "Blood glucose (mg/dL)")
        @NotNull @Min(20) @Max(1000) Integer glucoseMgDl,

        @Schema(example = "true", description = "Was the glucose measured while fasting?")
        @NotNull Boolean fasting,

        boolean diabetes,
        boolean hypertension,
        boolean cardiovascularDisease,
        boolean kidneyDisease,
        boolean obesity,

        @Size(max = 500) String notes
) {
}
