import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/use-theme";
import { CustomTabBar } from "@/components/CustomTabBar";
import {
  PhotoActionSheetModal,
  type SelectedPhotoMeta,
} from "@/components/PhotoActionSheetModal";
import {
  SmoothDualRangeSlider,
  SmoothSingleSlider,
} from "@/components/PreferenceSliders";
import {
  ANYWHERE_DISTANCE_LABEL,
  DISTANCE_SLIDER_MAX,
  DISTANCE_SLIDER_MIN,
  PARTNER_AGE_MAX,
  PARTNER_AGE_MIN,
  UNLIMITED_DISTANCE_KM,
  clampPartnerAgeRange,
  formatDistanceSliderLabel,
  fromDistanceSliderValue,
  toDistanceSliderValue,
} from "@/constants/matchFilters";
import {
  UserProfile,
  PartnerPreferences,
  calculateAge,
  getStoredUserProfile,
  hasProfileHydrated,
  updateStoredUserProfile,
  subscribeUserProfile,
  getStoredPartnerPreferences,
  updateStoredPartnerPreferences,
  subscribePartnerPreferences,
} from "@/constants/userProfile";
import {
  updateCurrentProfile,
  updateEducation,
  updateDatingPreferences,
  getMyPhotos,
  uploadPhotos,
  replaceProfilePhoto,
  deleteProfilePhoto,
  getInterestsCatalog,
  updateInterests,
  type CatalogItem,
  type ProfilePhotoItem,
} from "@/services/profileApi";
import { formatApiImageUrl } from "@/services/api";
import { preparePhotoForUpload } from "@/utils/imageCompression";
import {
  getCachedGalleryPhotos,
  setCachedGalleryPhotos,
  syncProfileFromServer,
} from "@/services/profileSync";
import {
  getInterestLabel as getLocalizedInterest,
  getNatureLabel,
  getLookingForLabel,
  getFoodPreferenceLabel,
  getDrinkingLabel,
  getSmokingLabel,
  getReligionLabel,
  getLanguagesLabel,
  getEducationLabel,
  getProfessionLabel,
  getRelationshipLabel,
  getLocalizedErrorMessage,
} from "@/utils/localizationHelpers";

interface MeScreenProps {
  showTabBar?: boolean;
  showHeaderBar?: boolean;
}

const ALL_INTEREST_OPTIONS = [
  "Music",
  "Movies",
  "Travel",
  "Concerts",
  "Nature",
  "Gaming",
  "Photography",
  "Fitness",
  "Cooking",
  "Art & Design",
];

const ALL_NATURE_OPTIONS = [
  "Caring",
  "Fun & Funny",
  "Peaceful",
  "Deep Talks",
  "Romantic",
  "Adventurous",
  "Classy",
  "Chill",
  "Positive",
  "Creative",
];

const ALL_LOOKING_FOR_OPTIONS = [
  'Something casual',
  'A serious relationship',
  'Long – term relationship',
  'Marriage',
  'Still figuring it out',
];

const VIBE_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  Caring: "heart-outline",
  "Fun & Funny": "happy-outline",
  Peaceful: "leaf-outline",
  "Deep Talks": "chatbubbles-outline",
  Romantic: "rose-outline",
  Adventurous: "compass-outline",
  Classy: "sparkles-outline",
  Chill: "cafe-outline",
  Positive: "sunny-outline",
  Creative: "color-palette-outline",
};

function getVibeIcon(vibe: string): keyof typeof Ionicons.glyphMap {
  return VIBE_ICON_MAP[vibe] || "sparkles-outline";
}

function parseHeightToCm(height: string): number | null {
  if (!height) return null;
  const match = height.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? Math.round(value * 30.48) : null;
}

