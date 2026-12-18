package com.saferoute.model;

import java.time.Instant;

public class Incident {
    private final String id;
    private final IncidentType type;
    private final String roadId;
    private final String description;
    private final int severity;
    private IncidentStatus status;
    private final Instant reportedAt;
    private Instant updatedAt;
    private final Instant expiresAt;

    public Incident(String id, IncidentType type, String roadId, String description,
                    int severity, Instant expiresAt) {
        this.id = id;
        this.type = type;
        this.roadId = roadId;
        this.description = description;
        this.severity = severity;
        this.status = IncidentStatus.ACTIVE;
        this.reportedAt = Instant.now();
        this.updatedAt = this.reportedAt;
        this.expiresAt = expiresAt;
    }

    public boolean isEffective() {
        if (status != IncidentStatus.ACTIVE) return false;
        return expiresAt == null || Instant.now().isBefore(expiresAt);
    }

    public void setStatus(IncidentStatus status) {
        this.status = status;
        this.updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public IncidentType getType() { return type; }
    public String getRoadId() { return roadId; }
    public String getDescription() { return description; }
    public int getSeverity() { return severity; }
    public IncidentStatus getStatus() { return status; }
    public Instant getReportedAt() { return reportedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getExpiresAt() { return expiresAt; }
}