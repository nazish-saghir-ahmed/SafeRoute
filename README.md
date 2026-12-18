<div align="center">

#  S A F E R O U T E

### Because the shortest road isn't always the safe one.

**Emergency Route Intelligence Engine**

![Java](https://img.shields.io/badge/Java-17-orange?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2-6DB33F?logo=springboot&logoColor=white)
![Maven](https://img.shields.io/badge/build-Maven-C71A36?logo=apachemaven&logoColor=white)
![Algorithm](https://img.shields.io/badge/algorithm-Dijkstra-blue)
![API](https://img.shields.io/badge/docs-Swagger%20UI-85EA2D?logo=swagger&logoColor=black)

[Overview](#overview) · [Tech Stack](#tech-stack) · [Architecture](#architecture) · [Workflows](#workflows) · [API](#api) · [Quick Start](#quick-start)

</div>

---

## Overview

SafeRoute is a backend engine that finds the best emergency route using Dijkstra's algorithm, factoring in road distance and incident penalties such as accidents, closures, and obstructions. It exposes APIs to report incidents and request routes, and recalculates automatically when road conditions change.

```
cost(road) = distance + incident_penalty
```

| Incident | Effect on road |
|----------|----------------|
| Accident | Adds a penalty to the road cost |
| Obstruction | Adds a penalty to the road cost |
| Closure | Road becomes impassable |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Language | Java 17 |
| Framework | Spring Boot 3.2 (Spring Web, `@RestController`) |
| Build tool | Maven (`pom.xml`) |
| JSON | Jackson (reads `roads.json`, request and response bodies) |
| API docs | springdoc-openapi (Swagger UI generated automatically) |
| Algorithm | Dijkstra with `PriorityQueue` over an adjacency map |
| Road data | `roads.json` |
| Incident storage | In-memory list (H2 or SQLite with Spring Data JPA planned) |
| Testing | JUnit 5, Postman, cURL |
| Tools | Git, GitHub, VS Code or IntelliJ |

---

## Architecture

```mermaid
flowchart LR
    Client["Client / Responder"] --> API["REST Controllers"]

    subgraph Backend["SafeRoute (Spring Boot)"]
        API --> IS["Incident Service"]
        API --> RS["Route Service"]
        IS --> IR[("Incident Store<br/>in-memory list")]
        RS --> IR
        RS --> CE["Cost Engine"]
        CE --> DJ["Dijkstra<br/>PriorityQueue"]
        DJ --> G[("Road Graph<br/>adjacency map")]
        RJ[/"roads.json"/] --> G
    end

    RS --> Client
```

| Component | Responsibility |
|-----------|----------------|
| **Road Graph** | Intersections as nodes, roads as weighted edges, stored in an adjacency map and loaded from `roads.json` |
| **Incident Service** | Create, list, and update incidents |
| **Cost Engine** | Applies distance plus incident penalties to every edge |
| **Dijkstra** | Finds the lowest-cost path from origin to destination |
| **Route Service** | Fetches active incidents, computes the route, and recalculates on change |

---

## Workflows

### 1. Route request

```mermaid
sequenceDiagram
    actor R as Responder
    participant A as API
    participant S as Route Service
    participant I as Incident Store
    participant D as Dijkstra

    R->>A: POST /routes (origin, destination)
    A->>S: calculateRoute()
    S->>I: get active incidents
    I-->>S: incidents
    S->>D: run with distance + penalties
    D-->>S: best path and total cost
    S-->>A: route
    A-->>R: path, totalCost
```

### 2. Dynamic recalculation

```mermaid
flowchart TD
    A["Incident reported or status changed"] --> B{"Type"}
    B -->|Closure| C["Mark road as blocked"]
    B -->|Accident or obstruction| D["Add penalty to road cost"]
    B -->|Resolved| E["Remove penalty or unblock road"]
    C --> F["Recalculate route"]
    D --> F
    E --> F
    F --> G["Return updated route"]
```

### 3. Incident lifecycle

```mermaid
stateDiagram-v2
    [*] --> Active: Incident reported
    Active --> Resolved: Cleared by operator
    Resolved --> [*]
```

### 4. How a route changes

The shortest road is not always the best one. Here, the incident on the direct road makes the longer route cheaper.

```mermaid
flowchart LR
    A((A)) -- "4" --> B((B))
    B -- "3  accident +10" --> D((D))
    A -- "5" --> C((C))
    C -- "6" --> D

    style B fill:#fff3cd,stroke:#e0a800
```

| Route | Distance | Penalty | Total |
|-------|----------|---------|-------|
| A → B → D | 7 | +10 | 17 |
| A → C → D | 11 | 0 | **11 (selected)** |

---

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/incidents` | Report a new incident |
| `GET` | `/incidents` | List all incidents |
| `PATCH` | `/incidents/{id}` | Update status (active / resolved) |
| `POST` | `/routes` | Calculate a route from origin to destination |

Interactive documentation is available through Swagger UI at `http://localhost:8080/swagger-ui.html` once the app is running. A Postman collection is available in `docs/`.

**Report an incident**

```bash
curl -X POST http://localhost:8080/incidents \
  -H "Content-Type: application/json" \
  -d '{"road": "B-D", "type": "accident", "status": "active"}'
```

**Request a route**

```bash
curl -X POST http://localhost:8080/routes \
  -H "Content-Type: application/json" \
  -d '{"origin": "A", "destination": "D"}'
```

```json
{
  "path": ["A", "C", "D"],
  "totalCost": 11,
  "incidentsConsidered": 1
}
```

---

## Quick Start

### Prerequisites

- Java 17
- Maven 3.8+

### Run

```bash
git clone https://github.com/<your-username>/saferoute.git
cd saferoute
mvn spring-boot:run
```

The server starts on `http://localhost:8080`.

### Test

```bash
mvn test
```

---

## Project Structure

```
saferoute/
├── src/
│   ├── main/
│   │   ├── java/.../saferoute/
│   │   │   ├── graph/        road graph and roads.json loader
│   │   │   ├── routing/      Dijkstra and cost calculation
│   │   │   ├── incident/     incident model, service, controller
│   │   │   └── route/        route service and controller
│   │   └── resources/
│   │       └── roads.json    sample road network
│   └── test/java/...         JUnit 5 unit tests
├── docs/                     architecture diagram, Postman collection
└── pom.xml
```

---

## Roadmap

- [x] Road graph and Dijkstra routing
- [x] Incident-based route cost
- [x] Swagger UI via springdoc-openapi
- [ ] Alternative route suggestions
- [ ] Incident expiry
- [ ] Persistent storage with H2 or SQLite and Spring Data JPA
- [ ] Unit tests with JUnit 5

---

## Team

| Part | Responsibility |
|------|----------------|
| 1 | Road graph, sample data, Dijkstra route calculation |
| 2 | Incident API: report, list, update status |
| 3 | Route API and dynamic recalculation |
| 4 | Tests, docs, Postman requests, alternative routes |

---

<div align="center">

Built for faster, safer emergency response.

</div>
