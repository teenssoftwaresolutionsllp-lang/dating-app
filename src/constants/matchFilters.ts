export const UNLIMITED_DISTANCE_KM = 1000;
export const ANYWHERE_DISTANCE_LABEL = "Any Where";

export const DISTANCE_OPTIONS = [
  "5 km",
  "10 km",
  "25 km",
  "50 km",
  ANYWHERE_DISTANCE_LABEL,
] as const;

export const RELIGION_OPTIONS = [
  "Open to all",
  "Hindu",
  "Muslim",
  "Christian",
  "Sikh",
  "Jain",
  "Buddhist",
  "Spiritual - not religious",
  "Agnostic",
  "Atheist",
  "Other",
] as const;

/**
 * Parse a UI distance label (e.g. "25 km" or "Any Where") into backend kilometers.
 */
export function parseDistanceOptionKm(label?: string | null): number {
  if (!label) return 50;
  const normalized = label.trim().toLowerCase();
  if (normalized === "any where" || normalized === "anywhere") {
    return UNLIMITED_DISTANCE_KM;
  }
  const numeric = parseInt(label.replace(/\D/g, ""), 10);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 50;
}

/**
 * Format a saved backend distance in km back to the closest UI option label.
 */
export function formatDistanceOptionLabel(maxDistanceKm?: number | null): string {
  if (!maxDistanceKm || maxDistanceKm >= UNLIMITED_DISTANCE_KM) {
    return ANYWHERE_DISTANCE_LABEL;
  }
  const exact = `${maxDistanceKm} km`;
  if ((DISTANCE_OPTIONS as readonly string[]).includes(exact)) {
    return exact;
  }
  return exact;
}
