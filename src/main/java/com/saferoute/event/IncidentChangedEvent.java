package com.saferoute.event;

import com.saferoute.model.Incident;

public record IncidentChangedEvent(Incident incident) {}