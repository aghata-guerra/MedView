package com.guerra.medview.controller;

import com.guerra.medview.dto.TriageRequest;
import com.guerra.medview.dto.TriageResponse;
import com.guerra.medview.exception.InvalidCredentialsException;
import com.guerra.medview.model.Triage;
import com.guerra.medview.service.TriageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@Tag(name = "Triages", description = "Clinical triage of a patient, performed by the logged-in doctor")
public class TriageController {

    private final TriageService triageService;

    public TriageController(TriageService triageService) {
        this.triageService = triageService;
    }

    @PostMapping("/api/v1/patients/{patientId}/triages")
    @Operation(summary = "Register a triage for a patient",
            description = "The doctor is taken from the JWT. The age is computed from the patient's birth date.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Triage created"),
            @ApiResponse(responseCode = "400", description = "Invalid request body", content = @Content),
            @ApiResponse(responseCode = "404", description = "Patient not found", content = @Content),
            @ApiResponse(responseCode = "422", description = "Business rule violated "
                    + "(patient without birth date, or systolic <= diastolic)", content = @Content)
    })
    public ResponseEntity<TriageResponse> register(@PathVariable Long patientId,
                                                   @Valid @RequestBody TriageRequest request,
                                                   @Parameter(hidden = true) @AuthenticationPrincipal Jwt jwt) {
        Triage saved = triageService.register(patientId, doctorIdFrom(jwt), request);
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/v1/triages/{id}")
                .buildAndExpand(saved.getId())
                .toUri();
        return ResponseEntity.created(location).body(TriageResponse.from(saved));
    }

    @GetMapping("/api/v1/triages/{id}")
    @Operation(summary = "Find a triage by id")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Triage found"),
            @ApiResponse(responseCode = "404", description = "Triage not found", content = @Content)
    })
    public ResponseEntity<TriageResponse> findById(@PathVariable Long id) {
        return ResponseEntity.ok(TriageResponse.from(triageService.findById(id)));
    }

    @GetMapping("/api/v1/patients/{patientId}/triages")
    @Operation(summary = "Triage history of a patient (most recent first)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "List of triages (may be empty)"),
            @ApiResponse(responseCode = "404", description = "Patient not found", content = @Content)
    })
    public ResponseEntity<List<TriageResponse>> findByPatient(@PathVariable Long patientId) {
        return ResponseEntity.ok(triageService.findByPatient(patientId).stream().map(TriageResponse::from).toList());
    }

    /** The JWT subject is the doctor id (see JwtService). */
    private static Long doctorIdFrom(Jwt jwt) {
        try {
            return Long.parseLong(jwt.getSubject());
        } catch (RuntimeException ex) {
            throw new InvalidCredentialsException();
        }
    }
}
