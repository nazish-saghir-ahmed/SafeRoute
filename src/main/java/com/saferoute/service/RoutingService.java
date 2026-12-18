package com.saferoute.service;

import com.saferoute.event.IncidentChangedEvent;
import com.saferoute.model.Incident;
import com.saferoute.model.IncidentType;
import com.saferoute.model.RoadEdge;
import com.saferoute.model.RouteResponse;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class RoutingService {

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

        Node(String location, double cost) {
            this.location = location;
            this.cost = cost;
        }
    }
}