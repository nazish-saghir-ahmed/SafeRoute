package com.saferoute.incident;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentService service;

    public IncidentController(IncidentService service) {
        this.service = service;
    }

    // Accident / closure / obstruction report karo
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incident report(@Valid @RequestBody CreateIncidentRequest request) {
        return service.create(request);
    }

    // Incidents ki list (optional filters: ?status=ACTIVE&type=ACCIDENT&roadId=R1)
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

    // Status badlo: ACTIVE <-> RESOLVED
    @PatchMapping("/{id}/status")
    public Incident updateStatus(@PathVariable String id,
                                 @Valid @RequestBody UpdateStatusRequest request) {
        return service.updateStatus(id, request.status());
    }
}
