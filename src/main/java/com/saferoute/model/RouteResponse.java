package com.saferoute.model;

import java.util.List;

public record RouteResponse(List<String> path, Integer totalCost, String error) {
    public static RouteResponse ok(List<String> path, int cost) {
        return new RouteResponse(path, cost, null);
    }

    public static RouteResponse noRoute() {
        return new RouteResponse(List.of(), null, "No route found");
    }
}