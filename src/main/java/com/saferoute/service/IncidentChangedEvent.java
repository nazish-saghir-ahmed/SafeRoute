package com.saferoute.service;

import com.saferoute.model.Incident;
import org.springframework.context.ApplicationEvent;

public class IncidentChangedEvent extends ApplicationEvent {

    private final Incident incident;

    public IncidentChangedEvent(Incident incident) {
        super(incident);
        this.incident = incident;
    }

    public Incident getIncident() {
        return incident;
    }
}