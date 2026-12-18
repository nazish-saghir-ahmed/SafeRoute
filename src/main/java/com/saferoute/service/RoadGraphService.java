package com.saferoute.service;

import com.saferoute.model.RoadEdge;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class RoadGraphService {

    private final Map<String, List<RoadEdge>> adjacencyMap = new HashMap<>();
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
        adjacencyMap.computeIfAbsent(from, k -> new ArrayList<>()).add(edge1);
        adjacencyMap.computeIfAbsent(to, k -> new ArrayList<>()).add(edge2);
        allEdges.add(edge1);
    }

    public Map<String, List<RoadEdge>> getAdjacencyMap() {
        return adjacencyMap;
    }

    public List<RoadEdge> getEdges() {
        return allEdges;
    }

    public static class RoadEdge {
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
}