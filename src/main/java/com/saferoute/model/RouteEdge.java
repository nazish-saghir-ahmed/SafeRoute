package com.saferoute.model;

public class RouteEdge {
    private final String roadId;
    private final String from;
    private final String to;
    private final double distance;

    public RouteEdge(String roadId, String from, String to, double distance) {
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