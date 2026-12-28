import { router } from 'expo-router';

export const ONBOARDING_ROUTE_ORDER = [
  'set-profile',
  'birthday',
  'location',
  'relationship',
  'languages',
  'qualification',
  'study',
  'profession',
  'company',
  'income',
  'verification',
  'photos',
  'interests',
  'food-preference',
  'lifestyle',
  'nature',
  'religion',
  'looking-for',
  'ideal-match',
  'ready',
] as const;

export type OnboardingStepRoute = (typeof ONBOARDING_ROUTE_ORDER)[number];

const VALID_ONBOARDING_ROUTES = new Set<string>(ONBOARDING_ROUTE_ORDER);

const LEGACY_STEP_TO_ROUTE: Record<string, string> = {
  BASIC_DETAILS: 'set-profile',
  BIRTHDAY: 'birthday',
  LOCATION: 'location',
  RELATIONSHIP: 'relationship',
  LANGUAGES: 'languages',
  EDUCATION: 'qualification',
  KYC: 'verification',
  PHOTOS: 'photos',
  INTERESTS: 'interests',
  RELIGION: 'religion',
  LOOKING_FOR: 'looking-for',
  PREFERENCES: 'looking-for',
};

export function extractOnboardingStepFromPathname(
  pathname?: string | null,
): OnboardingStepRoute | null {
  if (!pathname) return null;
  const trimmed = pathname.trim().replace(/\/+$/, '');
  const segment = trimmed.split('/').filter(Boolean).pop() ?? '';
  if (VALID_ONBOARDING_ROUTES.has(segment)) {
    return segment as OnboardingStepRoute;
  }
  return null;
}

export function getPreviousOnboardingStep(
  currentStep: OnboardingStepRoute,
): OnboardingStepRoute | null {
  const index = ONBOARDING_ROUTE_ORDER.indexOf(currentStep);
  if (index <= 0) return null;
  return ONBOARDING_ROUTE_ORDER[index - 1];
}

export function navigateToPreviousOnboardingStep(
  currentStep: OnboardingStepRoute,
): void {
  if (currentStep === 'set-profile') {
    return;
  }
  if (router.canGoBack()) {
    router.back();
    return;
  }
  const previous = getPreviousOnboardingStep(currentStep) ?? 'set-profile';
  router.replace(`/(onboarding)/${previous}` as any);
}

/**
 * Resolve a backend onboarding step identifier to a valid Expo Router path.
 */
export function resolveOnboardingRoute(step?: string | null): string {
  if (!step) {
    return '/(onboarding)/set-profile';
  }

  const trimmed = step.trim();
  if (trimmed === 'completed' || trimmed === 'COMPLETED') {
    return '/(tab)/matches';
  }

  // Launch v1.0 as free-only: redirect legacy 'subscription' step directly to 'ready'
  if (trimmed === 'subscription') {
    return '/(onboarding)/ready';
  }

  if (VALID_ONBOARDING_ROUTES.has(trimmed)) {
    return `/(onboarding)/${trimmed}`;
  }

  const mapped = LEGACY_STEP_TO_ROUTE[trimmed.toUpperCase()];
  if (mapped && VALID_ONBOARDING_ROUTES.has(mapped)) {
    return `/(onboarding)/${mapped}`;
  }

  return '/(onboarding)/set-profile';
}
