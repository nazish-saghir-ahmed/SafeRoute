package com.saferoute.incident;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class IncidentService {

    private final Map<String, Incident> store = new ConcurrentHashMap<>();
    private final ApplicationEventPublisher publisher;

    public IncidentService(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    public Incident create(CreateIncidentRequest req) {
        int severity = req.severity() != null ? req.severity() : 3;
        Instant expiresAt = req.expiresInMinutes() != null
                ? Instant.now().plus(req.expiresInMinutes(), ChronoUnit.MINUTES)
                : null;

        Incident incident = new Incident(
                UUID.randomUUID().toString(),
                req.type(),
                req.roadId(),
                req.description(),
                severity,
                expiresAt);

        store.put(incident.getId(), incident);
        publisher.publishEvent(new IncidentChangedEvent(incident));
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

    public Incident get(String id) {
        Incident incident = store.get(id);
        if (incident == null) throw new IncidentNotFoundException(id);
        return incident;
    }

    public Incident updateStatus(String id, IncidentStatus status) {
        Incident incident = get(id);
        incident.setStatus(status);
        publisher.publishEvent(new IncidentChangedEvent(incident));
        return incident;
    }

    // ---------- Route calculation wale teammate ke liye helper methods ----------

    /** Is road par koi active ROAD_CLOSURE hai? Hai to route mein is edge ko skip karo. */
    public boolean isRoadBlocked(String roadId) {
        return store.values().stream()
                .anyMatch(i -> i.isEffective()
                        && i.getRoadId().equals(roadId)
                        && i.getType() == IncidentType.ROAD_CLOSURE);
    }

    /** Road ki extra cost (penalty). Closure par kaam nahi aata kyunki wo blocked hai. */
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
