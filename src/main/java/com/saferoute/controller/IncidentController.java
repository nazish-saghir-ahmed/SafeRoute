package com.saferoute.controller;

import com.saferoute.model.CreateIncidentRequest;
import com.saferoute.model.Incident;
import com.saferoute.model.IncidentStatus;
import com.saferoute.model.IncidentType;
import com.saferoute.model.UpdateStatusRequest;
import com.saferoute.service.IncidentService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentService service;

    public IncidentController(IncidentService service) {
        this.service = service;
    }

    @PostMapping
    public Incident report(@RequestBody CreateIncidentRequest request) {
        return service.create(request);
    }

    @GetMapping
    public List<Incident> list(@RequestParam(required = false) IncidentStatus status,
                               @RequestParam(required = false) IncidentType type,
                               @RequestParam(required = false) String roadId) {
        return service.list(status, type, roadId);
    }

    @GetMapping("/{id}")
    public Incident get(@PathVariable String id) {
        return service.get(id);
    }

    @PatchMapping("/{id}/status")
    public Incident updateStatus(@PathVariable String id,
                                 @RequestBody UpdateStatusRequest request) {
        return service.updateStatus(id, request.status());
    }
}