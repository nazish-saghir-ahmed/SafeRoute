package com.saferoute.incident;

public enum IncidentType {
    ROAD_CLOSURE,   // road poori band: route calculation mein is road ko skip karna hai
    ACCIDENT,       // road khuli hai lekin penalty lagegi
    OBSTRUCTION     // temporary rukawat (construction, tree, flooding etc.)
}
