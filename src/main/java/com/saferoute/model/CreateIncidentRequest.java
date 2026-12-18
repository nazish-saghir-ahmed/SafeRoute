package com.saferoute.model;

public record CreateIncidentRequest(
        IncidentType type,
        String roadId,
        String description,
        Integer severity,
        Integer expiresInMinutes
) {}