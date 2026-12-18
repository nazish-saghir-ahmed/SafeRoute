# SafeRoute - Emergency Route Intelligence Engine

SafeRoute is a backend-only project that models a road network as a graph and returns
suitable routes based on distance and road conditions. It includes an incident management
API for reporting road closures, accidents, and obstructions, and integrates them into
Dijkstra-based route calculation with dynamic recalculation.

## Tech Stack

- Java 17
- Spring Boot 3.2 (REST APIs)
- Maven (build tool & dependencies)
- Jackson (JSON parsing)
- springdoc-openapi (Swagger UI)
- JUnit 5 (unit tests)

## Project Structure

```
src/main/java/com/saferoute/
├── SafeRouteApplication.java        # Spring Boot entry point
├── model/
│   ├── Incident.java                # Incident entity
│   ├── IncidentType.java            # ROAD_CLOSURE, ACCIDENT, OBSTRUCTION
│   ├── IncidentStatus.java          # ACTIVE, RESOLVED
│   ├── CreateIncidentRequest.java   # Request DTO for incident reporting
│   ├── UpdateStatusRequest.java     # Request DTO for status update
│   ├── RouteRequest.java            # Request DTO for route calculation
│   └── RouteResponse.java           # Response DTO for route result
├── service/
│   ├── IncidentService.java         # Incident CRUD + penalty/blocked helpers
│   ├── RoadGraphService.java        # Road network graph (sample data)
│   └── RoutingService.java          # Dijkstra shortest-path algorithm
├── controller/
│   ├── IncidentController.java      # POST /api/incidents, GET/PATCH
│   └── RouteController.java         # POST /api/route
├── event/
│   └── IncidentChangedEvent.java    # Event published on incident change
└── exception/
    ├── ApiExceptionHandler.java     # Global exception handling
    └── IncidentNotFoundException.java

src/main/resources/
└── application.properties
```

## API Endpoints

### Incident Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/incidents` | Report a new incident |
| GET | `/api/incidents` | List incidents (filters: ?status, ?type, ?roadId) |
| GET | `/api/incidents/{id}` | Get incident by ID |
| PATCH | `/api/incidents/{id}/status` | Update incident status |

### Route Calculation

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/route` | Calculate route between origin and destination |

## Build & Run

```bash
mvn clean package
mvn spring-boot:run
```

The API will be available at `http://localhost:8080`.

## Requirements Met

- Road network represented as a graph using sample data
- Incident ingestion: accepts reports such as closures, accidents, obstructions
- Route calculation: shortest-path between origin and destination using Dijkstra
- Route cost: includes road distance + incident-based penalties
- Dynamic recalculation: routes update when incidents change
- Data & APIs: exposes REST APIs to submit incidents and request routes