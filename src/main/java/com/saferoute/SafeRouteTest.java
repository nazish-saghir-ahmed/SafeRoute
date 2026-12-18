package com.saferoute;

import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.time.Instant;

/**
 * Standalone test for SafeRoute core logic without Spring dependencies
 * This verifies the Dijkstra algorithm and incident handling work correctly
 */
public class SafeRouteTest {

    // ==================== MODEL CLASSES ====================

    enum IncidentType {
        ROAD_CLOSURE, ACCIDENT, OBSTRUCTION
    }

    enum IncidentStatus {
        ACTIVE, RESOLVED
    }

    static class Incident {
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

    static class RoadEdge {
        private final String roadId;
        private final String from;
        private final String to;
        private final double distance;

        public RoadEdge(String roadId, String from, String to, double distance) {
            this.roadId = roadId;
            this.from = from;
            this.to = to;
            this.distance = distance;
        }

        public String getRoadId() { return roadId; }
        public String getFrom() { return from; }
        public String getTo() { return to; }
        public double getDistance() { return distance; }
    }

    static class RouteResponse {
        private final List<String> path;
        private final Integer totalCost;
        private final String error;

        public RouteResponse(List<String> path, Integer totalCost, String error) {
            this.path = path;
            this.totalCost = totalCost;
            this.error = error;
        }

        public static RouteResponse ok(List<String> path, int cost) {
            return new RouteResponse(path, cost, null);
        }

        public static RouteResponse noRoute() {
            return new RouteResponse(List.of(), null, "No route found");
        }

        public List<String> getPath() { return path; }
        public Integer getTotalCost() { return totalCost; }
        public String getError() { return error; }
    }

    // ==================== INCIDENT SERVICE ====================

    static class IncidentService {
        private final Map<String, Incident> store = new ConcurrentHashMap<>();
        private final AtomicLong idCounter = new AtomicLong(1);

        public Incident create(IncidentType type, String roadId, String description, int severity, Integer expiresInMinutes) {
            Instant expiresAt = expiresInMinutes != null
                    ? Instant.now().plus(expiresInMinutes, java.time.temporal.ChronoUnit.MINUTES)
                    : null;

            String id = "Inc-" + idCounter.getAndIncrement();
            Incident incident = new Incident(id, type, roadId, description, severity, expiresAt);
            store.put(id, incident);
            return incident;
        }

        public List<Incident> findAll() {
            return new ArrayList<>(store.values());
        }
    }

    // ==================== ROUTING SERVICE ====================

    static class RoutingService {

        public RouteResponse findRoute(List<RoadEdge> edges, String start, String end, List<Incident> incidents) {
            Set<String> blockedRoads = new HashSet<>();
            Map<String, Double> penalties = new HashMap<>();

            for (Incident inc : incidents) {
                if (inc.isEffective()) {
                    if (inc.getType() == IncidentType.ROAD_CLOSURE) {
                        blockedRoads.add(inc.getRoadId());
                    } else {
                        double weight = inc.getType() == IncidentType.ACCIDENT ? 10.0 : 5.0;
                        penalties.put(inc.getRoadId(), penalties.getOrDefault(inc.getRoadId(), 0.0) + (weight * inc.getSeverity()));
                    }
                }
            }

            Map<String, List<RoadEdge>> graph = new HashMap<>();
            for (RoadEdge edge : edges) {
                graph.computeIfAbsent(edge.getFrom(), k -> new ArrayList<>()).add(edge);
            }

            if (!graph.containsKey(start) || !graph.containsKey(end)) {
                return new RouteResponse(List.of(), null, "Start or destination location does not exist.");
            }

            Map<String, Double> cost = new HashMap<>();
            Map<String, String> previous = new HashMap<>();
            for (String location : graph.keySet()) {
                cost.put(location, Double.POSITIVE_INFINITY);
            }
            cost.put(end, Double.POSITIVE_INFINITY);

            PriorityQueue<Node> pq = new PriorityQueue<>(Comparator.comparingDouble(n -> n.cost));
            cost.put(start, 0.0);
            pq.add(new Node(start, 0.0));

            while (!pq.isEmpty()) {
                Node currNode = pq.poll();
                String current = currNode.location;
                if (currNode.cost > cost.get(current)) continue;
                if (current.equals(end)) break;

                List<RoadEdge> neighbors = graph.get(current);
                if (neighbors == null) continue;

                for (RoadEdge road : neighbors) {
                    if (blockedRoads.contains(road.getRoadId())) continue;
                    double roadCost = road.getDistance() + penalties.getOrDefault(road.getRoadId(), 0.0);
                    String next = road.getTo();
                    double newCost = cost.get(current) + roadCost;
                    if (newCost < cost.get(next)) {
                        cost.put(next, newCost);
                        previous.put(next, current);
                        pq.add(new Node(next, newCost));
                    }
                }
            }

            if (cost.get(end).equals(Double.POSITIVE_INFINITY)) {
                return RouteResponse.noRoute();
            }

            List<String> path = new ArrayList<>();
            String current = end;
            while (current != null) {
                path.add(current);
                current = previous.get(current);
            }
            Collections.reverse(path);
            int totalCostInt = (int) Math.round(cost.get(end));
            return RouteResponse.ok(path, totalCostInt);
        }

