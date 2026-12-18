package com.saferoute.incident;

/**
 * Jab bhi incident create ya update ho, ye event publish hota hai.
 * Route/recalculation wala teammate @EventListener se is par sun kar
 * routes dobara calculate kar sakta hai (Dynamic Recalculation).
 */
public record IncidentChangedEvent(Incident incident) {}
