import { Image } from 'expo-image';
import {
  getStoredUserProfile,
  setProfileHydrated,
  updateStoredPartnerPreferences,
  updateStoredUserProfile,
  type PartnerPreferences,
  type UserProfile,
} from '@/constants/userProfile';
import { formatApiImageUrl } from '@/services/api';
import {
  getCurrentProfile,
  getMyPhotos,
  getMyProfile,
  getSelectedLocation,
  type ProfilePhotoItem,
  type SelectedLocation,
} from '@/services/profileApi';

let inFlightSyncPromise: Promise<{
  user: UserProfile;
  galleryPhotos: ProfilePhotoItem[];
} | null> | null = null;
let cachedGalleryPhotos: ProfilePhotoItem[] = [];

export function getCachedGalleryPhotos(): ProfilePhotoItem[] {
  return cachedGalleryPhotos;
}

export function setCachedGalleryPhotos(photos: ProfilePhotoItem[]): void {
  cachedGalleryPhotos = photos;
}

export function normalizeCompleteProfile(
  data: any,
  current: UserProfile,
  selectedLocation: SelectedLocation | null,
): {
  user: UserProfile;
  partner: Partial<PartnerPreferences>;
  gallery: ProfilePhotoItem[];
} {
  if (!data) {
    return { user: current, partner: {}, gallery: [] };
  }

  const p = data.profile || {};
  const edu = data.education || {};
  const rawPhotos: ProfilePhotoItem[] = Array.isArray(data.photos)
    ? data.photos
    : [];
  const sortedPhotos = [...rawPhotos].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
  });
  const primaryPhoto = sortedPhotos.find((ph) => ph.isPrimary) || sortedPhotos[0];
  const gallery = sortedPhotos.filter((ph) => !ph.isPrimary).slice(0, 3);
  const prefs = data.datingPreferences || {};

  const langs =
    Array.isArray(data.languages) && data.languages.length > 0
      ? data.languages
          .map((l: any) => (typeof l === 'string' ? l : l.name))
          .filter(Boolean)
          .join(', ')
      : current.languages;

  const ints =
    Array.isArray(data.interests) && data.interests.length > 0
      ? data.interests
          .map((i: any) => (typeof i === 'string' ? i : i.name))
          .filter(Boolean)
      : current.interests;

  const locSource = data.location || selectedLocation;
  const locationParts = [
    locSource?.city,
    locSource?.state,
    locSource?.country,
  ].filter(Boolean);
  const locationStr =
    locationParts.length > 0 ? locationParts.join(', ') : current.location;

  const educationStr =
    edu.educationLevel || edu.qualification
      ? [edu.educationLevel, edu.qualification].filter(Boolean).join(' - ')
      : current.education;

  const user: UserProfile = {
    ...current,
    name: p.name || current.name || 'User',
    dateOfBirth: p.dateOfBirth || current.dateOfBirth,
    gender: p.gender || current.gender,
    religion: p.religion || current.religion,
    about:
      p.bio !== undefined && p.bio !== null && p.bio !== ''
        ? p.bio
        : current.about,
    relationshipStatus: p.relationshipStatus || current.relationshipStatus,
    foodPreference:
      p.foodPreference || current.foodPreference || 'Foodie / Veg',
    drinking: p.drinking || current.drinking || 'Socially',
    smoking: p.smoking || current.smoking || 'No',
    vibes:
      Array.isArray(p.vibes) && p.vibes.length > 0 ? p.vibes : current.vibes,
    location: locationStr || current.location,
    profession: edu.profession || edu.occupation || current.profession,
    company: edu.companyName || current.company,
    education: educationStr || current.education,
    languages: langs || current.languages,
    interests: ints && ints.length > 0 ? ints : current.interests,
    avatarUri: primaryPhoto?.url || current.avatarUri,
  };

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

  return { user, partner, gallery };
}

/**
 * Fetches and caches the authenticated user's profile, preferences, and photos
 * once (deduplicating concurrent calls across tabs) and prefetches the avatar image.
 */
export function syncProfileFromServer(): Promise<{
  user: UserProfile;
  galleryPhotos: ProfilePhotoItem[];
} | null> {
  if (inFlightSyncPromise) {
    return inFlightSyncPromise;
  }

  inFlightSyncPromise = (async () => {
    try {
      const fullData = await getMyProfile().catch(() => null);
      if (fullData?.profile) {
        const selectedLocation = fullData.location
          ? null
          : await getSelectedLocation().catch(() => null);
        const { user, partner, gallery } = normalizeCompleteProfile(
          fullData,
          getStoredUserProfile(),
          selectedLocation,
        );
        cachedGalleryPhotos = gallery;
        setProfileHydrated(true);
        const savedUser = updateStoredUserProfile(user);
        if (Object.keys(partner).length > 0) {
          updateStoredPartnerPreferences(partner);
        }
        if (savedUser.avatarUri) {
          void Image.prefetch(formatApiImageUrl(savedUser.avatarUri));
        }
        return { user: savedUser, galleryPhotos: gallery };
      }

      const [backendProfile, photosList, selectedLocation] = await Promise.all([
        getCurrentProfile().catch(() => null),
        getMyPhotos().catch(() => [] as ProfilePhotoItem[]),
        getSelectedLocation().catch(() => null),
      ]);

      const current = getStoredUserProfile();
      const sortedPhotos = [...photosList].sort((a, b) => {
        if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
        return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
      });
      const primaryPhoto =
        sortedPhotos.find((ph) => ph.isPrimary) || sortedPhotos[0];
      const gallery = sortedPhotos.filter((ph) => !ph.isPrimary).slice(0, 3);
      if (photosList.length > 0) {
        cachedGalleryPhotos = gallery;
      }

      const locParts = [
        selectedLocation?.city,
        selectedLocation?.state,
        selectedLocation?.country,
      ].filter(Boolean);

      if (backendProfile || primaryPhoto?.url) {
        setProfileHydrated(true);
        const savedUser = updateStoredUserProfile({
          name: backendProfile?.name || current.name,
          dateOfBirth: backendProfile?.dateOfBirth || current.dateOfBirth,
          location:
            locParts.length > 0 ? locParts.join(', ') : current.location,
          about: backendProfile?.bio || current.about,
          religion: backendProfile?.religion || current.religion,
          relationshipStatus:
            backendProfile?.relationshipStatus || current.relationshipStatus,
          gender: backendProfile?.gender || current.gender,
          ...(primaryPhoto?.url ? { avatarUri: primaryPhoto.url } : {}),
        });
        if (savedUser.avatarUri) {
          void Image.prefetch(formatApiImageUrl(savedUser.avatarUri));
        }
        return { user: savedUser, galleryPhotos: gallery };
      }

      return null;
    } finally {
      inFlightSyncPromise = null;
    }
  })();

  return inFlightSyncPromise;
}
