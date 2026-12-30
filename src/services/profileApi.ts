import { apiRequest } from "./api";
import {
  type UserProfile,
  type PartnerPreferences,
  getStoredUserProfile,
  updateStoredUserProfile,
  updateStoredPartnerPreferences,
} from "@/constants/userProfile";

export interface BackendProfile {
  id: string;
  userId: string;
  name: string;
  dateOfBirth: string | null;
  gender: string;
  religion?: string | null;
  heightCm?: number | null;
  bio?: string | null;
  relationshipStatus?: string | null;
  foodPreference?: string | null;
  drinking?: string | null;
  smoking?: string | null;
  vibes?: string[] | null;
  nature?: string[] | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SelectedLocation {
  locationId: string;
  googlePlaceId: string;
  name: string;
  city: string | null;
  state: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface EducationData {
  educationLevel?: string;
  qualification?: string;
  profession?: string;
  occupation?: string;
  companyName?: string;
  incomeRange?: string;
}

export interface DatingPreferencesData {
  minAge?: number;
  maxAge?: number;
  maxDistanceKm?: number;
  preferredGenders?: string[];
  preferredInterestIds?: number[];
  relationshipIntentions?: string[];
  religionPreferences?: string[];
  communityPreferences?: string[];
  verifiedOnly?: boolean;
}

export interface CatalogItem {
  id: number;
  name: string;
  category?: string;
}

export interface PopularLocationRecord {
  locationId: string;
  name: string;
}

export interface LocationSuggestion {
  placeId: string;
  text: string;
  mainText: string;
  secondaryText: string;
}

export interface CurrentLocation {
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  sharingEnabled: boolean;
  isFresh: boolean;
  updatedAt: string | null;
}

export interface NearbyUser {
  userId: string;
  name: string;
  age: number | null;
  gender: string;
  city: string | null;
  image: string | null;
  distanceKm: number | null;
  distanceLabel: string;
  locationStatus: "live" | "sharing_disabled" | "stale";
  isOnline: boolean;
}

export async function updateCurrentLocation(
  latitude: number,
  longitude: number,
  accuracy?: number,
): Promise<CurrentLocation> {
  return apiRequest<CurrentLocation>("/api/v1/location/current", {
    method: "PATCH",
    body: JSON.stringify({
      latitude,
      longitude,
      ...(typeof accuracy === "number" ? { accuracy } : {}),
    }),
  });
}

export async function getCurrentLocation(): Promise<CurrentLocation | null> {
  try {
    return await apiRequest<CurrentLocation>("/api/v1/location/current");
  } catch {
    return null;
  }
}

export async function setLocationSharing(enabled: boolean): Promise<{ sharingEnabled: boolean }> {
  return apiRequest<{ sharingEnabled: boolean }>("/api/v1/location/sharing", {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
  });
}

export async function getNearbyUsers(
  radiusKm: number = 25,
  page: number = 1,
  limit: number = 20,
  minDistanceKm?: number,
  maxDistanceKm?: number,
): Promise<NearbyUser[]> {
  const allowedRadius = [1, 5, 10, 25, 50].includes(radiusKm)
    ? radiusKm
    : 25;
  const params = new URLSearchParams({
    radiusKm: String(allowedRadius),
    page: String(page),
    limit: String(limit),
  });
  if (minDistanceKm !== undefined) {
    params.set("minDistanceKm", String(minDistanceKm));
  }
  if (maxDistanceKm !== undefined) {
    params.set("maxDistanceKm", String(maxDistanceKm));
  }
  return apiRequest<NearbyUser[]>(
    `/api/v1/nearby-users?${params.toString()}`,
  );
}

export async function getPopularLocations(): Promise<PopularLocationRecord[]> {
  try {
    return await apiRequest<PopularLocationRecord[]>(
      "/api/v1/locations/popular",
    );
  } catch {
    return [];
  }
}

export async function autocompleteLocation(
  input: string,
): Promise<LocationSuggestion[]> {
  try {
    return await apiRequest<LocationSuggestion[]>(
      "/api/v1/locations/autocomplete",
      {
        method: "POST",
        body: JSON.stringify({ input }),
      },
    );
  } catch {
    return [];
  }
}

export async function savePopularLocation(locationId: string) {
  return apiRequest("/api/v1/users/me/location/selection", {
    method: "POST",
    body: JSON.stringify({ locationId }),
  });
}

export async function saveGoogleLocation(placeId: string) {
  return apiRequest("/api/v1/users/me/location", {
    method: "POST",
    body: JSON.stringify({ placeId }),
  });
}

export async function getSelectedLocation(): Promise<SelectedLocation | null> {
  try {
    return await apiRequest<SelectedLocation>("/api/v1/users/me/location", {
      method: "GET",
    });
  } catch {
    return null;
  }
}

// 1. Core Profile
export async function getCurrentProfile(): Promise<BackendProfile | null> {
  const payload = await apiRequest<{ profile: BackendProfile | null }>(
    "/api/v1/profile/me",
    {
      method: "GET",
    },
  );
  return payload.profile ?? null;
}

export async function getMyProfile(): Promise<any> {
  return apiRequest("/api/v1/profile/my-profile", {
    method: "GET",
    cache: "no-store",
  });
}

export async function updateCurrentProfile(
  payload: Partial<BackendProfile>,
): Promise<BackendProfile | null> {
  const response = await apiRequest<{ profile: BackendProfile | null }>(
    "/api/v1/profile/update-profile",
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return response.profile ?? null;
}

// 2. Catalogs (Languages & Interests)
export async function getLanguagesCatalog(): Promise<CatalogItem[]> {
  try {
    const data = await apiRequest<{ languages: CatalogItem[] }>(
      "/api/v1/profile/languages",
    );
    return data.languages ?? [];
  } catch {
    return [];
  }
}

export async function getInterestsCatalog(): Promise<CatalogItem[]> {
  try {
    const data = await apiRequest<{ interests: CatalogItem[] }>(
      "/api/v1/profile/interests",
    );
    return data.interests ?? [];
  } catch {
    return [];
  }
}

export async function updateLanguages(
  languageIds: number[],
): Promise<number[]> {
  const res = await apiRequest<{ languageIds?: number[] } | number[]>(
    "/api/v1/profile/languages",
    {
      method: "PATCH",
      body: JSON.stringify({ languageIds }),
    },
  );
  return Array.isArray(res) ? res : (res?.languageIds ?? []);
}

export async function updateInterests(
  interestIds: number[],
): Promise<number[]> {
  const res = await apiRequest<{ interestIds?: number[] } | number[]>(
    "/api/v1/profile/interests",
    {
      method: "PUT",
      body: JSON.stringify({ interestIds }),
    },
  );
  return Array.isArray(res) ? res : (res?.interestIds ?? []);
}

// 3. Education & Work
export async function updateEducation(payload: EducationData) {
  return apiRequest("/api/v1/profile/education", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// 4. KYC Verification
export async function verifyKycDocumentApi(formData: FormData) {
  return apiRequest<{ valid: boolean; message: string }>(
    "/api/v1/profile/kyc/verify-document",
    {
      method: "POST",
      body: formData,
    },
  );
}

export async function verifySelfieApi(formData: FormData) {
  return apiRequest<{ valid: boolean; message: string }>(
    "/api/v1/profile/kyc/verify-selfie",
    {
      method: "POST",
      body: formData,
    },
  );
}

export async function submitKyc(formData: FormData) {
  return apiRequest<{ status: string }>("/api/v1/profile/kyc", {
    method: "POST",
    body: formData,
  });
}

export async function getKycStatus(): Promise<{ status: string } | null> {
  try {
    return await apiRequest<{ status: string }>("/api/v1/profile/kyc");
  } catch {
    return null;
  }
}

// 5. Photos
export interface ProfilePhotoItem {
  id: string;
  url: string;
  displayOrder: number;
  isPrimary: boolean;
  verificationStatus?: string;
  moderationStatus?: string;
  createdAt?: string;
}

export async function validatePhotoApi(formData: FormData) {
  return apiRequest<{ valid: boolean; message: string; metadata?: any }>(
    "/api/v1/profile/photos/validate-photo",
    {
      method: "POST",
      body: formData,
    },
  );
}

export async function getMyPhotos(): Promise<ProfilePhotoItem[]> {
  const res = await apiRequest<{ photos?: ProfilePhotoItem[] } | ProfilePhotoItem[]>(
    "/api/v1/profile/photos",
  );
  return Array.isArray(res) ? res : (res?.photos ?? []);
}

export async function uploadPhotos(formData: FormData) {
  const res = await apiRequest<{ photos?: ProfilePhotoItem[] } | ProfilePhotoItem[]>(
    "/api/v1/profile/photos",
    {
      method: "POST",
      body: formData,
    },
  );
  return Array.isArray(res) ? res : (res?.photos ?? []);
}

export async function replaceProfilePhoto(
  photoId: string,
  formData: FormData,
): Promise<ProfilePhotoItem | null> {
  const res = await apiRequest<{ photo?: ProfilePhotoItem } | ProfilePhotoItem>(
    `/api/v1/profile/photos/${encodeURIComponent(photoId)}`,
    {
      method: "PATCH",
      body: formData,
    },
  );
  if (res && "photo" in res && res.photo) {
    return res.photo;
  }
  return (res as ProfilePhotoItem) ?? null;
}

export async function deleteProfilePhoto(photoId: string): Promise<void> {
  await apiRequest(`/api/v1/profile/photos/${encodeURIComponent(photoId)}`, {
    method: "DELETE",
  });
}

// 6. Dating Preferences
export async function updateDatingPreferences(payload: DatingPreferencesData) {
  return apiRequest("/api/v1/profile/dating-preferences", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// 7. Onboarding Status & Completion
export async function getOnboardingStatus(): Promise<{
  onboardingStep: string;
  completed: boolean;
}> {
  return apiRequest("/api/v1/profile/onboarding/status");
}

export async function completeOnboarding(): Promise<{
  completed: boolean;
  missingSteps: string[];
}> {
  return apiRequest("/api/v1/profile/onboarding/complete", {
    method: "POST",
  });
}

export async function syncAndStoreUserProfile(): Promise<UserProfile | null> {
  try {
    const fullData = await getMyProfile();
    if (fullData) {
      const current = getStoredUserProfile();
      const p = fullData.profile || {};
      const edu = fullData.education || {};
      const photos = Array.isArray(fullData.photos) ? fullData.photos : [];
      const primaryPhoto =
        [...photos]
          .filter((ph: any) => ph.isPrimary)
          .sort(
            (a: any, b: any) =>
              new Date(b.createdAt || 0).getTime() -
              new Date(a.createdAt || 0).getTime(),
          )[0] ||
        [...photos].sort(
          (a: any, b: any) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        )[0] ||
        photos[0];
      const prefs = fullData.datingPreferences || {};

      const langs =
        Array.isArray(fullData.languages) && fullData.languages.length > 0
          ? fullData.languages
              .map((l: any) => (typeof l === "string" ? l : l.name))
              .filter(Boolean)
              .join(", ")
          : current.languages;

      const ints =
        Array.isArray(fullData.interests) && fullData.interests.length > 0
          ? fullData.interests
              .map((i: any) => (typeof i === "string" ? i : i.name))
              .filter(Boolean)
          : current.interests;

      const educationStr =
        edu.educationLevel || edu.qualification
          ? [edu.educationLevel, edu.qualification].filter(Boolean).join(" - ")
          : current.education;

      const user: UserProfile = {
        ...current,
        name: p.name || current.name || "User",
        dateOfBirth: p.dateOfBirth || current.dateOfBirth,
        gender: p.gender || current.gender,
        religion: p.religion || current.religion,
        about:
          p.bio !== undefined && p.bio !== null && p.bio !== ""
            ? p.bio
            : current.about,
        relationshipStatus: p.relationshipStatus || current.relationshipStatus,
        foodPreference:
          p.foodPreference || current.foodPreference || "Foodie / Veg",
        drinking: p.drinking || current.drinking || "Socially",
        smoking: p.smoking || current.smoking || "No",
        vibes:
          Array.isArray(p.vibes)
            ? p.vibes
            : Array.isArray(current.vibes)
              ? current.vibes
              : [],
        nature:
          Array.isArray(p.nature)
            ? p.nature
            : Array.isArray(p.vibes)
              ? p.vibes
              : Array.isArray(current.nature)
                ? current.nature
                : [],
        lookingFor:
          Array.isArray(p.lookingFor)
            ? p.lookingFor
            : Array.isArray(prefs.relationshipIntentions)
              ? prefs.relationshipIntentions
              : Array.isArray(current.lookingFor)
                ? current.lookingFor
                : [],
        profession: edu.profession || edu.occupation || current.profession,
        company: edu.companyName || current.company,
        education: educationStr || current.education,
        languages: langs || current.languages,
        interests: ints && ints.length > 0 ? ints : current.interests,
        avatarUri: primaryPhoto?.url || current.avatarUri,
      };

      const saved = updateStoredUserProfile(user);

      const partner: Partial<PartnerPreferences> = {};
      if (prefs.maxAge) partner.maxAge = prefs.maxAge;
      if (prefs.minAge) partner.minAge = prefs.minAge;
      if (prefs.maxDistanceKm) partner.maxDistanceKm = prefs.maxDistanceKm;
      if (
        Array.isArray(prefs.religionPreferences) &&
        prefs.religionPreferences.length > 0
      ) {
        partner.religionPreferences = prefs.religionPreferences;
      }
      if (
        Array.isArray(prefs.relationshipIntentions) &&
        prefs.relationshipIntentions.length > 0
      ) {
        partner.relationshipIntentions = prefs.relationshipIntentions;
      }
      if (Array.isArray(prefs.preferredInterests)) {
        partner.preferredInterests = prefs.preferredInterests;
      }
      if (Object.keys(partner).length > 0) {
        updateStoredPartnerPreferences(partner);
      }

      return saved;
    }
  } catch (err) {
    console.warn("syncAndStoreUserProfile error:", err);
  }
  return null;
}