        private static class Node {
            String location;
            double cost;
            Node(String location, double cost) { this.location = location; this.cost = cost; }
        }
    }

    // ==================== ROAD GRAPH ====================

    static class RoadGraphService {
        private final List<RoadEdge> allEdges = new ArrayList<>();

        public RoadGraphService() {
            addRoad("R1", "A", "B", 4.0);
            addRoad("R2", "A", "C", 2.0);
            addRoad("R3", "C", "B", 1.0);
            addRoad("R4", "B", "D", 3.0);
            addRoad("R5", "C", "D", 5.0);
            addRoad("R6", "D", "E", 2.0);
        }

        public void addRoad(String roadId, String from, String to, double distance) {
            RoadEdge edge1 = new RoadEdge(roadId, from, to, distance);
            RoadEdge edge2 = new RoadEdge(roadId, to, from, distance);
            allEdges.add(edge1);
            allEdges.add(edge2);
        }

        public List<RoadEdge> getEdges() {
            return allEdges;
        }
    }

    // ==================== MAIN TEST ====================

    public static void main(String[] args) {
        System.out.println("=== SafeRoute Core Logic Test ===\n");

        RoadGraphService roads = new RoadGraphService();
        IncidentService incidents = new IncidentService();
        RoutingService routing = new RoutingService();

        // Test 1: Basic route without incidents
        System.out.println("Test 1: Route A -> E (no incidents)");
        RouteResponse result = routing.findRoute(roads.getEdges(), "A", "E", incidents.findAll());
        printResult(result);

        // Test 2: Route with accident on R4 (B-D)
        System.out.println("\nTest 2: Route A -> E with accident on R4 (severity 3)");
        incidents.create(IncidentType.ACCIDENT, "R4", "Accident on B-D", 3, 60);
        result = routing.findRoute(roads.getEdges(), "A", "E", incidents.findAll());
        printResult(result);

        // Test 3: Route with road closure on R4
        System.out.println("\nTest 3: Route A -> E with road closure on R4");
        incidents = new IncidentService(); // reset
        incidents.create(IncidentType.ROAD_CLOSURE, "R4", "Road closed B-D", 1, 60);
        result = routing.findRoute(roads.getEdges(), "A", "E", incidents.findAll());
        printResult(result);

        // Test 4: Route with obstruction on R2
        System.out.println("\nTest 4: Route A -> E with obstruction on R2 (A-C)");
        incidents = new IncidentService();
        incidents.create(IncidentType.OBSTRUCTION, "R2", "Tree on A-C", 2, 60);
        result = routing.findRoute(roads.getEdges(), "A", "E", incidents.findAll());
        printResult(result);

        // Test 5: Multiple incidents
        System.out.println("\nTest 5: Route A -> E with multiple incidents");
        incidents = new IncidentService();
        incidents.create(IncidentType.ACCIDENT, "R1", "Accident on A-B", 2, 60);
        incidents.create(IncidentType.OBSTRUCTION, "R3", "Debris on C-B", 1, 60);
        result = routing.findRoute(roads.getEdges(), "A", "E", incidents.findAll());
        printResult(result);

        // Test 6: Route that doesn't exist
        System.out.println("\nTest 6: Route X -> Y (invalid nodes)");
        result = routing.findRoute(roads.getEdges(), "X", "Y", incidents.findAll());
        printResult(result);

        // Test 7: Incident expiration (simulated by creating resolved incident)
        System.out.println("\nTest 7: Resolved incident should not affect routing");
        incidents = new IncidentService();
        Incident resolved = incidents.create(IncidentType.ROAD_CLOSURE, "R4", "Closed B-D", 1, 60);
        resolved.setStatus(IncidentStatus.RESOLVED);
        result = routing.findRoute(roads.getEdges(), "A", "E", incidents.findAll());
        printResult(result);

        System.out.println("\n=== All Tests Complete ===");
    }

    private static void printResult(RouteResponse result) {
        if (result.getError() != null) {
            System.out.println("  ERROR: " + result.getError());
        } else {
            System.out.println("  Path: " + String.join(" -> ", result.getPath()));
            System.out.println("  Total Cost: " + result.getTotalCost());
        }
    }
}