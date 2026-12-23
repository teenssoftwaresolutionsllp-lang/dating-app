import type { TFunction } from "i18next";

export const UNLIMITED_DISTANCE_KM = 1000;
export const ANYWHERE_DISTANCE_LABEL = "Any Where";

export const PARTNER_AGE_MIN = 18;
export const PARTNER_AGE_MAX = 55;
export const PARTNER_AGE_DEFAULT = 35;

export const DISTANCE_SLIDER_MIN = 5;
export const DISTANCE_SLIDER_FINITE_MAX = 50;
export const DISTANCE_SLIDER_MAX = 51; // Max slider step represents "50+ km (Anywhere)" -> UNLIMITED_DISTANCE_KM
export const DISTANCE_ANYWHERE_DISPLAY = "50+ km (Anywhere)";

/**
 * Clamp preferred partner max age to the 18–55 slider range.
 */
export function clampPartnerAge(
  age?: number | null,
  fallback: number = PARTNER_AGE_DEFAULT,
): number {
  const source = typeof age === "number" && Number.isFinite(age) ? age : fallback;
  return Math.max(PARTNER_AGE_MIN, Math.min(PARTNER_AGE_MAX, Math.round(source)));
}

/**
 * Clamp a [minAge, maxAge] partner age range to 18–55 while ensuring minAge <= maxAge.
 */
export function clampPartnerAgeRange(
  minAge?: number | null,
  maxAge?: number | null,
): { minAge: number; maxAge: number } {
  const safeMin = clampPartnerAge(minAge, PARTNER_AGE_MIN);
  const safeMax = clampPartnerAge(maxAge, PARTNER_AGE_DEFAULT);
  return {
    minAge: safeMin,
    maxAge: Math.max(safeMin, safeMax),
  };
}

/**
 * Convert stored maxDistanceKm (including UNLIMITED_DISTANCE_KM) into a 5..51 slider step.
 */
export function toDistanceSliderValue(
  maxDistanceKm?: number | null,
  fallback: number = DISTANCE_SLIDER_FINITE_MAX,
): number {
  const source =
    typeof maxDistanceKm === "number" && Number.isFinite(maxDistanceKm) && maxDistanceKm > 0
      ? maxDistanceKm
      : fallback;
  if (source >= UNLIMITED_DISTANCE_KM) {
    return DISTANCE_SLIDER_MAX;
  }
  return Math.max(
    DISTANCE_SLIDER_MIN,
    Math.min(DISTANCE_SLIDER_FINITE_MAX, Math.round(source)),
  );
}

/**
 * Convert a 5..51 slider step back into stored maxDistanceKm (1000 for 50+ km / Anywhere).
 */
export function fromDistanceSliderValue(sliderValue: number): number {
  if (sliderValue >= DISTANCE_SLIDER_MAX) {
    return UNLIMITED_DISTANCE_KM;
  }
  return Math.max(
    DISTANCE_SLIDER_MIN,
    Math.min(DISTANCE_SLIDER_FINITE_MAX, Math.round(sliderValue)),
  );
}

export type DistanceTranslateFn =
  | TFunction
  | ((key: string, params?: Record<string, any>) => string);

/**
 * Format a 5..51 distance slider value for UI display, localized when `translate` is provided.
 */
export function formatDistanceSliderLabel(
  sliderValue: number,
  includeAnywhereSuffix: boolean = true,
  translate?: DistanceTranslateFn,
): string {
  if (sliderValue >= DISTANCE_SLIDER_MAX) {
    if (translate) {
      const fn = translate as (key: string, params?: any) => string;
      return includeAnywhereSuffix
        ? fn("profile.distanceAnywhere")
        : fn("profile.distancePlusKm");
    }
    return includeAnywhereSuffix ? DISTANCE_ANYWHERE_DISPLAY : "50+ km";
  }
  const km = Math.max(
    DISTANCE_SLIDER_MIN,
    Math.min(DISTANCE_SLIDER_FINITE_MAX, Math.round(sliderValue)),
  );
  if (translate) {
    const fn = translate as (key: string, params?: any) => string;
    return fn("profile.distanceKm", { distance: km });
  }
  return `${km} km`;
}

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
