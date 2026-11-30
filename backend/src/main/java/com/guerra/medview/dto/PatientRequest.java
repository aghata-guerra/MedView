package com.guerra.medview.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;

import java.time.LocalDate;

public record PatientRequest(
        @Schema(example = "Maria Silva")
        @NotBlank String name,

        @Schema(example = "1980-05-20", description = "Format yyyy-MM-dd")
        @NotNull @Past LocalDate birthDate,

        @Valid @NotNull AddressRequest address,

        @Schema(example = "false", description = "Was the patient transferred from another hospital? "
                + "Omitted means false")
        boolean transferredFromAnotherHospital
) {
}
