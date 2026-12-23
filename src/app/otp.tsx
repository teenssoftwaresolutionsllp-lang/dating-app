import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  LegalFooter,
  PrimaryButton,
  RelationshipArtwork,
} from "@/components/onboarding";
import { useTheme } from "@/hooks/use-theme";
import { resendOtp, verifyOtp, updateUserLanguage } from "@/utils/api";
import { setOtpCooldown } from "@/utils/otpCooldown";
import { getAuthState, setUserLoggedIn } from "@/utils/authPersistence";
import { registerForPushNotifications } from "@/services/notificationService";
import { classifyError } from "@/utils/errorHandler";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/context/LanguageContext";
import { getLocalizedErrorMessage } from "@/utils/localizationHelpers";
import { getOnboardingStatus } from "@/services/profileApi";
import { resolveOnboardingRoute } from "@/utils/onboardingRoute";
import { useNavigationSubmitLock } from "@/utils/navigationGuard";
import { LegalPolicyModal, type LegalPolicyTab } from "@/components/LegalPolicyModal";

const OTP_LENGTH = 4;
const RESEND_SECONDS = 30;

export default function OtpScreen() {
  const { t } = useTranslation();
  const { language, changeLanguage } = useLanguage();
  const { phone, remainingCooldown } = useLocalSearchParams<{
    phone?: string;
    remainingCooldown?: string;
  }>();
  const initialCooldown = (() => {
    const parsed = Number(remainingCooldown);
    return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : RESEND_SECONDS;
  })();
  const [code, setCode] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [seconds, setSeconds] = useState(initialCooldown);

  useEffect(() => {
    const parsed = Number(remainingCooldown);
    if (Number.isFinite(parsed) && parsed > 0) {
      setSeconds(Math.ceil(parsed));
    }
  }, [phone, remainingCooldown]);
  const [error, setError] = useState("");
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const navLock = useNavigationSubmitLock();
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const inputs = useRef<(TextInput | null)[]>([]);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme.text.toLowerCase() === "#ffffff";
  const complete = code.every(Boolean);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalPolicyTab | null>(null);
  const canVerify = complete && agreedToTerms;
  const LEGAL_LINK_TOKEN = "__LEGAL_LINK__";
  const AGREEMENT_LINK_LABEL = "Terms & Privacy Policy";
  const rawAgreementSentence = t("auth.otp.agreeSentence", {
    link: LEGAL_LINK_TOKEN,
    defaultValue: `I agree to the ${LEGAL_LINK_TOKEN}`,
  });
  const tokenIdx = rawAgreementSentence.indexOf(LEGAL_LINK_TOKEN);
  const agreeBefore =
    tokenIdx >= 0 ? rawAgreementSentence.slice(0, tokenIdx) : "I agree to the ";
  const agreeAfter =
    tokenIdx >= 0
      ? rawAgreementSentence.slice(tokenIdx + LEGAL_LINK_TOKEN.length)
      : "";
  const agreementAccessibilityLabel = `${agreeBefore}${AGREEMENT_LINK_LABEL}${agreeAfter}`;
  const [initialHeight] = useState(() => Dimensions.get("window").height);
  const [shakeAnim] = useState(() => new Animated.Value(0));

  const scrollToInput = () => {
    const scrollY = Math.round(initialHeight * 0.28);
    scrollViewRef.current?.scrollTo({ y: scrollY, animated: true });
  };

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const height = e?.endCoordinates?.height || 0;
      setKeyboardHeight(height);
      setIsKeyboardVisible(true);
      scrollToInput();
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      setIsKeyboardVisible(false);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [initialHeight]);

  const handleInputFocus = (index: number) => {
    setFocusedIndex(index);
    requestAnimationFrame(scrollToInput);
    setTimeout(scrollToInput, 100);
  };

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
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 3,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  };

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setInterval(
      () => setSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [seconds]);

  const updateCode = (value: string, index: number) => {
    const digits = value.replace(/\D/g, "");
    if (error) setError("");

    if (!digits) {
      setCode((current) =>
        current.map((digit, position) => (position === index ? "" : digit)),
      );
      return;
    }

    // Full OTP auto-filled or pasted into any box
    if (digits.length >= OTP_LENGTH) {
      const full = digits.slice(0, OTP_LENGTH).split("");
      setCode(full);
      Keyboard.dismiss();
      return;
    }

    const next = [...code];

    // Replacing a digit in an already filled box
    if (digits.length > 1 && code[index]) {
      const currentVal = code[index];
      let newChar = digits.replace(currentVal, '').slice(-1);
      if (!newChar) {
        newChar = digits.slice(-1);
      }
      next[index] = newChar;
      setCode(next);
      const nextIndex = Math.min(index + 1, OTP_LENGTH - 1);
      inputs.current[nextIndex]?.focus();
      if (next.every(Boolean)) {
        Keyboard.dismiss();
      }
      return;
    }

    // Standard digit entry
    digits
      .slice(0, OTP_LENGTH - index)
      .split("")
      .forEach((digit, offset) => {
        if (index + offset < OTP_LENGTH) {
          next[index + offset] = digit;
        }
      });
    setCode(next);

    if (next.every(Boolean)) {
      Keyboard.dismiss();
    } else {
      const nextIndex = Math.min(index + digits.length, OTP_LENGTH - 1);
      inputs.current[nextIndex]?.focus();
    }
  };

  const handleKeyPress = (
    event: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number,
  ) => {
    if (event.nativeEvent.key !== "Backspace") return;
    if (code[index]) {
      setCode((current) =>
        current.map((digit, position) => (position === index ? "" : digit)),
      );
    } else if (index > 0) {
      setCode((current) =>
        current.map((digit, position) => (position === index - 1 ? "" : digit)),
      );
      inputs.current[index - 1]?.focus();
    }
  };

  const resend = async () => {
    if (seconds > 0) return;
    setCode(Array(OTP_LENGTH).fill(""));
    setSeconds(RESEND_SECONDS);
    setError("");
    requestAnimationFrame(() => inputs.current[0]?.focus());

    const digits = phone ? phone.replace(/\D/g, "") : "";
    if (!digits) {
      setError(t("auth.otp.missingPhone"));
      triggerShake();
      return;
    }

    try {
      const res = await resendOtp(digits, "+91", language);
      if (res.data?.resendCooldown) {
        setSeconds(res.data.resendCooldown);
      }
    } catch (err: any) {
      if (typeof err?.remainingSeconds === "number" && err.remainingSeconds > 0) {
        setSeconds(err.remainingSeconds);
        setOtpCooldown(digits, err.remainingSeconds);
      }
      setError(getLocalizedErrorMessage(err, t));
      triggerShake();
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/login");
  };

  const handleVerify = async () => {
    if (isVerifying) return;
    if (!complete) {
      setError(t("auth.otp.invalidOtp"));
      triggerShake();
      return;
    }
    if (!agreedToTerms) {
      setError(t("auth.otp.termsRequired"));
      triggerShake();
      return;
    }
    if (!navLock.tryAcquire()) return;
    setError("");
    setIsVerifying(true);

    const digits = phone ? phone.replace(/\D/g, "") : "";
    const enteredOtp = code.join("");
    let didNavigate = false;

    try {
      const response = await verifyOtp(digits, enteredOtp, "+91", language);
      void registerForPushNotifications();
      const userLang = response.data?.user?.preferredLanguage;
      const activeLanguage =
        (language === 'te' || language === 'hi')
          ? language
          : (userLang === 'te' || userLang === 'hi' ? userLang : 'en');
      await changeLanguage(activeLanguage, true);

      let nextRoute = response.data.isNewUser
        ? "/(onboarding)/set-profile"
        : "/(tab)/matches";

      if (!response.data.isNewUser) {
        try {
          const status = await getOnboardingStatus();
          if (status && !status.completed) {
            nextRoute = resolveOnboardingRoute(status.onboardingStep);
          }
        } catch {
          // fallback
        }
      }

      try {
        if (router.canDismiss()) {
          router.dismissAll();
        }
      } catch {
        // Ignore when already at stack root
      }
      router.replace(nextRoute as any);
      didNavigate = true;
    } catch (err: any) {
      setError(getLocalizedErrorMessage(err, t));
      triggerShake();
    } finally {
      setIsVerifying(false);
      if (didNavigate) {
        navLock.releaseAfterTransition();
      } else {
        navLock.releaseImmediately();
      }
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Pressable
        onPress={handleBack}
        accessibilityRole="button"
        accessibilityLabel={t("common.goBack")}
        hitSlop={8}
        style={[
          styles.backButton,
          { top: Math.max(insets.top, 16) + 4, left: 16 },
        ]}
      >
        <Ionicons name="chevron-back-outline" size={24} color="#FFFFFF" />
      </Pressable>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardContainer}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[
            styles.scrollContent,
            isKeyboardVisible && { paddingBottom: Math.max(keyboardHeight, 160) },
          ]}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={isKeyboardVisible || Platform.OS === "web"}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.responsiveWrapper, { minHeight: initialHeight }]}>
            <RelationshipArtwork variant="otp" />

            <SafeAreaView
              style={styles.contentSafeArea}
              edges={["bottom", "left", "right"]}
            >
              <View style={styles.content}>
                <View style={styles.formTopSection}>
                  <View style={styles.headingRow}>
                    <Text style={[styles.heading, { color: theme.text }]}>
                      {t("auth.otp.heading")}
                    </Text>
                    <Pressable
                      onPress={resend}
                      disabled={seconds > 0}
                      accessibilityRole="button"
                      accessibilityLabel={t("auth.otp.resendOtp")}
                      style={seconds === 0 ? styles.webPointer : undefined}
                    >
                      <Text
                        style={[
                          styles.resend,
                          { color: isDark ? "#538DFF" : "#1769FF" },
                          seconds > 0 && styles.disabled,
                        ]}
                      >
                        {seconds > 0
                          ? t("auth.otp.resendIn", { seconds: String(seconds).padStart(2, "0") })
                          : t("auth.otp.resendOtp")}
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.otpRow}>
                    {code.map((digit, index) => (
                      <TextInput
                        key={index}
                        ref={(input) => {
                          inputs.current[index] = input;
                        }}
                        value={digit}
                        onChangeText={(value) => updateCode(value, index)}
                        onKeyPress={(event) => handleKeyPress(event, index)}
                        onFocus={() => handleInputFocus(index)}
                        onBlur={() => setFocusedIndex(null)}
                        selectionColor="#00E4E8"
                        cursorColor="#00E4E8"
                        keyboardType="number-pad"
                        inputMode="numeric"
                        textContentType="oneTimeCode"
                        autoComplete="sms-otp"
                        maxLength={OTP_LENGTH}
                        selectTextOnFocus
                        autoCorrect={false}
                        allowFontScaling={false}
                        style={[
                          styles.otpInput,
                          {
                            color: theme.text,
                            borderColor: error
                              ? "#FF3B30"
                              : focusedIndex === index
                                ? "#00E4E8"
                                : theme.border,
                            backgroundColor: isDark
                              ? theme.backgroundElement
                              : "#FFFFFF",
                          },
                          Platform.OS === "web" &&
                          ({ outlineStyle: "none" } as any),
                        ]}
                        textAlign="center"
                        accessibilityLabel={`OTP digit ${index + 1}`}
                      />
                    ))}
                  </View>

                  <View style={styles.sentContainer}>
                    <View style={styles.sentRow}>
                      <Text style={[styles.sent, { color: theme.textSecondary }]}>
                        {t("auth.otp.sentTo", { phone: phone || "00000 00000" })}
                      </Text>
                      <Pressable
                        onPress={handleBack}
                        accessibilityRole="button"
                        accessibilityLabel="Edit phone number"
                        hitSlop={8}
                        style={[
                          styles.editButton,
                          Platform.OS === "web" && ({ cursor: "pointer" } as any),
                        ]}
                      >
                        <Ionicons
                          name="pencil"
                          size={14}
                          color={theme.textSecondary}
                        />
                      </Pressable>
                    </View>

                    {!!error && (
                      <Animated.View
                        style={[
                          styles.errorWrapper,
                          { transform: [{ translateX: shakeAnim }] },
                        ]}
                      >
                        <Text style={styles.errorText}>{error}</Text>
                      </Animated.View>
                    )}
                  </View>

                  <View
                    style={[
                      styles.agreementRow,
                      { marginTop: error ? 42 : 24 },
                    ]}
                  >
                    <Pressable
                      onPress={() => {
                        const next = !agreedToTerms;
                        setAgreedToTerms(next);
                        if (next && error === t("auth.otp.termsRequired")) {
                          setError("");
                        }
                      }}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: agreedToTerms }}
                      accessibilityLabel={agreementAccessibilityLabel}
                      hitSlop={8}
                      style={[
                        styles.checkbox,
                        {
                          borderColor:
                            error === t("auth.otp.termsRequired")
                              ? "#FF3B30"
                              : agreedToTerms
                                ? theme.primaryButton
                                : theme.border,
                          backgroundColor: agreedToTerms
                            ? theme.primaryButton
                            : isDark
                              ? theme.backgroundElement
                              : "#FFFFFF",
                        },
                        Platform.OS === "web" &&
                        ({ cursor: "pointer" } as any),
                      ]}
                    >
                      {agreedToTerms && (
                        <Ionicons
                          name="checkmark"
                          size={14}
                          color="#000000"
                        />
                      )}
                    </Pressable>

                    <Text
                      style={[
                        styles.agreementText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {agreeBefore || null}
                      <Text
                        onPress={() => setLegalModalTab("terms")}
                        style={[
                          styles.agreementLink,
                          { color: isDark ? "#2DD4BF" : "#0D7A74" },
                        ]}
                      >
                        {AGREEMENT_LINK_LABEL}
                      </Text>
                      {agreeAfter || null}
                    </Text>
                  </View>
                </View>

                <View style={styles.bottomButtonSection}>
                  <PrimaryButton
                    onPress={handleVerify}
                    style={[
                      styles.verifyButton,
                      {
                        backgroundColor: canVerify
                          ? theme.primaryButton
                          : "#BDFFF9",
                      },
                    ]}
                  >
                    {t("auth.otp.verifyButton")}
                  </PrimaryButton>
                  <LegalFooter />
                </View>
              </View>
            </SafeAreaView>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <LegalPolicyModal
        visible={legalModalTab !== null}
        activeTab={legalModalTab ?? "terms"}
        onSelectTab={setLegalModalTab}
        onClose={() => setLegalModalTab(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: "100%" },
  keyboardContainer: {
    flex: 1,
    width: "100%",
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  responsiveWrapper: {
    width: "100%",
    maxWidth: 480,
    flex: 1,
    justifyContent: "space-between",
  },
  backButton: {
    position: "absolute",
    zIndex: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },
  contentSafeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
    justifyContent: "space-between",
  },
  formTopSection: {
    width: "100%",
  },
  headingRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  heading: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 14,
  },
  resend: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 12,
  },
  disabled: {
    opacity: 0.65,
  },
  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 26,
  },
  webPointer:
    Platform.OS === "web" ? ({ cursor: "pointer" } as any) : undefined,
  otpInput: {
    width: 58,
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    fontFamily: "DM_Sans_500Medium",
    fontSize: 20,
    textAlign: "center",
    padding: 0,
    paddingVertical: 0,
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  sentContainer: {
    width: "100%",
    marginTop: 16,
    position: "relative",
  },
  sentRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  sent: {
    flex: 1,
    fontFamily: "DM_Sans_400Regular",
    fontSize: 12,
  },
  editButton: {
    padding: 4,
    marginLeft: 2,
  },
  errorWrapper: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
  },
  errorText: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 12,
    color: "#FF3B30",
    marginTop: 6,
    marginLeft: 2,
  },
  agreementRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  agreementText: {
    flex: 1,
    fontFamily: "DM_Sans_400Regular",
    fontSize: 12.5,
    lineHeight: 18,
  },
  agreementLink: {
    fontFamily: "DM_Sans_500Medium",
    textDecorationLine: "underline",
  },
  bottomButtonSection: {
    width: "100%",
    paddingBottom: 8,
  },
  verifyButton: {
    marginBottom: 16,
  },
});
