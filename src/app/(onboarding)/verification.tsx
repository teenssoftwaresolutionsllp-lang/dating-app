import React, { useState, useEffect } from "react";
import {
  Animated,
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TouchableWithoutFeedback,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import {
  setLastActiveRoute,
  setPendingVerificationAction,
  getPendingVerificationAction,
  clearPendingVerificationAction,
} from "@/utils/routePersistence";
import { OnboardingHeader } from "@/components/onboarding-header";
import { OnboardingFooter } from "@/components/onboarding-footer";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/use-theme";
import {
  GovernmentIdIcon,
  SelfieScanIcon,
} from "@/components/illustrations/verification-icons";
import { LiveSelfieScannerModal } from "@/components/LiveSelfieScannerModal";
import {
  submitKyc,
  verifyKycDocumentApi,
  verifySelfieApi,
} from "@/services/profileApi";
import {
  getOnboardingProfileDraft,
  updateOnboardingProfileDraft,
} from "@/constants/userProfile";

function resolveVerificationErrorKey(err: any, fallbackKey: string): string {
  const code = (err?.code || "").toString().toUpperCase();
  const rawMsg = typeof err === "string" ? err : (err?.message || "").toString();
  const msg = rawMsg.toLowerCase();

  // 1. Backend error codes
  if (code === "FILE_TOO_LARGE") {
    return "onboarding.steps.verification.fileTooLarge";
  }
  if (code === "INVALID_IMAGE_FORMAT") {
    return "onboarding.steps.verification.invalidFormat";
  }
  if (code === "INVALID_KYC_RESOLUTION") {
    return "onboarding.steps.verification.lowResolutionGovId";
  }
  if (code === "INVALID_DOC_TYPE") {
    return "onboarding.steps.verification.docTypeMismatch";
  }
  if (code === "DIMENSIONS_TOO_SMALL") {
    return fallbackKey.toLowerCase().includes("govid")
      ? "onboarding.steps.verification.lowResolutionGovId"
      : "onboarding.steps.verification.lowQualitySelfie";
  }
  if (code === "NOT_A_GOVERNMENT_ID" || code === "INVALID_KYC_DOCUMENT") {
    return "onboarding.steps.verification.invalidGovId";
  }
  if (code === "NO_FACE_DETECTED" || code === "INVALID_SELFIE" || code === "FACE_MISMATCH") {
    return "onboarding.steps.verification.invalidSelfie";
  }
  if (code === "INVALID_SELFIE_QUALITY" || code === "INVALID_PHOTO_QUALITY") {
    return "onboarding.steps.verification.lowQualitySelfie";
  }
  if (code === "DOCUMENT_PHOTO_REQUIRED") {
    return "onboarding.steps.verification.govIdRequired";
  }
  if (code === "SELFIE_PHOTO_REQUIRED") {
    return "onboarding.steps.verification.selfieRequired";
  }

  // 2. Network & connection errors
  if (
    msg.includes("network") ||
    msg.includes("connection") ||
    msg.includes("internet") ||
    msg.includes("offline") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("fetch") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound")
  ) {
    return "onboarding.steps.verification.networkError";
  }

  // 3. Upload failures
  if (msg.includes("upload failed") || msg.includes("failed to upload") || msg.includes("upload error")) {
    return "onboarding.steps.verification.uploadError";
  }

  // 4. File size & format errors
  if (
    msg.includes("exceeds maximum") ||
    msg.includes("too large") ||
    msg.includes("file size") ||
    msg.includes("10 mb") ||
    msg.includes("15 mb")
  ) {
    return "onboarding.steps.verification.fileTooLarge";
  }
  if (
    msg.includes("invalid file format") ||
    msg.includes("invalid image format") ||
    msg.includes("jpeg, png") ||
    msg.includes("jpeg or png") ||
    msg.includes("webp")
  ) {
    return "onboarding.steps.verification.invalidFormat";
  }

  // 5. Resolution & photo quality
  if (msg.includes("resolution") || msg.includes("dimensions too small")) {
    return fallbackKey.toLowerCase().includes("govid")
      ? "onboarding.steps.verification.lowResolutionGovId"
      : "onboarding.steps.verification.lowQualitySelfie";
  }

  // 6. Document type mismatch
  if (
    msg.includes("document type") ||
    msg.includes("does not match") ||
    msg.includes("valid id: aadhaar")
  ) {
    return "onboarding.steps.verification.docTypeMismatch";
  }

  // 7. Unrelated photo / Document rejection
  if (
    msg.includes("not a government id") ||
    msg.includes("unrelated photo") ||
    msg.includes("no valid government id") ||
    msg.includes("invalid id") ||
    msg.includes("invalid government")
  ) {
    return "onboarding.steps.verification.invalidGovId";
  }

  // 8. Face / selfie detection rejection
  if (
    msg.includes("no human face") ||
    msg.includes("no face detected") ||
    msg.includes("face mismatch") ||
    msg.includes("invalid selfie")
  ) {
    return "onboarding.steps.verification.invalidSelfie";
  }
  if (msg.includes("selfie quality") || msg.includes("low quality")) {
    return "onboarding.steps.verification.lowQualitySelfie";
  }

  // 9. Required fields
  if (
    msg.includes("document photo is required") ||
    (msg.includes("government id") && msg.includes("required")) ||
    (msg.includes("aadhaar") && msg.includes("required"))
  ) {
    return "onboarding.steps.verification.govIdRequired";
  }
  if (
    msg.includes("selfie photo is required") ||
    (msg.includes("selfie") && msg.includes("required"))
  ) {
    return "onboarding.steps.verification.selfieRequired";
  }

  return fallbackKey;
}

export default function VerificationScreen() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = Boolean(theme.isDark);
  const { t, i18n } = useTranslation();
  const initialDraft = getOnboardingProfileDraft();
  const [selectedDocType, setSelectedDocType] = useState<string>(
    initialDraft.verificationDocType || "Aadhaar Card",
  );
  const [govIdUploaded, setGovIdUploaded] = useState(
    Boolean(initialDraft.govIdUploaded),
  );
  const [govIdUri, setGovIdUri] = useState<string | null>(
    initialDraft.govIdUri ?? null,
  );
  const [selfieUri, setSelfieUri] = useState<string | null>(
    initialDraft.selfieUri ?? null,
  );
  const [govIdMethod, setGovIdMethod] = useState<"upload" | "camera" | null>(
    initialDraft.govIdMethod ?? null,
  );
  const [selfieVerified, setSelfieVerified] = useState(
    Boolean(initialDraft.selfieVerified),
  );
  const [showGovIdModal, setShowGovIdModal] = useState(false);
  const [showSelfieModal, setShowSelfieModal] = useState(false);
  const [showLiveSelfieScanner, setShowLiveSelfieScanner] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifyingGovId, setIsVerifyingGovId] = useState(false);
  const [isVerifyingSelfie, setIsVerifyingSelfie] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (errorKey) {
      setErrorMessage(t(errorKey));
    }
  }, [i18n.language, errorKey, t]);

  const isVerificationComplete = Boolean(govIdUploaded && selfieVerified);
  const [shakeAnim] = React.useState(() => new Animated.Value(0));

  const triggerShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: -8,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 8,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -6,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 6,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -3,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 3,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 40,
        useNativeDriver: true,
      }),
    ]).start();
  };

  /**
   * Instantly validates Government ID photo using the backend validation engine.
   * Rejects unrelated photos (bags, nature, cars, solid colors, blurry objects) within seconds.
   */
  const processGovIdImage = async (
    uri: string,
    method: "upload" | "camera",
  ) => {
    setIsVerifyingGovId(true);
    setErrorKey(null);
    setErrorMessage(null);
    try {
      const formData = new FormData();
      formData.append("documentType", selectedDocType);

      if (Platform.OS === "web") {
        const res = await fetch(uri);
        const blob = await res.blob();
        formData.append("documentPhoto", blob, "gov_id.jpg");
      } else {
        formData.append("documentPhoto", {
          uri,
          name: "gov_id.jpg",
          type: "image/jpeg",
        } as any);
      }

      await verifyKycDocumentApi(formData);

      // Validation succeeded
      setGovIdMethod(method);
      setGovIdUploaded(true);
      setGovIdUri(uri);
      setErrorKey(null);
      setErrorMessage(null);
      updateOnboardingProfileDraft({
        verificationDocType: selectedDocType,
        govIdUploaded: true,
        govIdUri: uri,
        govIdMethod: method,
      });
    } catch (err: any) {
      setGovIdUploaded(false);
      setGovIdUri(null);
      const key = resolveVerificationErrorKey(
        err,
        "onboarding.steps.verification.invalidGovId",
      );
      setErrorKey(key);
      setErrorMessage(t(key));
      triggerShake();
    } finally {
      setIsVerifyingGovId(false);
    }
  };

  /**
   * Instantly validates live Selfie photo using the backend face detection engine.
   * Rejects non-face or unrelated photos within seconds.
   */
  const processSelfieImage = async (uri: string) => {
    setIsVerifyingSelfie(true);
    setErrorKey(null);
    setErrorMessage(null);
    try {
      const formData = new FormData();

      if (Platform.OS === "web") {
        const res = await fetch(uri);
        const blob = await res.blob();
        formData.append("selfiePhoto", blob, "selfie.jpg");
      } else {
        formData.append("selfiePhoto", {
          uri,
          name: "selfie.jpg",
          type: "image/jpeg",
        } as any);
      }

      await verifySelfieApi(formData);

      // Validation succeeded
      setSelfieVerified(true);
      setSelfieUri(uri);
      setErrorKey(null);
      setErrorMessage(null);
      updateOnboardingProfileDraft({
        selfieVerified: true,
        selfieUri: uri,
      });
    } catch (err: any) {
      setSelfieVerified(false);
      setSelfieUri(null);
      const key = resolveVerificationErrorKey(
        err,
        "onboarding.steps.verification.invalidSelfie",
      );
      setErrorKey(key);
      setErrorMessage(t(key));
      triggerShake();
    } finally {
      setIsVerifyingSelfie(false);
    }
  };

  useEffect(() => {
    setLastActiveRoute("/(onboarding)/verification");

    const checkPendingResult = async () => {
      try {
        if (Platform.OS === "android") {
          const pending = await ImagePicker.getPendingResultAsync();
          const pendingAction = await getPendingVerificationAction();

          if (
            pending &&
            !("code" in pending) &&
            !pending.canceled &&
            pending.assets &&
            pending.assets.length > 0
          ) {
            const asset = pending.assets[0];
            if (pendingAction === "govId_upload") {
              processGovIdImage(asset.uri, "upload");
            } else if (pendingAction === "govId_camera") {
              processGovIdImage(asset.uri, "camera");
            } else if (pendingAction === "selfie") {
              processSelfieImage(asset.uri);
            }
          }
          await clearPendingVerificationAction();
        }
      } catch {
        // Ignore pending result errors
      }
    };

    checkPendingResult();
  }, []);

  const openPhotoPicker = async (callback: (uri?: string) => void) => {
    setErrorKey(null);
    setErrorMessage(null);
    // Web
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const input = document.createElement("input");

      input.type = "file";
      input.accept = "image/jpeg,image/png,image/webp,image/jpg";
      input.style.position = "fixed";
      input.style.top = "-9999px";
      input.style.left = "-9999px";

      document.body.appendChild(input);

      input.onchange = (e: any) => {
        const file = e.target?.files?.[0];

        // Only update when user actually selected an image
        if (file) {
          const uri = URL.createObjectURL(file);
          callback(uri);
        }

        if (document.body.contains(input)) {
          document.body.removeChild(input);
        }
      };

      input.click();
      return;
    }

    // Native
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setErrorKey('onboarding.steps.verification.mediaPermissionRequired');
        setErrorMessage(
          t('onboarding.steps.verification.mediaPermissionRequired'),
        );
        triggerShake();
        await clearPendingVerificationAction();
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        await clearPendingVerificationAction();
        return;
      }

      callback(result.assets[0].uri);
      await clearPendingVerificationAction();
    } catch {
      await clearPendingVerificationAction();
      return;
    }
  };

  const openCameraPicker = async (
    callback: (uri?: string) => void,
    isFrontCamera = false,
  ) => {
    setErrorKey(null);
    setErrorMessage(null);
    // Web
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const input = document.createElement("input");

      input.type = "file";
      input.accept = "image/jpeg,image/png,image/webp,image/jpg";
      input.setAttribute("capture", isFrontCamera ? "user" : "environment");
      input.style.position = "fixed";
      input.style.top = "-9999px";
      input.style.left = "-9999px";

      document.body.appendChild(input);

      input.onchange = (e: any) => {
        const file = e.target?.files?.[0];

        if (file) {
          const uri = URL.createObjectURL(file);
          callback(uri);
        }

        if (document.body.contains(input)) {
          document.body.removeChild(input);
        }
      };

      input.click();
      return;
    }

    // Native
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        setErrorKey('onboarding.steps.verification.cameraPermissionRequired');
        setErrorMessage(
          t('onboarding.steps.verification.cameraPermissionRequired'),
        );
        triggerShake();
        await clearPendingVerificationAction();
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        cameraType: isFrontCamera
          ? ImagePicker.CameraType.front
          : ImagePicker.CameraType.back,
        allowsEditing: true,
        aspect: isFrontCamera ? [1, 1] : [4, 3],
        quality: 0.85,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        await clearPendingVerificationAction();
        return;
      }

      callback(result.assets[0].uri);
      await clearPendingVerificationAction();
    } catch {
      await clearPendingVerificationAction();
      return;
    }
  };

  const handleSelectGovIdPhotos = async () => {
    setShowGovIdModal(false);
    await setPendingVerificationAction("govId_upload");

    openPhotoPicker((uri) => {
      if (uri) {
        processGovIdImage(uri, "upload");
      }
    });
  };

  const handleSelectGovIdCamera = async () => {
    setShowGovIdModal(false);
    await setPendingVerificationAction("govId_camera");

    openCameraPicker((uri) => {
      if (uri) {
        processGovIdImage(uri, "camera");
      }
    }, false);
  };

  const handleSelectSelfieCamera = async () => {
    setShowSelfieModal(false);

    if (Platform.OS === "web") {
      openCameraPicker((uri) => {
        if (uri) {
          processSelfieImage(uri);
        }
      }, true);
      return;
    }

    // Native: launch in-app front-camera-locked Live Oval Scanner (expo-camera)
    setShowLiveSelfieScanner(true);
  };

  const handleNext = async () => {
    const isGovIdMissing = !govIdUploaded || !govIdUri;
    const isSelfieMissing = !selfieVerified || !selfieUri;

    if (isGovIdMissing && isSelfieMissing) {
      setErrorKey("onboarding.steps.verification.bothRequired");
      setErrorMessage(t("onboarding.steps.verification.bothRequired"));
      triggerShake();
      return;
    }

    if (isGovIdMissing) {
      setErrorKey("onboarding.steps.verification.govIdRequired");
      setErrorMessage(t("onboarding.steps.verification.govIdRequired"));
      triggerShake();
      return;
    }

    if (isSelfieMissing) {
      setErrorKey("onboarding.steps.verification.selfieRequired");
      setErrorMessage(t("onboarding.steps.verification.selfieRequired"));
      triggerShake();
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorKey(null);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append("documentType", selectedDocType);

      if (Platform.OS === "web") {
        const docRes = await fetch(govIdUri);
        const docBlob = await docRes.blob();
        formData.append("documentPhoto", docBlob, "gov_id.jpg");

        const selfieRes = await fetch(selfieUri);
        const selfieBlob = await selfieRes.blob();
        formData.append("selfiePhoto", selfieBlob, "selfie.jpg");
      } else {
        formData.append("documentPhoto", {
          uri: govIdUri,
          name: "gov_id.jpg",
          type: "image/jpeg",
        } as any);
        formData.append("selfiePhoto", {
          uri: selfieUri,
          name: "selfie.jpg",
          type: "image/jpeg",
        } as any);
      }

      await submitKyc(formData);
      updateOnboardingProfileDraft({
        verificationDocType: selectedDocType,
        govIdUploaded,
        govIdUri,
        govIdMethod,
        selfieVerified,
        selfieUri,
      });
      setLastActiveRoute("/(onboarding)/photos");
      router.push("/(onboarding)/photos" as any);
    } catch (err: any) {
      console.warn("KYC submit error:", err);
      const key = resolveVerificationErrorKey(
        err,
        "onboarding.steps.verification.submitFailed",
      );
      setErrorKey(key);
      setErrorMessage(t(key));
      triggerShake();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    setLastActiveRoute("/(onboarding)/income");
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/income");
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.centerContainer}>
        <OnboardingHeader progress={0.6} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Title & Subtitle */}
          <Text style={[styles.title, { color: theme.text }]}>{t('onboarding.steps.verification.mainTitle')}</Text>

          <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
            {t('onboarding.steps.verification.mainSubtitle')}
          </Text>

          {/* Cards Container */}
          <View style={styles.cardsContainer}>
            {/* Government ID Item */}
            <TouchableOpacity
              style={styles.cardRow}
              onPress={() => setShowGovIdModal(true)}
              activeOpacity={0.7}
              disabled={isVerifyingGovId}
            >
              <View style={styles.iconContainer}>
                <GovernmentIdIcon size={46} color={isDark ? "#2DD4BF" : "#6B7280"} />
              </View>

              <View style={styles.cardTextContent}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{t('onboarding.steps.verification.govIdTitle')}</Text>

                <Text style={[styles.cardSubtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                  {isVerifyingGovId
                    ? t('onboarding.steps.verification.analyzingGovId')
                    : govIdUploaded
                      ? t('onboarding.steps.verification.governmentIdUploaded')
                      : t('onboarding.steps.verification.govIdPlaceholder')}
                </Text>
              </View>

              <View
                style={[
                  styles.actionCircle,
                  govIdUploaded && styles.actionCircleDone,
                ]}
              >
                {isVerifyingGovId ? (
                  <ActivityIndicator size="small" color="#000000" />
                ) : (
                  <Ionicons
                    name={govIdUploaded ? "checkmark" : "chevron-forward"}
                    size={18}
                    color={govIdUploaded ? "#FFFFFF" : "#000000"}
                  />
                )}
              </View>
            </TouchableOpacity>

            {/* Divider */}
            <View style={[styles.divider, { backgroundColor: isDark ? '#262A32' : '#E5E7EB' }]} />

            {/* Selfie Verification Item */}
            <TouchableOpacity
              style={styles.cardRow}
              onPress={() => setShowSelfieModal(true)}
              activeOpacity={0.7}
              disabled={isVerifyingSelfie}
            >
              <View style={styles.iconContainer}>
                <SelfieScanIcon size={46} color={isDark ? "#2DD4BF" : "#6B7280"} />
              </View>

              <View style={styles.cardTextContent}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{t('onboarding.steps.verification.selfieTitle')}</Text>

                <Text style={[styles.cardSubtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                  {isVerifyingSelfie
                    ? t('onboarding.steps.verification.analyzingSelfie')
                    : selfieVerified
                      ? t('onboarding.steps.verification.selfieUploaded')
                      : t('onboarding.steps.verification.selfiePlaceholder')}
                </Text>
              </View>

              <View
                style={[
                  styles.actionCircle,
                  selfieVerified && styles.actionCircleDone,
                ]}
              >
                {isVerifyingSelfie ? (
                  <ActivityIndicator size="small" color="#000000" />
                ) : (
                  <Ionicons
                    name={selfieVerified ? "checkmark" : "chevron-forward"}
                    size={18}
                    color={selfieVerified ? "#FFFFFF" : "#000000"}
                  />
                )}
              </View>
            </TouchableOpacity>
          </View>

          {/* Error Message Display */}
          {errorMessage && (
            <Animated.View
              style={[
                styles.errorContainer,
                { transform: [{ translateX: shakeAnim }] },
              ]}
            >
              <Ionicons
                name="alert-circle"
                size={18}
                color="#EF4444"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </Animated.View>
          )}

          {/* Security Notice Banner */}
          <View style={styles.securityRow}>
            <Ionicons name="lock-closed" size={16} color="#16A34A" />

            <Text style={styles.securityText}>
              {t('onboarding.steps.verification.securityNotice')}
            </Text>
          </View>
        </ScrollView>

        {/* Footer */}
        <OnboardingFooter
          showBack
          onBack={handleBack}
          onNext={handleNext}
          nextText={
            isSubmitting
              ? t('onboarding.steps.verification.submitting')
              : isVerifyingGovId || isVerifyingSelfie
                ? t('onboarding.steps.verification.verifying')
                : t('common.next')
          }
          disabled={isSubmitting || isVerifyingGovId || isVerifyingSelfie}
          nextButtonStyle={{
            backgroundColor:
              isVerificationComplete &&
                !isSubmitting &&
                !isVerifyingGovId &&
                !isVerifyingSelfie
                ? theme.primaryButton
                : "#BDFFF9",
          }}
        />
      </View>

      {/* Government ID Modal */}
      <Modal
        visible={showGovIdModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGovIdModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowGovIdModal(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={[styles.modalSheetContainer, { backgroundColor: isDark ? '#16191E' : '#FFFFFF' }]}>
                <View style={[styles.grabHandle, { backgroundColor: isDark ? '#262A32' : '#E5E7EB' }]} />

                <Text style={[styles.modalTitle, { color: theme.text }]}>{t('onboarding.steps.verification.selectGovId')}</Text>

                <Text style={[styles.modalSubtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                  {t('onboarding.steps.verification.selectGovIdSubtitle')}
                </Text>

                {/* Document Type Selector Chips */}
                <View style={styles.docTypeRow}>
                  {[
                    "Aadhaar Card",
                    "PAN Card",
                    "Passport",
                    "Driving License",
                  ].map((doc) => (
                    <TouchableOpacity
                      key={doc}
                      style={[
                        styles.docChip,
                        { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' },
                        selectedDocType === doc && [styles.docChipSelected, isDark && { backgroundColor: '#112926', borderColor: '#00E4E8' }],
                      ]}
                      onPress={() => {
                        setSelectedDocType(doc);
                        updateOnboardingProfileDraft({ verificationDocType: doc });
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.docChipText,
                          { color: isDark ? '#CBD5E1' : '#374151' },
                          selectedDocType === doc && styles.docChipTextSelected,
                        ]}
                      >
                        {doc}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.modalOptionsList}>
                  {/* Photos Option */}
                  <TouchableOpacity
                    style={[styles.modalOptionCard, { backgroundColor: isDark ? '#1E232B' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#F3F4F6' }]}
                    onPress={handleSelectGovIdPhotos}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalOptionIconCircle, isDark && { backgroundColor: '#112926' }]}>
                      <Ionicons
                        name="images-outline"
                        size={22}
                        color={isDark ? "#2DD4BF" : "#0F766E"}
                      />
                    </View>

                    <View style={styles.modalOptionTextWrap}>
                      <Text style={[styles.modalOptionTitle, { color: theme.text }]}>
                        {t('onboarding.steps.verification.uploadPhoto')}
                      </Text>

                      <Text style={[styles.modalOptionDesc, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                        {t('onboarding.steps.verification.uploadPhotoSubtitle')}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>

                  {/* Camera Option */}
                  <TouchableOpacity
                    style={[styles.modalOptionCard, { backgroundColor: isDark ? '#1E232B' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#F3F4F6' }]}
                    onPress={handleSelectGovIdCamera}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalOptionIconCircle, isDark && { backgroundColor: '#112926' }]}>
                      <Ionicons
                        name="camera-outline"
                        size={22}
                        color={isDark ? "#2DD4BF" : "#0F766E"}
                      />
                    </View>

                    <View style={styles.modalOptionTextWrap}>
                      <Text style={[styles.modalOptionTitle, { color: theme.text }]}>
                        {t('onboarding.steps.verification.takePhoto')}
                      </Text>

                      <Text style={[styles.modalOptionDesc, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                        {t('onboarding.steps.verification.takePhotoSubtitle')}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>

                {/* Cancel Button */}
                <TouchableOpacity
                  style={[styles.cancelButton, { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' }]}
                  onPress={() => setShowGovIdModal(false)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.cancelButtonText, { color: isDark ? '#CBD5E1' : '#374151' }]}>{t('common.cancel')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Selfie Verification Modal */}
      <Modal
        visible={showSelfieModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSelfieModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowSelfieModal(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={[styles.modalSheetContainer, { backgroundColor: isDark ? '#16191E' : '#FFFFFF' }]}>
                <View style={[styles.grabHandle, { backgroundColor: isDark ? '#262A32' : '#E5E7EB' }]} />

                <Text style={[styles.modalTitle, { color: theme.text }]}>{t('onboarding.steps.verification.selfieVerificationTitle')}</Text>

                <Text style={[styles.modalSubtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                  {t('onboarding.steps.verification.selfieVerificationSubtitle')}
                </Text>

                <View style={styles.modalOptionsList}>
                  {/* Camera Option */}
                  <TouchableOpacity
                    style={[styles.modalOptionCard, { backgroundColor: isDark ? '#1E232B' : '#F9FAFB', borderColor: isDark ? '#262A32' : '#F3F4F6' }]}
                    onPress={handleSelectSelfieCamera}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalOptionIconCircle, isDark && { backgroundColor: '#112926' }]}>
                      <Ionicons
                        name="camera-outline"
                        size={22}
                        color={isDark ? "#2DD4BF" : "#0F766E"}
                      />
                    </View>

                    <View style={styles.modalOptionTextWrap}>
                      <Text style={[styles.modalOptionTitle, { color: theme.text }]}>{t('onboarding.steps.verification.cameraOption')}</Text>

                      <Text style={[styles.modalOptionDesc, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                        {t('onboarding.steps.verification.cameraOptionSubtitle')}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>

                {/* Cancel Button */}
                <TouchableOpacity
                  style={[styles.cancelButton, { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' }]}
                  onPress={() => setShowSelfieModal(false)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.cancelButtonText, { color: isDark ? '#CBD5E1' : '#374151' }]}>{t('common.cancel')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* In-App Live Selfie Oval Scanner (Front Camera Locked) */}
      <LiveSelfieScannerModal
        visible={showLiveSelfieScanner}
        onClose={() => setShowLiveSelfieScanner(false)}
        onCapture={(uri) => {
          void processSelfieImage(uri);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
  },

  centerContainer: {
    flex: 1,
    width: "100%",
    maxWidth: 480,
  },

  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 6,
    textAlign: "center",
    fontFamily: "DM_Sans_700Bold",
  },

  subtitle: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 36,
    lineHeight: 18,
    paddingHorizontal: 12,
    fontFamily: "DM_Sans_400Regular",
  },

  cardsContainer: {
    width: "100%",
    marginBottom: 24,
  },

  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },

  iconContainer: {
    width: 52,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },

  cardTextContent: {
    flex: 1,
    paddingRight: 8,
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 3,
    fontFamily: "DM_Sans_700Bold",
  },

  cardSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    lineHeight: 16,
    fontFamily: "DM_Sans_400Regular",
  },

  actionCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#00E4E8",
    alignItems: "center",
    justifyContent: "center",
  },

  actionCircleDone: {
    backgroundColor: "#00E4E8",
  },

  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 12,
    width: "100%",
  },

  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    marginTop: 8,
  },

  securityText: {
    fontSize: 12,
    color: "#16A34A",
    fontWeight: "500",
    fontFamily: "DM_Sans_500Medium",
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  modalSheetContainer: {
    width: "100%",
    maxWidth: 500,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },

  grabHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E5E7EB",
    alignSelf: "center",
    marginBottom: 16,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
    fontFamily: "DM_Sans_700Bold",
  },

  modalSubtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 20,
    fontFamily: "DM_Sans_400Regular",
  },

  modalOptionsList: {
    gap: 12,
    marginBottom: 16,
  },

  modalOptionCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  modalOptionIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#E6FFFA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },

  modalOptionTextWrap: {
    flex: 1,
  },

  modalOptionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
    fontFamily: "DM_Sans_700Bold",
  },

  modalOptionDesc: {
    fontSize: 12,
    color: "#6B7280",
    fontFamily: "DM_Sans_400Regular",
  },

  cancelButton: {
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },

  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    fontFamily: "DM_Sans_500Medium",
  },

  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    width: "100%",
  },

  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#B91C1C",
    fontWeight: "500",
    fontFamily: "DM_Sans_500Medium",
  },

  docTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },

  docChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  docChipSelected: {
    backgroundColor: "#0F766E",
    borderColor: "#0F766E",
  },

  docChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4B5563",
    fontFamily: "DM_Sans_500Medium",
  },

  docChipTextSelected: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
});
