package com.saferoute.incident;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateIncidentRequest(
        @NotNull IncidentType type,
        @NotBlank String roadId,
        String description,
        @Min(1) @Max(5) Integer severity,       // optional, default 3
        Integer expiresInMinutes                 // optional
) {}
