# Incidents API (SafeRoute)

Dependencies (pom.xml): spring-boot-starter-web, spring-boot-starter-validation
Java 17+. Files `com.saferoute.incident` package mein rakho.

## Endpoints
POST   /api/incidents              -> incident report karo
GET    /api/incidents              -> list (?status=ACTIVE&type=ACCIDENT&roadId=R1)
GET    /api/incidents/{id}         -> ek incident
PATCH  /api/incidents/{id}/status  -> {"status":"RESOLVED"}

## Example
POST /api/incidents
{"type":"ROAD_CLOSURE","roadId":"R1","description":"Flooded road","severity":5,"expiresInMinutes":60}