export default function MeScreen({
  showTabBar = true,
  showHeaderBar = true,
}: MeScreenProps = {}) {
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();

  const getInterestLabel = (item: string) => {
    return getLocalizedInterest(item, t);
  };
  const [profile, setProfile] = useState<UserProfile>(() =>
    getStoredUserProfile(),
  );
  const [partnerPrefs, setPartnerPrefs] = useState<PartnerPreferences>(() =>
    getStoredPartnerPreferences(),
  );
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<UserProfile>(() =>
    getStoredUserProfile(),
  );
  const [editPartnerForm, setEditPartnerForm] = useState<PartnerPreferences>(
    () => getStoredPartnerPreferences(),
  );
  const editScrollViewRef = useRef<ScrollView>(null);
  const setEditScrollEnabled = useCallback((enabled: boolean) => {
    editScrollViewRef.current?.setNativeProps({ scrollEnabled: enabled });
  }, []);
  const handleSliderDragStart = useCallback(() => {
    setEditScrollEnabled(false);
  }, [setEditScrollEnabled]);
  const handleSliderDragEnd = useCallback(() => {
    setEditScrollEnabled(true);
  }, [setEditScrollEnabled]);

  const editPartnerAgeRef = useRef(
    clampPartnerAgeRange(
      editPartnerForm.minAge ?? partnerPrefs.minAge,
      editPartnerForm.maxAge ?? partnerPrefs.maxAge,
    ),
  );
  editPartnerAgeRef.current = clampPartnerAgeRange(
    editPartnerForm.minAge ?? partnerPrefs.minAge,
    editPartnerForm.maxAge ?? partnerPrefs.maxAge,
  );
  const editPartnerDistanceKmRef = useRef(
    fromDistanceSliderValue(
      toDistanceSliderValue(
        editPartnerForm.maxDistanceKm ?? partnerPrefs.maxDistanceKm,
        50,
      ),
    ),
  );
  editPartnerDistanceKmRef.current = fromDistanceSliderValue(
    toDistanceSliderValue(
      editPartnerForm.maxDistanceKm ?? partnerPrefs.maxDistanceKm,
      50,
    ),
  );

  const handleAgeLiveChange = useCallback((nextMin: number, nextMax: number) => {
    editPartnerAgeRef.current = { minAge: nextMin, maxAge: nextMax };
  }, []);

  const handleAgeCommit = useCallback((nextMin: number, nextMax: number) => {
    editPartnerAgeRef.current = { minAge: nextMin, maxAge: nextMax };
    setEditPartnerForm((prev) => ({
      ...prev,
      minAge: nextMin,
      maxAge: nextMax,
    }));
  }, []);

  const handleDistanceLiveChange = useCallback((sliderVal: number) => {
    editPartnerDistanceKmRef.current = fromDistanceSliderValue(sliderVal);
  }, []);

  const handleDistanceCommit = useCallback((sliderVal: number) => {
    const nextKm = fromDistanceSliderValue(sliderVal);
    editPartnerDistanceKmRef.current = nextKm;
    setEditPartnerForm((prev) => ({
      ...prev,
      maxDistanceKm: nextKm,
      maxDistanceLabel:
        nextKm >= UNLIMITED_DISTANCE_KM ? ANYWHERE_DISTANCE_LABEL : `${nextKm} km`,
    }));
  }, []);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState(
    "profile.updatedSuccess",
  );
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoSheetMode, setPhotoSheetMode] = useState<
    "primary" | "add_gallery" | "replace_gallery"
  >("primary");
  const [galleryPhotos, setGalleryPhotos] = useState<ProfilePhotoItem[]>(() =>
    getCachedGalleryPhotos(),
  );
  const [selectedGalleryPhoto, setSelectedGalleryPhoto] =
    useState<ProfilePhotoItem | null>(null);
  const [showGalleryMenuModal, setShowGalleryMenuModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [photoAlert, setPhotoAlert] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [galleryBusyId, setGalleryBusyId] = useState<string | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [hasSyncedProfile, setHasSyncedProfile] = useState(() =>
    hasProfileHydrated(),
  );
  const [imageError, setImageError] = useState(false);
  const [interestsCatalog, setInterestsCatalog] = useState<CatalogItem[]>([]);

  useEffect(() => {
    setImageError(false);
  }, [profile.avatarUri]);

  const availableInterests =
    interestsCatalog.length > 0
      ? interestsCatalog.map((c) => c.name)
      : ALL_INTEREST_OPTIONS;

  useEffect(() => {
    if (!isEditing) {
      setEditPartnerForm({ ...partnerPrefs });
    }
  }, [partnerPrefs, isEditing]);

  useEffect(() => {
    getInterestsCatalog().then((items) => {
      if (items && items.length > 0) {
        setInterestsCatalog(items);
      }
    });
  }, []);

  const triggerToast = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 2500);
  };

  const syncPhotosFromServer = (photosList: ProfilePhotoItem[]) => {
    const sorted = [...photosList].sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
    });
    const primary = sorted.find((p) => p.isPrimary);
    const gallery = sorted.filter((p) => !p.isPrimary).slice(0, 3);
    setGalleryPhotos(gallery);
    setCachedGalleryPhotos(gallery);

    if (primary?.url) {
      setImageError(false);
      void Image.prefetch(formatApiImageUrl(primary.url));
      const updated = updateStoredUserProfile({ avatarUri: primary.url });
      setProfile(updated);
      setEditForm(updated);
    }
  };

  const buildPhotoFormData = async (
    uri: string,
    filename: string,
    meta?: SelectedPhotoMeta,
  ) => {
    const prepared = await preparePhotoForUpload(uri, {
      fileSize: meta?.fileSize,
      mimeType: meta?.mimeType,
      fileName: meta?.fileName,
      maxWidth: 1080,
      compress: 0.78,
    });
    const formData = new FormData();
    if (Platform.OS === "web") {
      const res = await fetch(prepared.uri);
      const blob = await res.blob();
      formData.append("photo", blob, filename);
    } else {
      formData.append("photo", {
        uri: prepared.uri,
        name: meta?.fileName || filename,
        type: prepared.mimeType,
      } as any);
    }
    return formData;
  };

  useEffect(() => {
    const unsubProfile = subscribeUserProfile((updated) => {
      setProfile(updated);
      setEditForm(updated);
      if (hasProfileHydrated()) {
        setHasSyncedProfile(true);
      }
    });

    const unsubPartner = subscribePartnerPreferences((updated) => {
      setPartnerPrefs(updated);
      setEditPartnerForm(updated);
    });

    const loadProfile = async () => {
      setIsLoadingProfile(true);
      try {
        const synced = await syncProfileFromServer();
        if (synced) {
          setProfile(synced.user);
          setEditForm(synced.user);
          setGalleryPhotos(synced.galleryPhotos);
          setHasSyncedProfile(true);
          setImageError(false);
        }
      } catch {
        const fallbackUser = getStoredUserProfile();
        const fallbackPartner = getStoredPartnerPreferences();
        setProfile(fallbackUser);
        setEditForm(fallbackUser);
        setPartnerPrefs(fallbackPartner);
        setEditPartnerForm(fallbackPartner);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    void loadProfile();
    return () => {
      unsubProfile();
      unsubPartner();
    };
  }, []);

  const openPrimaryPhotoPicker = () => {
    setPhotoSheetMode("primary");
    setSelectedGalleryPhoto(null);
    setShowPhotoModal(true);
  };

  const openAddGalleryPhotoPicker = () => {
    if (galleryPhotos.length >= 3) {
      Alert.alert(
        t("profile.gallery.limitReachedTitle"),
        t("profile.gallery.limitReachedMessage"),
      );
      return;
    }
    setPhotoSheetMode("add_gallery");
    setSelectedGalleryPhoto(null);
    setShowPhotoModal(true);
  };

  const handleConfirmDeleteGalleryPhoto = async () => {
    if (!selectedGalleryPhoto) return;
    const targetId = selectedGalleryPhoto.id;
    setShowDeleteConfirmModal(false);
    setGalleryBusyId(targetId);

    try {
      await deleteProfilePhoto(targetId);
      const updatedPhotos = await getMyPhotos().catch(() =>
        galleryPhotos.filter((p) => p.id !== targetId),
      );
      syncPhotosFromServer(updatedPhotos);
      triggerToast("profile.gallery.deletedSuccess");
    } catch (e: any) {
      Alert.alert(
        t("profile.gallery.deleteFailedTitle"),
        e?.message || t("profile.gallery.deleteFailedMessage"),
      );
    } finally {
      setGalleryBusyId(null);
      setSelectedGalleryPhoto(null);
    }
  };

  const resolvePhotoErrorMessage = (err: any, fallbackKey: string): string => {
    if (err?.code) {
      return getLocalizedErrorMessage(err, t);
    }
    if (err?.rawMessage) {
      const fromRaw = getLocalizedErrorMessage({ message: err.rawMessage }, t);
      if (fromRaw && fromRaw !== t("errors.generalError")) {
        return fromRaw;
      }
    }
    if (err?.message && err.message !== t("errors.generalError")) {
      return err.message;
    }
    return t(fallbackKey);
  };

  const handlePhotoSelected = async (uri: string, meta?: SelectedPhotoMeta) => {
    if (photoSheetMode === "add_gallery") {
      setGalleryBusyId("adding");
      try {
        const formData = await buildPhotoFormData(uri, `gallery_${Date.now()}.jpg`, meta);
        formData.append("isPrimary", "false");
        const uploaded = await uploadPhotos(formData);
        const latestPhotos =
          Array.isArray(uploaded) && uploaded.length > 0
            ? uploaded
            : await getMyPhotos().catch(() => uploaded);
        syncPhotosFromServer(latestPhotos);
        triggerToast("profile.gallery.addedSuccess");
      } catch (e: any) {
        setPhotoAlert({
          title: t("profile.gallery.uploadFailedTitle"),
          message: resolvePhotoErrorMessage(
            e,
            "profile.gallery.uploadFailedMessage",
          ),
        });
      } finally {
        setGalleryBusyId(null);
      }
      return;
    }

    if (photoSheetMode === "replace_gallery" && selectedGalleryPhoto) {
      const targetId = selectedGalleryPhoto.id;
      setGalleryBusyId(targetId);
      try {
        const formData = await buildPhotoFormData(uri, `gallery_${Date.now()}.jpg`, meta);
        await replaceProfilePhoto(targetId, formData);
        const latestPhotos = await getMyPhotos().catch(() => []);
        if (latestPhotos.length > 0) {
          syncPhotosFromServer(latestPhotos);
        }
        triggerToast("profile.gallery.updatedSuccess");
      } catch (e: any) {
        setPhotoAlert({
          title: t("profile.gallery.updateFailedTitle"),
          message: resolvePhotoErrorMessage(
            e,
            "profile.gallery.updateFailedMessage",
          ),
        });
      } finally {
        setGalleryBusyId(null);
        setSelectedGalleryPhoto(null);
      }
      return;
    }

    // Main Profile Photo update (replaces and deletes previous main profile photo)
    const previousAvatar = profile.avatarUri;
    setImageError(false);
    const updated = updateStoredUserProfile({ avatarUri: uri });
    setProfile(updated);
    setEditForm((prev) => ({ ...prev, avatarUri: uri }));

    try {
      const formData = await buildPhotoFormData(uri, "avatar.jpg", meta);
      formData.append("isPrimary", "true");
      const uploaded = await uploadPhotos(formData);
      const latestPhotos =
        Array.isArray(uploaded) && uploaded.length > 0
          ? uploaded
          : await getMyPhotos().catch(() => uploaded);
      syncPhotosFromServer(latestPhotos);
      triggerToast("Main profile photo updated!");
    } catch (e: any) {
      console.warn("Backend sync warning on photo upload:", e);
      updateStoredUserProfile({ avatarUri: previousAvatar });
      setProfile((prev) => ({ ...prev, avatarUri: previousAvatar }));
      setEditForm((prev) => ({ ...prev, avatarUri: previousAvatar }));
      setPhotoAlert({
        title: t("errors.photoVerificationFailedTitle"),
        message: resolvePhotoErrorMessage(
          e,
          "errors.mainProfileMismatchFallback",
        ),
      });
    }
  };

  // Open Edit View
  const handleOpenEdit = () => {
    console.log(
      "Profile lookingFor:",
      JSON.stringify(profile.lookingFor)
    );

    console.log(
      "Available options:",
      JSON.stringify(ALL_LOOKING_FOR_OPTIONS)
    );

    const ageRange = clampPartnerAgeRange(
      partnerPrefs.minAge,
      partnerPrefs.maxAge,
    );
    setEditForm({ ...profile });
    setEditPartnerForm({
      ...partnerPrefs,
      minAge: ageRange.minAge,
      maxAge: ageRange.maxAge,
      maxDistanceKm: fromDistanceSliderValue(
        toDistanceSliderValue(partnerPrefs.maxDistanceKm, 50),
      ),
    });
    setIsEditing(true);
  };

  // Save Edit Changes
  const handleSaveEdit = async () => {
    const updated = { ...editForm };
    const { minAge: safeMinAge, maxAge: safeMaxAge } = clampPartnerAgeRange(
      editPartnerAgeRef.current.minAge,
      editPartnerAgeRef.current.maxAge,
    );
    const safeDistanceKm = fromDistanceSliderValue(
      toDistanceSliderValue(
        editPartnerDistanceKmRef.current,
        partnerPrefs.maxDistanceKm ?? 50,
      ),
    );
    const updatedPartner = {
      ...editPartnerForm,
      minAge: safeMinAge,
      maxAge: safeMaxAge,
      maxDistanceKm: safeDistanceKm,
      maxDistanceLabel:
        safeDistanceKm >= UNLIMITED_DISTANCE_KM
          ? ANYWHERE_DISTANCE_LABEL
          : `${safeDistanceKm} km`,
    };

    try {
      const backendPayload = {
        name: updated.name,
        gender: updated.gender || "female",
        bio: updated.about,
        relationshipStatus: updated.relationshipStatus,
        religion: updated.religion,
        heightCm: parseHeightToCm(updated.height),
        city: updated.location?.split(",")[0]?.trim() || undefined,
        state: updated.location?.split(",")[1]?.trim() || undefined,
        country: updated.location?.split(",")[2]?.trim() || undefined,
        vibes: updated.nature || updated.vibes,
        nature: updated.nature,
      };

      await updateCurrentProfile(backendPayload as any).catch((e) => {
        console.warn("Backend sync warning on profile update:", e);
      });

      await updateEducation({
        profession: updated.profession,
        occupation: updated.profession,
        companyName: updated.company,
      }).catch((e) => {
        console.warn("Backend sync warning on education update:", e);
      });

      const preferredInterestIds = (updatedPartner.preferredInterests || [])
        .map(
          (name) =>
            interestsCatalog.find(
              (c) => c.name.toLowerCase() === name.toLowerCase(),
            )?.id,
        )
        .filter((id): id is number => typeof id === "number");

      await updateDatingPreferences({
        maxAge: updatedPartner.maxAge,
        minAge: updatedPartner.minAge,
        maxDistanceKm: updatedPartner.maxDistanceKm,
        religionPreferences: updatedPartner.religionPreferences,
        relationshipIntentions: updated.lookingFor,
        preferredInterestIds:
          preferredInterestIds.length > 0 ? preferredInterestIds : undefined,
      }).catch((e) => {
        console.warn("Backend sync warning on dating preferences update:", e);
      });

      const interestIds = updated.interests
        .map(
          (name) =>
            interestsCatalog.find(
              (c) => c.name.toLowerCase() === name.toLowerCase(),
            )?.id,
        )
        .filter((id): id is number => typeof id === "number");

      await updateInterests(interestIds).catch((e) => {
        console.warn("Backend sync warning on interests update:", e);
      });

      const savedUser = updateStoredUserProfile(updated);
      const savedPartner = updateStoredPartnerPreferences(updatedPartner);
      setProfile(savedUser);
      setEditForm(savedUser);
      setPartnerPrefs(savedPartner);
      setEditPartnerForm(savedPartner);
      setIsEditing(false);
      setToastMessage("profile.updatedSuccess");
      setShowToast(true);
      setTimeout(() => {
        setShowToast(false);
      }, 3000);
    } catch (error) {
      const fallbackUser = updateStoredUserProfile(updated);
      const fallbackPartner = updateStoredPartnerPreferences(updatedPartner);
      setProfile(fallbackUser);
      setEditForm(fallbackUser);
      setPartnerPrefs(fallbackPartner);
      setEditPartnerForm(fallbackPartner);
      setIsEditing(false);
      Alert.alert(
        t("errors.profileSyncWarningTitle"),
        t("errors.profileSyncWarningDesc"),
      );
    }
  };

  // Cancel Edit
  const handleCancelEdit = () => {
    setEditPartnerForm({ ...partnerPrefs });
    setIsEditing(false);
  };

  // Toggle Interest Chip in Edit Mode
  const toggleInterest = (interest: string) => {
    setEditForm((prev) => {
      const exists = prev.interests.includes(interest);
      if (exists) {
        return {
          ...prev,
          interests: prev.interests.filter((i) => i !== interest),
        };
      } else {
        return { ...prev, interests: [...prev.interests, interest] };
      }
    });
  };

  // Toggle Nature Trait in Edit Mode (max 5)
  const toggleNature = (trait: string) => {
    setEditForm((prev) => {
      const current = Array.isArray(prev.nature)
        ? prev.nature
        : Array.isArray(prev.vibes)
          ? prev.vibes
          : [];
      if (current.includes(trait)) {
        const next = current.filter((t) => t !== trait);
        return { ...prev, nature: next, vibes: next };
      } else {
        if (current.length < 5) {
          const next = [...current, trait];
          return { ...prev, nature: next, vibes: next };
        }
        return prev;
      }
    });
  };

  // Toggle What I'm Looking For Option in Edit Mode
  const toggleLookingFor = (option: string) => {
    setEditForm((prev) => {
      const current = Array.isArray(prev.lookingFor) ? prev.lookingFor : [];
      if (current.includes(option)) {
        return { ...prev, lookingFor: current.filter((o) => o !== option) };
      } else {
        return { ...prev, lookingFor: [...current, option] };
      }
    });
  };

  // Toggle Preferred Partner Interest in Edit Mode
  const togglePartnerInterest = (interest: string) => {
    setEditPartnerForm((prev) => {
      const current = Array.isArray(prev.preferredInterests)
        ? prev.preferredInterests
        : [];
      if (current.includes(interest)) {
        return {
          ...prev,
          preferredInterests: current.filter((i) => i !== interest),
        };
      } else {
        return {
          ...prev,
          preferredInterests: [...current, interest],
        };
      }
    });
  };

  const avatarSource =
    profile.avatarUri?.trim() && !imageError
      ? { uri: formatApiImageUrl(profile.avatarUri) }
      : null;

  const editAvatarSource = editForm.avatarUri?.trim()
    ? { uri: formatApiImageUrl(editForm.avatarUri) }
    : profile.avatarUri?.trim()
      ? { uri: formatApiImageUrl(profile.avatarUri) }
      : null;

  const photoActionSheetModal = (
    <PhotoActionSheetModal
      visible={showPhotoModal}
      onClose={() => setShowPhotoModal(false)}
      onPhotoSelected={handlePhotoSelected}
      title={
        photoSheetMode === "primary"
          ? t("modals.changeProfilePhoto")
          : photoSheetMode === "replace_gallery"
            ? t("profile.gallery.updatePhotoTitle")
            : t("profile.gallery.addPhotoTitle")
      }
      subtitle={
        photoSheetMode === "primary"
          ? t("modals.choosePhotoOption")
          : t("profile.gallery.chooseGalleryOption")
      }
      aspect={photoSheetMode === "primary" ? [1, 1] : [4, 5]}
    />
  );

  // RENDER INTERACTIVE EDIT PROFILE SCREEN
  if (isEditing) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "padding"}
          style={{ flex: 1 }}
        >
          <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Edit Screen Header with Back & Save */}
            <View style={[styles.editHeaderNav, { backgroundColor: theme.background, borderBottomColor: isDark ? '#1F2228' : '#F3F4F6' }]}>
              <TouchableOpacity
                style={styles.backBtnTouch}
                onPress={handleCancelEdit}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={22} color={theme.text} />
              </TouchableOpacity>
              <Text style={[styles.editHeaderTitle, { color: theme.text }]}>
                {t('profile.editTitle')}
              </Text>
              <TouchableOpacity
                style={[styles.saveBtnTouch, { backgroundColor: isDark ? '#112926' : '#E6FFFA' }]}
                onPress={handleSaveEdit}
                activeOpacity={0.8}
              >
                <Text style={[styles.saveBtnText, { color: isDark ? '#2DD4BF' : '#0F766E' }]}>{t('common.save')}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              ref={editScrollViewRef}
              contentContainerStyle={styles.editScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Change Avatar Row */}
              <View style={styles.editAvatarRow}>
                {editAvatarSource ? (
                  <Image
                    source={editAvatarSource}
                    style={styles.editAvatarImage}
                    contentFit="cover"
                    transition={120}
                  />
                ) : (
                  <View
                    style={[
                      styles.editAvatarImage,
                      styles.avatarPlaceholderBox,
                    ]}
                  >
                    <Ionicons name="person" size={36} color="#0F766E" />
                  </View>
                )}
                <TouchableOpacity
                  style={styles.changePhotoButton}
                  onPress={openPrimaryPhotoPicker}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera-outline" size={16} color="#0F766E" />
                  <Text style={styles.changePhotoText}>Change Photo</Text>
                </TouchableOpacity>
              </View>

              {/* Basic Info Inputs */}
              <Text style={[styles.editSectionTitle, { color: theme.text }]}>{t('editScreens.details.title')}</Text>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.name')}</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                  value={editForm.name}
                  onChangeText={(val) =>
                    setEditForm({ ...editForm, name: val })
                  }
                  placeholder={t('profile.enterName')}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.formRowTwoColumns}>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.age')}</Text>
                  <TextInput
                    style={[styles.formInput, styles.readOnlyInput, { backgroundColor: isDark ? '#1E2229' : '#F3F4F6', color: isDark ? '#94A3B8' : '#6B7280', borderColor: isDark ? '#2A2E38' : '#E5E7EB' }]}
                    value={String(
                      calculateAge(editForm.dateOfBirth || profile.dateOfBirth),
                    )}
                    editable={false}
                    selectTextOnFocus={false}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={[styles.formGroup, { flex: 2 }]}>
                  <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.location')}</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                    value={editForm.location}
                    onChangeText={(val) =>
                      setEditForm({ ...editForm, location: val })
                    }
                    placeholder={t('profile.cityCountry')}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              <View style={styles.formRowTwoColumns}>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.profession')}</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                    value={editForm.profession}
                    onChangeText={(val) =>
                      setEditForm({ ...editForm, profession: val })
                    }
                    placeholder={t('profile.yourOccupation')}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.company')}</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                    value={editForm.company || ""}
                    onChangeText={(val) =>
                      setEditForm({ ...editForm, company: val })
                    }
                    placeholder={t('profile.companyName')}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              {/* About Bio Input */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.aboutMe')}</Text>
                <TextInput
                  style={[styles.formInput, styles.multilineInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                  value={editForm.about}
                  onChangeText={(val) =>
                    setEditForm({ ...editForm, about: val })
                  }
                  multiline
                  numberOfLines={4}
                  placeholder={t('profile.tellAboutYourself')}
                  placeholderTextColor="#9CA3AF"
                  textAlignVertical="top"
                />
              </View>

              {/* My Nature Section in Edit Mode */}
              <View style={styles.editSectionTitleRow}>
                <Text style={[styles.editSectionTitle, { color: theme.text }]}>{t('profile.myNature')}</Text>
                <Text style={[styles.editCounterBadge, { color: isDark ? '#2DD4BF' : '#0F766E' }]}>
                  {(editForm.nature || editForm.vibes || []).length} / 5
                </Text>
              </View>
              <View style={styles.interestsSelectionWrap}>
                {ALL_NATURE_OPTIONS.map((trait) => {
                  const currentNature = editForm.nature || editForm.vibes || [];
                  const isSelected = currentNature.includes(trait);
                  return (
                    <TouchableOpacity
                      key={trait}
                      style={[
                        styles.editInterestChip,
                        { backgroundColor: isDark ? '#16191E' : '#F3F4F6', borderColor: isDark ? '#262A32' : '#E5E7EB' },
                        isSelected && [styles.editInterestChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: isDark ? '#2DD4BF' : '#0F766E' }],
                      ]}
                      onPress={() => toggleNature(trait)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={getVibeIcon(trait)}
                        size={15}
                        color={isSelected ? (isDark ? '#2DD4BF' : '#0F766E') : '#6B7280'}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={[
                          styles.editInterestText,
                          { color: isDark ? '#CBD5E1' : '#4B5563' },
                          isSelected && [styles.editInterestTextSelected, { color: isDark ? '#2DD4BF' : '#0F766E' }],
                        ]}
                      >
                        {getNatureLabel(trait, t)}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={isDark ? '#2DD4BF' : '#0F766E'}
                          style={{ marginLeft: 6 }}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* What I'm Looking For Section in Edit Mode */}
              <Text style={[styles.editSectionTitle, { color: theme.text }]}>{t('profile.lookingFor')}</Text>
              <View style={styles.interestsSelectionWrap}>
                {ALL_LOOKING_FOR_OPTIONS.map((option) => {
                  const isSelected = (editForm.lookingFor || []).includes(option);
                  return (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.editInterestChip,
                        { backgroundColor: isDark ? '#16191E' : '#F3F4F6', borderColor: isDark ? '#262A32' : '#E5E7EB' },
                        isSelected && [styles.editInterestChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: isDark ? '#2DD4BF' : '#0F766E' }],
                      ]}
                      onPress={() => toggleLookingFor(option)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="heart"
                        size={15}
                        color={isSelected ? (isDark ? '#2DD4BF' : '#0F766E') : '#6B7280'}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={[
                          styles.editInterestText,
                          { color: isDark ? '#CBD5E1' : '#4B5563' },
                          isSelected && [styles.editInterestTextSelected, { color: isDark ? '#2DD4BF' : '#0F766E' }],
                        ]}
                      >
                        {getLookingForLabel(option, t)}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={isDark ? '#2DD4BF' : '#0F766E'}
                          style={{ marginLeft: 6 }}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Profile Details Inputs */}
              <Text style={[styles.editSectionTitle, { color: theme.text }]}>{t('profile.profileAttributes')}</Text>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.education')}</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                  value={editForm.education}
                  onChangeText={(val) =>
                    setEditForm({ ...editForm, education: val })
                  }
                  placeholder={t('profile.highestQualification')}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.languages')}</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                  value={editForm.languages}
                  onChangeText={(val) =>
                    setEditForm({ ...editForm, languages: val })
                  }
                  placeholder={t('profile.languagesSpoken')}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.formRowTwoColumns}>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.religion')}</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                    value={editForm.religion}
                    onChangeText={(val) =>
                      setEditForm({ ...editForm, religion: val })
                    }
                    placeholder={t('profile.religion')}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.height')}</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                    value={editForm.height}
                    onChangeText={(val) =>
                      setEditForm({ ...editForm, height: val })
                    }
                    placeholder={t('profile.height')}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>{t('profile.relationshipStatus')}</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                  value={editForm.relationshipStatus}
                  onChangeText={(val) =>
                    setEditForm({ ...editForm, relationshipStatus: val })
                  }
                  placeholder={t('profile.status')}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              {/* Select Interests */}
              <Text style={[styles.editSectionTitle, { color: theme.text }]}>{t('profile.myInterests')}</Text>
              <View style={styles.interestsSelectionWrap}>
                {availableInterests.map((item) => {
                  const isSelected = editForm.interests.includes(item);
                  return (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.editInterestChip,
                        { backgroundColor: isDark ? '#16191E' : '#F3F4F6', borderColor: isDark ? '#262A32' : '#E5E7EB' },
                        isSelected && [styles.editInterestChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: isDark ? '#2DD4BF' : '#0F766E' }],
                      ]}
                      onPress={() => toggleInterest(item)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.editInterestText,
                          { color: isDark ? '#CBD5E1' : '#4B5563' },
                          isSelected && [styles.editInterestTextSelected, { color: isDark ? '#2DD4BF' : '#0F766E' }],
                        ]}
                      >
                        {getInterestLabel(item)}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={isDark ? '#2DD4BF' : '#0F766E'}
                          style={{ marginLeft: 4 }}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Partner Preferences Section in Edit Mode */}
              <Text style={[styles.editSectionTitle, { color: theme.text }]}>
                {t('profile.idealPartnerPreferences')}
              </Text>

              {(() => {
                const { minAge: sliderMinAge, maxAge: sliderMaxAge } =
                  clampPartnerAgeRange(
                    editPartnerForm.minAge ?? partnerPrefs.minAge,
                    editPartnerForm.maxAge ?? partnerPrefs.maxAge,
                  );
                const ageTrackBgColor = isDark ? '#333333' : '#E0E0E0';
                const ageThumbBorderColor = isDark ? '#000000' : '#FFFFFF';

                const sliderDistanceVal = toDistanceSliderValue(
                  editPartnerForm.maxDistanceKm,
                  partnerPrefs.maxDistanceKm ?? 50,
                );
                const trackBgColor = isDark ? '#262A32' : '#E5E7EB';
                const sliderTextColor = isDark ? '#FFFFFF' : '#111827';

                return (
                  <>
                    <View style={styles.formGroup}>
                      <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>
                        {t('profile.ageRange')}
                      </Text>
                      <SmoothDualRangeSlider
                        min={PARTNER_AGE_MIN}
                        max={PARTNER_AGE_MAX}
                        minValue={sliderMinAge}
                        maxValue={sliderMaxAge}
                        trackBgColor={ageTrackBgColor}
                        trackFillColor={theme.primaryButton}
                        thumbColor={theme.primaryButton}
                        thumbBorderColor={ageThumbBorderColor}
                        thumbSize={22}
                        thumbBorderWidth={2.5}
                        onDragStart={handleSliderDragStart}
                        onDragEnd={handleSliderDragEnd}
                        onLiveChange={handleAgeLiveChange}
                        onChangeComplete={handleAgeCommit}
                        renderLeftLabel={(val) => (
                          <Text style={[styles.partnerSliderValueText, { color: sliderTextColor }]}>
                            {val}
                          </Text>
                        )}
                        renderRightLabel={(val) => (
                          <Text style={[styles.partnerSliderRightValueText, { color: sliderTextColor }]}>
                            {`${val} ${t('profile.yrs')}`}
                          </Text>
                        )}
                      />
                    </View>

                    <View style={styles.formGroup}>
                      <SmoothSingleSlider
                        min={DISTANCE_SLIDER_MIN}
                        max={DISTANCE_SLIDER_MAX}
                        value={sliderDistanceVal}
                        trackBgColor={trackBgColor}
                        trackFillColor={theme.primaryButton}
                        thumbColor={theme.primaryButton}
                        thumbSize={18}
                        trackWrapperStyle={{ height: 32 }}
                        onDragStart={handleSliderDragStart}
                        onDragEnd={handleSliderDragEnd}
                        onLiveChange={handleDistanceLiveChange}
                        onChangeComplete={handleDistanceCommit}
                        renderHeader={(val) => (
                          <View style={styles.partnerSliderLabelRow}>
                            <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151', marginBottom: 0 }]}>
                              {t('profile.maxDistance')}
                            </Text>
                            {val >= DISTANCE_SLIDER_MAX && (
                              <Text style={[styles.partnerSliderAnywhereHint, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                                {t('profile.distanceAnywhere')}
                              </Text>
                            )}
                          </View>
                        )}
                        renderLeftLabel={(val) => (
                          <Text style={[styles.partnerSliderDistanceText, { color: sliderTextColor }]}>
                            {formatDistanceSliderLabel(val, false, t)}
                          </Text>
                        )}
                      />
                    </View>
                  </>
                );
              })()}

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>
                  {t('profile.partnerReligionPreference')}
                </Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: isDark ? '#16191E' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#D1D5DB', color: theme.text }]}
                  value={editPartnerForm.religionPreferences?.[0] ?? ""}
                  onChangeText={(val) =>
                    setEditPartnerForm((prev) => ({
                      ...prev,
                      religionPreferences: val.trim()
                        ? [val]
                        : [],
                    }))
                  }
                  placeholder={t('profile.openToAllPlaceholder')}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              {/* Preferred Partner Interests Section in Edit Mode */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#E2E8F0' : '#374151' }]}>
                  {t('profile.preferredInterests')}
                </Text>
                <View style={styles.interestsSelectionWrap}>
                  {availableInterests.map((item) => {
                    const isSelected = (
                      editPartnerForm.preferredInterests || []
                    ).includes(item);
                    const interestLabel = getInterestLabel(item);
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[
                          styles.editInterestChip,
                          styles.editPartnerInterestChip,
                          { backgroundColor: isDark ? '#16191E' : '#F3F4F6', borderColor: isDark ? '#262A32' : '#E5E7EB' },
                          isSelected && [
                            styles.editPartnerChipSelected,
                            isDark && { backgroundColor: '#F5CAE8', borderColor: '#FF00AF' },
                          ],
                        ]}
                        onPress={() => togglePartnerInterest(item)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="heart"
                          size={13}
                          color={isSelected ? "#1D0816" : "#6B7280"}
                          style={{ marginRight: 3 }}
                        />
                        <View style={styles.editPartnerLabelWrap}>
                          <Text
                            style={[
                              styles.editInterestText,
                              styles.editPartnerTextSelected,
                              styles.editPartnerTextSizer,
                            ]}
                            importantForAccessibility="no-hide-descendants"
                            accessibilityElementsHidden
                          >
                            {interestLabel}
                          </Text>
                          <Text
                            style={[
                              styles.editInterestText,
                              styles.editPartnerTextOverlay,
                              { color: isDark ? '#CBD5E1' : '#4B5563' },
                              isSelected && styles.editPartnerTextSelected,
                            ]}
                          >
                            {interestLabel}
                          </Text>
                        </View>
                        <View style={styles.editPartnerCheckSlot}>
                          {isSelected && (
                            <Ionicons
                              name="checkmark-circle"
                              size={14}
                              color="#1D0816"
                            />
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Bottom Action Save Button */}
              <TouchableOpacity
                style={styles.fullSaveButton}
                onPress={handleSaveEdit}
                activeOpacity={0.85}
              >
                <Text style={styles.fullSaveButtonText}>{t('profile.saveChanges')}</Text>
              </TouchableOpacity>
            </ScrollView>
            {photoActionSheetModal}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  const userAge = calculateAge(profile.dateOfBirth);
  const showInitialLoading = isLoadingProfile && !hasSyncedProfile;
  const displayName = showInitialLoading
    ? "Loading..."
    : profile.name?.trim() || "User";
  const displayLocation = showInitialLoading
    ? "Syncing location..."
    : profile.location?.trim() || "Location not set";
  const localizedProfession = getProfessionLabel(profile.profession, t);
  const displayProfession = showInitialLoading
    ? "Syncing details..."
    : profile.company?.trim()
      ? `${localizedProfession || profile.profession?.trim() || "Profession"} at ${profile.company.trim()}`
      : localizedProfession || profile.profession?.trim() || "Profession not set";

  // RENDER MAIN PROFILE SCREEN
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header Bar */}
        {showHeaderBar && (
          <View style={[styles.topHeaderNav, { backgroundColor: theme.background, borderBottomColor: isDark ? '#1F2228' : '#F1F5F9' }]}>
            <View style={styles.headerIconButtonSpacer} />
            <Text style={[styles.headerTitle, { color: theme.text }]}>{t('profile.title')}</Text>
            <TouchableOpacity
              style={styles.headerIconButton}
              onPress={() => router.push("/settings")}
              activeOpacity={0.7}
            >
              <Ionicons name="settings-outline" size={22} color={isDark ? '#2DD4BF' : '#0F766E'} />
            </TouchableOpacity>
          </View>
        )}

        {/* Success Save Toast Banner */}
        {showToast && (
          <View style={styles.toastBanner}>
            <Ionicons
              name="checkmark-circle"
              size={18}
              color="#FFFFFF"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.toastBannerText}>
              {t(toastMessage)}
            </Text>
          </View>
        )}

        {/* Scrollable Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {showInitialLoading && (
            <View style={[styles.loadingState, { backgroundColor: isDark ? '#0D2818' : '#F0FDF4', borderColor: isDark ? '#144A29' : '#BBF7D0' }]}>
              <Text style={[styles.loadingText, { color: isDark ? '#4ADE80' : '#166534' }]}>Syncing profile…</Text>
            </View>
          )}

          {/* User Profile Card Header */}
          <View style={styles.profileHeaderCard}>
            <View style={styles.avatarContainer}>
              {avatarSource ? (
                <Image
                  source={avatarSource}
                  style={styles.avatarImage}
                  contentFit="cover"
                  priority="high"
                  cachePolicy="memory-disk"
                  transition={120}
                  onError={() => setImageError(true)}
                />
              ) : (
                <View style={[styles.avatarImage, styles.avatarPlaceholderBox]}>
                  <Ionicons name="person" size={44} color="#0F766E" />
                </View>
              )}
              <TouchableOpacity
                style={[styles.cameraEditBadge, { borderColor: isDark ? '#0F1115' : '#FFFFFF' }]}
                onPress={openPrimaryPhotoPicker}
                activeOpacity={0.85}
              >
                <Ionicons name="camera" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Name & Verified Badge */}
            <View style={styles.nameRow}>
              <Text style={[styles.profileName, { color: theme.text }]}>
                {showInitialLoading ? displayName : `${displayName}, ${userAge}`}
              </Text>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color="#3B82F6"
                style={{ marginLeft: 4 }}
              />
            </View>

            {/* Subtitle Rows */}
            <View style={styles.infoSubRow}>
              <Ionicons name="location-sharp" size={15} color={isDark ? '#94A3B8' : '#374151'} />
              <Text style={[styles.infoSubText, { color: isDark ? '#94A3B8' : '#4B5563' }]}>{displayLocation}</Text>
            </View>

            <View style={styles.infoSubRow}>
              <Ionicons name="briefcase-outline" size={15} color={isDark ? '#94A3B8' : '#374151'} />
              <Text style={[styles.infoSubText, { color: isDark ? '#94A3B8' : '#4B5563' }]}>{displayProfession}</Text>
            </View>

            {/* Profile Completion Progress Bar */}
            <View style={[styles.completionContainer, { backgroundColor: isDark ? '#16191E' : '#FAFAFA', borderColor: isDark ? '#262A32' : '#F3F4F6' }]}>
              <View style={styles.completionHeaderRow}>
                <Text style={[styles.completionTitle, { color: theme.text }]}>{t('profile.profileCompletion')}</Text>
                <Text style={styles.completionPercentage}>100%</Text>
              </View>
              <View style={[styles.progressBarBackground, { backgroundColor: isDark ? '#262A32' : '#E5E7EB' }]}>
                <View style={[styles.progressBarFill, { width: "100%" }]} />
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.completeLinkTouch}
                onPress={handleOpenEdit}
              >
                <Text style={styles.completeLinkText}>{t('profile.editFullProfile')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Gallery Section (Up to 3 Additional Photos) */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.galleryTitleRow}>
                <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>{t('profile.gallery.title')}</Text>
                <View style={[styles.galleryCountBadge, isDark && { backgroundColor: '#000000', borderColor: '#262A32' }]}>
                  <Text style={[styles.galleryCountText, isDark && { color: '#FFFFFF' }]}>
                    {galleryPhotos.length}/3
                  </Text>
                </View>
              </View>
              {galleryPhotos.length < 3 && (
                <TouchableOpacity
                  onPress={openAddGalleryPhotoPicker}
                  activeOpacity={0.75}
                  disabled={galleryBusyId === "adding"}
                >
                  <Text style={[styles.editText, isDark && { color: '#FFFFFF' }]}>{t('profile.gallery.addPhoto')}</Text>
                </TouchableOpacity>
              )}
            </View>

            {galleryPhotos.length === 0 ? (
              <View style={[styles.galleryEmptyState, isDark && { backgroundColor: '#000000', borderColor: '#262A32' }]}>
                {galleryBusyId === "adding" ? (
                  <View style={styles.galleryUploadingRow}>
                    <ActivityIndicator size="small" color={isDark ? '#FFFFFF' : '#0F766E'} />
                    <Text style={[styles.galleryEmptyText, isDark && { color: '#FFFFFF' }]}>
                      {t('profile.gallery.uploadingPhoto')}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.galleryEmptyText, isDark && { color: '#FFFFFF' }]}>
                    {t('profile.gallery.noPhotos')}
                  </Text>
                )}
              </View>
            ) : (
              <View style={styles.galleryGrid}>
                {galleryPhotos.map((photo, slotIdx) => {
                  const isBusy = galleryBusyId === photo.id;
                  return (
                    <View key={photo.id} style={[styles.galleryCard, isDark && { backgroundColor: '#000000', borderColor: '#262A32' }]}>
                      <Image
                        source={{ uri: formatApiImageUrl(photo.url) }}
                        style={styles.galleryImage}
                        contentFit="cover"
                        transition={150}
                      />
                      <TouchableOpacity
                        style={styles.galleryDotsButton}
                        onPress={() => {
                          setSelectedGalleryPhoto(photo);
                          setShowGalleryMenuModal(true);
                        }}
                        activeOpacity={0.8}
                        disabled={isBusy}
                        accessibilityLabel={t('profile.gallery.managePhotoA11y', { index: slotIdx + 1 })}
                      >
                        <Ionicons
                          name="ellipsis-vertical"
                          size={15}
                          color="#FFFFFF"
                        />
                      </TouchableOpacity>
                      {isBusy && (
                        <View style={styles.galleryBusyOverlay}>
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        </View>
                      )}
                    </View>
                  );
                })}
                {galleryBusyId === "adding" && (
                  <View
                    style={[
                      styles.galleryCard,
                      {
                        justifyContent: "center",
                        alignItems: "center",
                        paddingHorizontal: 8,
                      },
                      isDark && { backgroundColor: '#000000', borderColor: '#262A32' },
                    ]}
                  >
                    <ActivityIndicator
                      size="small"
                      color={isDark ? '#FFFFFF' : '#0F766E'}
                    />
                    <Text
                      style={[
                        styles.galleryEmptyText,
                        { marginTop: 6, fontSize: 11.5 },
                        isDark && { color: '#FFFFFF' },
                      ]}
                    >
                      {t('profile.gallery.uploadingPhoto')}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Section 1: About Me */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>{t('profile.aboutMe')}</Text>

            </View>
            <View style={[styles.aboutCard, isDark && { backgroundColor: '#000000', borderColor: '#262A32' }]}>
              {profile.about?.trim() ? (
                <Text
                  style={[styles.aboutCardText, { color: isDark ? '#FFFFFF' : '#1F2937' }]}
                >{`"${profile.about.trim()}"`}</Text>
              ) : (
                <Text
                  style={[
                    styles.aboutCardText,
                    { fontStyle: "italic", color: isDark ? '#FFFFFF' : '#6B7280' },
                  ]}
                >
                  {t('profile.noBioYet')}
                </Text>
              )}
            </View>
          </View>

          {/* Section 2: My Nature */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('profile.myNature')}</Text>
            </View>

            <View style={styles.vibesRow}>
              {(profile.nature && profile.nature.length > 0
                ? profile.nature
                : profile.vibes && profile.vibes.length > 0
                  ? profile.vibes
                  : []
              )
                .slice(0, 5)
                .map((trait, index) => (
                  <View key={index} style={styles.vibeItem}>
                    <View style={[styles.vibeIconCircle, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                      <Ionicons
                        name={getVibeIcon(trait)}
                        size={22}
                        color={isDark ? '#2DD4BF' : '#0F766E'}
                      />
                    </View>
                    <Text style={[styles.vibeLabel, { color: isDark ? '#CBD5E1' : '#374151' }]} numberOfLines={1}>
                      {getNatureLabel(trait, t)}
                    </Text>
                  </View>
                ))}
            </View>
          </View>

          {/* Section 3: What I'm Looking For */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('profile.lookingFor')}</Text>
            </View>

            <View style={styles.lookingForChipsContainer}>
              {(profile.lookingFor && profile.lookingFor.length > 0
                ? profile.lookingFor
                : []
              ).map((item, idx) => (
                <View key={idx} style={[styles.lookingForPill, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                  <Ionicons
                    name="heart"
                    size={16}
                    color={isDark ? '#2DD4BF' : '#0F766E'}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.lookingForPillText, { color: isDark ? '#2DD4BF' : '#0F766E' }]}>
                    {getLookingForLabel(item, t)}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Section 4: Profile Details Grid (User's Own Attributes) */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('profile.personalDetails')}</Text>
            </View>

            <View style={styles.detailsGrid}>
              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons name="school-outline" size={18} color={isDark ? '#2DD4BF' : '#0F766E'} />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.education')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getEducationLabel(profile.education, t) || t('profile.notSpecified')}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons name="language-outline" size={18} color={isDark ? '#2DD4BF' : '#0F766E'} />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.languages')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getLanguagesLabel(profile.languages, t) || t('profile.notSpecified')}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <MaterialCommunityIcons
                    name="hands-pray"
                    size={18}
                    color={isDark ? '#2DD4BF' : '#0F766E'}
                  />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.religion')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getReligionLabel(profile.religion, t) || t('profile.notSpecified')}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons
                    name="briefcase-outline"
                    size={18}
                    color={isDark ? '#2DD4BF' : '#0F766E'}
                  />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.profession')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getProfessionLabel(profile.profession, t) || t('profile.notSpecified')}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons name="heart-outline" size={18} color={isDark ? '#2DD4BF' : '#0F766E'} />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.relationshipStatus')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getRelationshipLabel(profile.relationshipStatus, t) || t('profile.notSpecified')}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons name="body-outline" size={18} color={isDark ? '#2DD4BF' : '#0F766E'} />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.height')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {profile.height || `5'10" (178 cm)`}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons
                    name="restaurant-outline"
                    size={18}
                    color={isDark ? '#2DD4BF' : '#0F766E'}
                  />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.foodPreferences')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getFoodPreferenceLabel(profile.foodPreference, t) || t('onboarding.steps.foodPreference.foodieVeg')}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons name="wine-outline" size={18} color={isDark ? '#2DD4BF' : '#0F766E'} />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.drink')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getDrinkingLabel(profile.drinking, t) || t('onboarding.steps.lifestyle.socially')}
                </Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: isDark ? '#16191E' : '#E6FFFA', borderColor: isDark ? '#262A32' : '#CCFBF1' }]}>
                <View style={styles.detailBoxHeader}>
                  <Ionicons name="cloud-outline" size={18} color={isDark ? '#2DD4BF' : '#0F766E'} />
                  <Text style={[styles.detailBoxTitle, { color: isDark ? '#F1F5F9' : '#111827' }]}>{t('profile.smoke')}</Text>
                </View>
                <Text style={[styles.detailBoxValue, { color: isDark ? '#94A3B8' : '#4B5563' }]}>
                  {getSmokingLabel(profile.smoking, t) || t('onboarding.steps.lifestyle.no')}
                </Text>
              </View>
            </View>
          </View>

          {/* Section 5: My Interests (User's Own Hobbies) */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('profile.myInterests')}</Text>
            </View>

            <View style={styles.interestsWrap}>
              {(profile.interests || []).map((interest, index) => (
                <View key={index} style={[styles.interestChip, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#E5E7EB' }]}>
                  <Text style={[styles.interestChipText, { color: isDark ? '#CBD5E1' : '#374151' }]}>{getInterestLabel(interest)}</Text>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color="#00E676"
                    style={{ marginLeft: 6 }}
                  />
                </View>
              ))}
            </View>
          </View>

          {/* Section 6: Dedicated Ideal Partner Match Preferences */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.partnerTitleRow}>
                <Ionicons name="sparkles" size={17} color={isDark ? '#FFF5FC' : '#1D0816'} />
                <Text style={[styles.sectionTitle, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                  {t('profile.idealPartnerPreferences')}
                </Text>
              </View>
            </View>

            <View style={[styles.partnerCard, { backgroundColor: isDark ? '#000000' : '#FFFFFF', borderColor: isDark ? '#4A1D3D' : '#F9C4EC' }]}>
              <View style={styles.partnerGrid}>
                <View style={styles.partnerItem}>
                  <View style={[
                    styles.partnerItemIconCircle,
                    {
                      backgroundColor: isDark ? '#000000' : '#FFFFFF',
                      borderColor: isDark ? '#000000' : '#FECDD3'
                    }
                  ]}>
                    <Ionicons
                      name="people-outline"
                      size={16}
                      color={isDark ? '#FFF5FC' : '#1D0816'}
                    />
                  </View>
                  <View style={styles.partnerItemTextWrap}>
                    <Text style={[styles.partnerItemLabel, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>{t('profile.ageRange')}</Text>
                    <Text style={[styles.partnerItemValue, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                      {partnerPrefs.minAge} – {partnerPrefs.maxAge} {t('profile.yrs')}
                    </Text>
                  </View>
                </View>

                <View style={styles.partnerItem}>
                  <View style={[styles.partnerItemIconCircle, { backgroundColor: isDark ? '#000000' : '#FFFFFF', borderColor: isDark ? '#000000' : '#FECDD3' }]}>
                    <Ionicons
                      name="navigate-outline"
                      size={16}
                      color={isDark ? '#FFF5FC' : '#1D0816'}
                    />
                  </View>
                  <View style={styles.partnerItemTextWrap}>
                    <Text style={[styles.partnerItemLabel, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                      {t('profile.maxDistance')}
                    </Text>
                    <Text style={[styles.partnerItemValue, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                      {partnerPrefs.maxDistanceKm >= UNLIMITED_DISTANCE_KM
                        ? t('profile.distanceAnywhere')
                        : t('profile.withinDistance', { distance: partnerPrefs.maxDistanceKm })}
                    </Text>
                  </View>
                </View>

                <View style={styles.partnerItem}>
                  <View style={[styles.partnerItemIconCircle, { backgroundColor: isDark ? '#000000' : '#FFFFFF', borderColor: isDark ? '#000000' : '#FECDD3' }]}>
                    <MaterialCommunityIcons
                      name="hands-pray"
                      size={16}
                      color={isDark ? '#FFF5FC' : '#1D0816'}
                    />
                  </View>
                  <View style={styles.partnerItemTextWrap}>
                    <Text style={[styles.partnerItemLabel, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                      {t('profile.religionPreference')}
                    </Text>
                    <Text style={[styles.partnerItemValue, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                      {partnerPrefs.religionPreferences &&
                        partnerPrefs.religionPreferences.length > 0
                        ? partnerPrefs.religionPreferences
                          .map((r: string) => getReligionLabel(r, t))
                          .join(", ")
                        : t('profile.openToAll')}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Partner Preferred Interests Chips */}
              {partnerPrefs.preferredInterests &&
                partnerPrefs.preferredInterests.length > 0 && (
                  <View style={[styles.partnerInterestsWrap, { borderTopColor: isDark ? '#4A1D3D' : '#FECDD3' }]}>
                    <Text style={[styles.partnerInterestsLabel, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                      {t('profile.preferredInterests')}
                    </Text>
                    <View style={styles.partnerInterestsChipsRow}>
                      {partnerPrefs.preferredInterests.map((item, idx) => (
                        <View key={idx} style={[styles.partnerInterestPill, { backgroundColor: isDark ? '#000000' : '#FFFFFF', borderColor: isDark ? '#4A1D3D' : '#FECDD3' }]}>
                          <Ionicons name="heart" size={13} color={isDark ? '#FFF5FC' : '#1D0816'} />
                          <Text style={[styles.partnerInterestPillText, { color: isDark ? '#FFF5FC' : '#1D0816' }]}>
                            {getInterestLabel(item)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
            </View>
          </View>

          {/* Section 7: Identity Verified Banner */}
          <View style={[styles.verifiedBannerCard, { backgroundColor: isDark ? '#0D2818' : '#DCFCE7', borderColor: isDark ? '#144A29' : '#BBF7D0' }]}>
            <View style={[styles.verifiedLeftIcon, { backgroundColor: isDark ? '#144A29' : '#BBF7D0' }]}>
              <Ionicons name="shield-checkmark" size={26} color={isDark ? '#4ADE80' : '#166534'} />
            </View>
            <View style={styles.verifiedTextContainer}>
              <Text style={[styles.verifiedBannerTitle, { color: isDark ? '#4ADE80' : '#166534' }]}>{t('profile.identityVerified')}</Text>
              <Text style={[styles.verifiedBannerSubtitle, { color: isDark ? '#86EFAC' : '#15803D' }]}>
                {t('profile.identityVerifiedSubtitle')}
              </Text>
            </View>
            <Ionicons
              name="checkmark-circle-outline"
              size={24}
              color={isDark ? '#4ADE80' : '#166534'}
            />
          </View>
        </ScrollView>

        {/* Photo Picker Action Sheet Modal */}
        {photoActionSheetModal}

        {/* Three-dots Gallery Photo Options Sheet */}
        <Modal
          visible={showGalleryMenuModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowGalleryMenuModal(false)}
        >
          <TouchableWithoutFeedback
            onPress={() => setShowGalleryMenuModal(false)}
          >
            <View style={styles.sheetBackdrop}>
              <TouchableWithoutFeedback>
                <View style={[styles.gallerySheetContainer, isDark && { backgroundColor: '#000000', borderTopWidth: 1, borderColor: '#262A32' }]}>
                  <View style={[styles.gallerySheetHandle, isDark && { backgroundColor: '#374151' }]} />
                  <View style={styles.gallerySheetHeaderRow}>
                    {selectedGalleryPhoto?.url ? (
                      <Image
                        source={{
                          uri: formatApiImageUrl(selectedGalleryPhoto.url),
                        }}
                        style={[styles.gallerySheetThumb, isDark && { backgroundColor: '#16191E' }]}
                        contentFit="cover"
                      />
                    ) : null}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.gallerySheetTitle, isDark && { color: '#FFFFFF' }]}>
                        {t('profile.gallery.sheetTitle')}
                      </Text>
                      <Text style={[styles.gallerySheetSubtitle, isDark && { color: '#FFFFFF' }]}>
                        {t('profile.gallery.sheetSubtitle')}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.galleryMenuOption, isDark && { backgroundColor: '#000000', borderColor: '#262A32' }]}
                    activeOpacity={0.75}
                    onPress={() => {
                      setShowGalleryMenuModal(false);
                      setPhotoSheetMode("replace_gallery");
                      setShowPhotoModal(true);
                    }}
                  >
                    <View
                      style={[
                        styles.galleryMenuIconCircle,
                        { backgroundColor: isDark ? '#000000' : '#E6FFFA' },
                        isDark && { borderWidth: 1, borderColor: '#262A32' },
                      ]}
                    >
                      <Ionicons
                        name="images-outline"
                        size={20}
                        color={isDark ? '#FFFFFF' : '#0F766E'}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.galleryMenuOptionTitle, isDark && { color: '#FFFFFF' }]}>
                        {t('profile.gallery.updatePhoto')}
                      </Text>
                      <Text style={[styles.galleryMenuOptionSub, isDark && { color: '#FFFFFF' }]}>
                        {t('profile.gallery.updatePhotoSub')}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={isDark ? '#FFFFFF' : '#94A3B8'}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.galleryMenuOption, isDark && { backgroundColor: '#000000', borderColor: '#262A32' }]}
                    activeOpacity={0.75}
                    onPress={() => {
                      setShowGalleryMenuModal(false);
                      setShowDeleteConfirmModal(true);
                    }}
                  >
                    <View
                      style={[
                        styles.galleryMenuIconCircle,
                        { backgroundColor: isDark ? '#000000' : '#FEE2E2' },
                        isDark && { borderWidth: 1, borderColor: '#262A32' },
                      ]}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color="#DC2626"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.galleryMenuOptionTitle,
                          { color: isDark ? '#FFFFFF' : '#DC2626' },
                        ]}
                      >
                        {t('profile.gallery.deletePhoto')}
                      </Text>
                      <Text style={[styles.galleryMenuOptionSub, isDark && { color: '#FFFFFF' }]}>
                        {t('profile.gallery.deletePhotoSub')}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={isDark ? '#FFFFFF' : '#94A3B8'}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.gallerySheetCancelBtn, isDark && { backgroundColor: '#000000', borderWidth: 1, borderColor: '#262A32' }]}
                    onPress={() => setShowGalleryMenuModal(false)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.gallerySheetCancelText, isDark && { color: '#FFFFFF' }]}>{t('common.cancel')}</Text>
                  </TouchableOpacity>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

        {/* Confirm Delete Gallery Photo Modal */}
        <Modal
          visible={showDeleteConfirmModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDeleteConfirmModal(false)}
        >
          <View style={styles.confirmBackdrop}>
            <View style={[styles.confirmCard, isDark && { backgroundColor: '#000000', borderWidth: 1, borderColor: '#262A32' }]}>
              <View style={[styles.confirmIconCircle, isDark && { backgroundColor: '#000000', borderWidth: 1, borderColor: '#262A32' }]}>
                <Ionicons name="trash-outline" size={24} color="#DC2626" />
              </View>
              <Text style={[styles.confirmTitle, isDark && { color: '#FFFFFF' }]}>{t('profile.gallery.deleteConfirmTitle')}</Text>
              <Text style={[styles.confirmMessage, isDark && { color: '#FFFFFF' }]}>
                {t('profile.gallery.deleteConfirmMessage')}
              </Text>
              <View style={styles.confirmActionsRow}>
                <TouchableOpacity
                  style={[styles.confirmCancelBtn, isDark && { backgroundColor: '#000000', borderWidth: 1, borderColor: '#262A32' }]}
                  onPress={() => setShowDeleteConfirmModal(false)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.confirmCancelText, isDark && { color: '#FFFFFF' }]}>{t('common.cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmDeleteBtn}
                  onPress={handleConfirmDeleteGalleryPhoto}
                  activeOpacity={0.8}
                >
                  <Text style={styles.confirmDeleteText}>{t('common.delete')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Themed Photo Upload / Validation Alert Modal */}
        <Modal
          visible={Boolean(photoAlert)}
          transparent
          animationType="fade"
          onRequestClose={() => setPhotoAlert(null)}
        >
          <TouchableWithoutFeedback onPress={() => setPhotoAlert(null)}>
            <View style={styles.confirmBackdrop}>
              <TouchableWithoutFeedback>
                <View
                  style={[
                    styles.confirmCard,
                    isDark && {
                      backgroundColor: '#000000',
                      borderWidth: 1,
                      borderColor: '#262A32',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.confirmIconCircle,
                      isDark && {
                        backgroundColor: '#000000',
                        borderWidth: 1,
                        borderColor: '#262A32',
                      },
                    ]}
                  >
                    <Ionicons
                      name="alert-circle-outline"
                      size={24}
                      color="#DC2626"
                    />
                  </View>
                  <Text
                    style={[
                      styles.confirmTitle,
                      { textAlign: 'center' },
                      isDark && { color: '#FFFFFF' },
                    ]}
                  >
                    {photoAlert?.title}
                  </Text>
                  <Text
                    style={[
                      styles.confirmMessage,
                      isDark && { color: '#FFFFFF' },
                    ]}
                  >
                    {photoAlert?.message}
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.photoAlertOkBtn,
                      isDark && {
                        backgroundColor: '#000000',
                        borderWidth: 1,
                        borderColor: '#262A32',
                      },
                    ]}
                    onPress={() => setPhotoAlert(null)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.photoAlertOkText}>
                      {t('common.ok')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

        {showTabBar && <CustomTabBar />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingTop: 10,
  },
  topHeaderNav: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    backgroundColor: "#FFFFFF",
  },
  headerIconButtonSpacer: {
    width: 34,
  },
  headerIconButton: {
    padding: 6,
  },
  headerTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  toastBanner: {
    backgroundColor: "#10B981",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 12,
    elevation: 4,
  },
  toastBannerText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
  loadingState: {
    backgroundColor: "#F0FDF4",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  loadingText: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "DM_Sans_500Medium",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
  },
  /* Profile Header Card */
  profileHeaderCard: {
    alignItems: "center",
    marginBottom: 20,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 12,
  },
  avatarImage: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#F1F5F9",
  },
  avatarPlaceholderBox: {
    backgroundColor: "#E6FAF9",
    borderWidth: 1.5,
    borderColor: "#CCFBF1",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraEditBadge: {
    position: "absolute",
    bottom: 2,
    right: 4,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#0F766E",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    elevation: 3,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  profileName: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
  },
  infoSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  infoSubText: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 13,
    color: "#4B5563",
  },
  /* Completion Progress Bar */
  completionContainer: {
    width: "100%",
    marginTop: 18,
    backgroundColor: "#FAFAFA",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  completionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  completionTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },
  completionPercentage: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 13,
    fontWeight: "700",
    color: "#0F766E",
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#0F766E",
    borderRadius: 4,
  },
  completeLinkTouch: {
    alignSelf: "flex-end",
  },
  completeLinkText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 12,
    fontWeight: "600",
    color: "#0EA5E9",
  },
  /* Section Layouts */
  sectionContainer: {
    marginBottom: 22,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  partnerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  editText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 13,
    fontWeight: "600",
    color: "#0EA5E9",
  },
  /* About Card */
  aboutCard: {
    backgroundColor: "#E6FFFA",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#CCFBF1",
  },
  aboutCardText: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 13.5,
    lineHeight: 20,
    color: "#1F2937",
  },
  /* Vibes Row */
  vibesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  vibeItem: {
    alignItems: "center",
    width: "18%",
  },
  vibeIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E6FFFA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "#CCFBF1",
  },
  vibeLabel: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 11.5,
    fontWeight: "600",
    color: "#374151",
  },
  /* Looking For */
  lookingForChipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  lookingForPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E6FFFA",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#CCFBF1",
  },
  lookingForPillText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 13,
    fontWeight: "600",
    color: "#0F766E",
  },
  /* Details Grid */
  detailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  detailBox: {
    width: "48%",
    backgroundColor: "#E6FFFA",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#CCFBF1",
  },
  detailBoxHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  detailBoxTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
  },
  detailBoxValue: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 12,
    color: "#4B5563",
    marginLeft: 24,
  },
  /* Interests Wrap */
  interestsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  interestChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  interestChipText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 13,
    color: "#374151",
  },
  /* Partner Match Preferences Card */
  partnerCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F9C4EC",
    gap: 14,
  },
  partnerGrid: {
    gap: 10,
  },
  partnerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  partnerItemIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderColor: "#FECDD3",
  },
  partnerItemTextWrap: {
    flex: 1,
  },
  partnerItemLabel: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 11.5,
    color: "#1D0816",
  },
  partnerItemValue: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 13,
    color: "#111827",
  },
  partnerInterestsWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#FECDD3",
    paddingTop: 10,
    gap: 8,
  },
  partnerInterestsLabel: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 12,
    color: "#1D0816",
  },
  partnerInterestsChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  partnerInterestPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FECDD3",
    gap: 5,
  },
  partnerInterestPillText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 12,
    color: "#1D0816",
  },
  /* Identity Verified Banner */
  verifiedBannerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCFCE7",
    borderRadius: 16,
    padding: 14,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    gap: 12,
  },
  verifiedLeftIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#BBF7D0",
    justifyContent: "center",
    alignItems: "center",
  },
  verifiedTextContainer: {
    flex: 1,
  },
  verifiedBannerTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 14,
    fontWeight: "700",
    color: "#166534",
    marginBottom: 2,
  },
  verifiedBannerSubtitle: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 11.5,
    color: "#15803D",
    lineHeight: 16,
  },
  /* EDIT PROFILE SCREEN STYLES */
  editHeaderNav: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  backBtnTouch: {
    padding: 6,
  },
  editHeaderTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    fontFamily: "DM_Sans_700Bold",
  },
  saveBtnTouch: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#E6FFFA",
    borderRadius: 14,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F766E",
    fontFamily: "DM_Sans_700Bold",
  },
  editScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  editAvatarRow: {
    alignItems: "center",
    marginBottom: 24,
  },
  editAvatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 10,
    backgroundColor: "#F1F5F9",
  },
  changePhotoButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E6FFFA",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#CCFBF1",
    gap: 6,
  },
  changePhotoText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0F766E",
  },
  editSectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    fontFamily: "DM_Sans_700Bold",
    marginTop: 14,
    marginBottom: 12,
  },
  formGroup: {
    marginBottom: 16,
  },
  formRowTwoColumns: {
    flexDirection: "row",
    gap: 12,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
    fontFamily: "DM_Sans_500Medium",
  },
  partnerSliderLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  partnerSliderAnywhereHint: {
    fontSize: 12,
    fontFamily: "DM_Sans_500Medium",
  },
  partnerSliderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  partnerSliderValueText: {
    fontSize: 14,
    fontWeight: "500",
    fontFamily: "DM_Sans_500Medium",
    minWidth: 24,
  },
  partnerSliderRightValueText: {
    fontSize: 14,
    fontWeight: "500",
    fontFamily: "DM_Sans_500Medium",
    minWidth: 52,
    textAlign: "right",
  },
  partnerSliderDistanceText: {
    fontSize: 14,
    fontWeight: "500",
    fontFamily: "DM_Sans_500Medium",
    minWidth: 56,
  },
  partnerSliderTrackWrapper: {
    flex: 1,
    height: 32,
    justifyContent: "center",
    position: "relative",
  },
  partnerSliderTrackBg: {
    height: 6,
    borderRadius: 3,
    width: "100%",
    overflow: "hidden",
  },
  partnerSliderTrackFill: {
    position: "absolute",
    top: 0,
    left: 0,
    height: "100%",
    borderRadius: 3,
  },
  partnerAgeSliderThumb: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2.5,
    marginLeft: -11,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  partnerSliderThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2.5,
    elevation: 3,
  },
  formInput: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: "#111827",
    fontFamily: "DM_Sans_400Regular",
  },
  readOnlyInput: {
    backgroundColor: "#F3F4F6",
    color: "#6B7280",
    borderColor: "#E5E7EB",
  },
  multilineInput: {
    height: 90,
    paddingTop: 10,
  },
  interestsSelectionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 24,
  },
  editInterestChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  editInterestChipSelected: {
    backgroundColor: "#E6FFFA",
    borderColor: "#0F766E",
  },
  editInterestText: {
    fontSize: 13,
    color: "#4B5563",
    fontFamily: "DM_Sans_400Regular",
  },
  editInterestTextSelected: {
    color: "#0F766E",
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
  editSectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    marginBottom: 12,
  },
  editCounterBadge: {
    fontSize: 13,
    color: "#0F766E",
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
  editPartnerInterestChip: {
    paddingHorizontal: 9,
  },
  editPartnerChipSelected: {
    backgroundColor: "#FFF1F2",
    borderColor: "#1D0816",
  },
  editPartnerTextSelected: {
    color: "#1D0816",
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
  editPartnerLabelWrap: {
    justifyContent: "center",
  },
  editPartnerTextSizer: {
    opacity: 0,
  },
  editPartnerTextOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
  },
  editPartnerCheckSlot: {
    width: 14,
    height: 14,
    marginLeft: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  fullSaveButton: {
    backgroundColor: "#0F766E",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: "#0F766E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  fullSaveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
  /* Gallery Section Styles */
  galleryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  galleryCountBadge: {
    backgroundColor: "#E6FFFA",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#CCFBF1",
  },
  galleryCountText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#0F766E",
    fontFamily: "DM_Sans_700Bold",
  },
  galleryGrid: {
    flexDirection: "row",
    gap: 10,
  },
  galleryCard: {
    width: "31.5%",
    aspectRatio: 0.78,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    position: "relative",
  },
  galleryImage: {
    width: "100%",
    height: "100%",
  },
  galleryDotsButton: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    justifyContent: "center",
    alignItems: "center",
  },
  galleryBusyOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  galleryEmptyState: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  galleryUploadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  galleryEmptyText: {
    fontSize: 13,
    color: "#64748B",
    fontFamily: "DM_Sans_500Medium",
    textAlign: "center",
  },
  /* Gallery Three-Dots Menu Sheet & Confirm Modal */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  gallerySheetContainer: {
    width: "100%",
    maxWidth: 480,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  gallerySheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E8F0",
    alignSelf: "center",
    marginBottom: 14,
  },
  gallerySheetHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  gallerySheetThumb: {
    width: 48,
    height: 58,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },
  gallerySheetTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    fontFamily: "DM_Sans_700Bold",
  },
  gallerySheetSubtitle: {
    fontSize: 12.5,
    color: "#64748B",
    fontFamily: "DM_Sans_400Regular",
    marginTop: 2,
  },
  galleryMenuOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    gap: 12,
  },
  galleryMenuIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  galleryMenuOptionTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#0F172A",
    fontFamily: "DM_Sans_700Bold",
  },
  galleryMenuOptionSub: {
    fontSize: 12,
    color: "#64748B",
    fontFamily: "DM_Sans_400Regular",
    marginTop: 1,
  },
  gallerySheetCancelBtn: {
    marginTop: 4,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
  },
  gallerySheetCancelText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#475569",
    fontFamily: "DM_Sans_700Bold",
  },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  confirmIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
    fontFamily: "DM_Sans_700Bold",
    marginBottom: 6,
  },
  confirmMessage: {
    fontSize: 13.5,
    color: "#6B7280",
    fontFamily: "DM_Sans_400Regular",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  confirmActionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  confirmCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  confirmCancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    fontFamily: "DM_Sans_700Bold",
  },
  confirmDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#DC2626",
    alignItems: "center",
  },
  confirmDeleteText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    fontFamily: "DM_Sans_700Bold",
  },
  photoAlertOkBtn: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#0D9488",
    alignItems: "center",
  },
  photoAlertOkText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    fontFamily: "DM_Sans_700Bold",
  },
});
