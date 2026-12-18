package com.saferoute.service;

import com.saferoute.exception.IncidentNotFoundException;
import com.saferoute.model.CreateIncidentRequest;
import com.saferoute.model.Incident;
import com.saferoute.model.IncidentStatus;
import com.saferoute.model.IncidentType;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class IncidentService {

    private final Map<String, Incident> store = new ConcurrentHashMap<>();
    private final AtomicLong idCounter = new AtomicLong(1);

    public Incident create(CreateIncidentRequest req) {
        int severity = req.severity() != null ? req.severity() : 3;
        Instant expiresAt = req.expiresInMinutes() != null
                ? Instant.now().plus(req.expiresInMinutes(), java.time.temporal.ChronoUnit.MINUTES)
                : null;

        String id = "Inc-" + idCounter.getAndIncrement();
        Incident incident = new Incident(
                id,
                req.type(),
                req.roadId(),
                req.description(),
                severity,
                expiresAt);

        store.put(id, incident);
        return incident;
    }

    public List<Incident> list(IncidentStatus status, IncidentType type, String roadId) {
        return store.values().stream()
                .filter(i -> status == null || i.getStatus() == status)
                .filter(i -> type == null || i.getType() == type)
                .filter(i -> roadId == null || i.getRoadId().equals(roadId))
                .sorted(Comparator.comparing(Incident::getReportedAt).reversed())
                .toList();
    }

    public List<Incident> findAll() {
        return new ArrayList<>(store.values());
    }

    public Incident get(String id) {
        Incident incident = store.get(id);
        if (incident == null) throw new IncidentNotFoundException(id);
        return incident;
    }

    public Incident updateStatus(String id, IncidentStatus status) {
        Incident incident = get(id);
        incident.setStatus(status);
        return incident;
    }

    public boolean isRoadBlocked(String roadId) {
        return store.values().stream()
                .anyMatch(i -> i.isEffective()
                        && i.getRoadId().equals(roadId)
                        && i.getType() == IncidentType.ROAD_CLOSURE);
    }

    public double getPenalty(String roadId) {
        return store.values().stream()
                .filter(i -> i.isEffective() && i.getRoadId().equals(roadId))
                .filter(i -> i.getType() != IncidentType.ROAD_CLOSURE)
                .mapToDouble(i -> baseWeight(i.getType()) * i.getSeverity())
                .sum();
    }

    private double baseWeight(IncidentType type) {
        return switch (type) {
            case ACCIDENT -> 10.0;
            case OBSTRUCTION -> 5.0;
            case ROAD_CLOSURE -> 0.0;
        };
    }
}