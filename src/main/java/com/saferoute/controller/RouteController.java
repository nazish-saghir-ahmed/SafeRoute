package com.saferoute.controller;

import com.saferoute.model.RouteRequest;
import com.saferoute.model.RouteResponse;
import com.saferoute.service.IncidentService;
import com.saferoute.service.RoadGraphService;
import com.saferoute.service.RoutingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/route")
public class RouteController {

    private final RoadGraphService roads;
    private final IncidentService incidents;
    private final RoutingService routing;

    public RouteController(RoadGraphService roads, IncidentService incidents, RoutingService routing) {
        this.roads = roads;
        this.incidents = incidents;
        this.routing = routing;
    }

    @PostMapping
    public ResponseEntity<RouteResponse> route(@RequestBody RouteRequest req) {
        if (req.origin() == null || req.destination() == null) {
            return ResponseEntity.badRequest()
                    .body(new RouteResponse(java.util.List.of(), null, "origin and destination are required"));
        }
        RouteResponse result = routing.findRoute(
                roads.getEdges(), req.origin(), req.destination(), incidents.findAll());
        if (result.error() != null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(result);
        }
        return ResponseEntity.ok(result);
    }
}