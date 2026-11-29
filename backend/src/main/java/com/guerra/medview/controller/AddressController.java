package com.guerra.medview.controller;

import com.guerra.medview.dto.AddressLookupResponse;
import com.guerra.medview.service.CepService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/addresses")
@Tag(name = "Addresses", description = "Address lookup by CEP (external API: ViaCEP)")
public class AddressController {

    private final CepService cepService;

    public AddressController(CepService cepService) {
        this.cepService = cepService;
    }

    @GetMapping("/cep/{cep}")
    @Operation(summary = "Find an address by CEP",
            description = "Calls the external ViaCEP API. The CEP can be sent with or without the dash (55640000 or 55640-000).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Address found"),
            @ApiResponse(responseCode = "400", description = "CEP does not have 8 digits", content = @Content),
            @ApiResponse(responseCode = "404", description = "CEP not found", content = @Content),
            @ApiResponse(responseCode = "502", description = "ViaCEP is unavailable", content = @Content)
    })
    public ResponseEntity<AddressLookupResponse> findByCep(@PathVariable String cep) {
        return ResponseEntity.ok(cepService.lookup(cep));
    }
}
