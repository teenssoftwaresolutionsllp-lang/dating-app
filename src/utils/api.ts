import Constants from "expo-constants";
import { Platform } from "react-native";
import { router } from "expo-router";
import { authStorage } from "@/services/authStorage";
import { getLastRegisteredPushToken } from "@/services/notificationService";
import { completeSignOutAndResetToLogin } from "@/utils/sessionNavigation";
import { resetOnboardingDrafts } from "@/constants/userProfile";
import { syncAndStoreUserProfile } from "@/services/profileApi";
import {
  getAccessToken,
  getRefreshToken,
  setUserLoggedIn,
  updateAuthTokens,
} from "./authPersistence";
import { classifyError } from "./errorHandler";
import { getOrCreateDeviceId } from "./deviceId";
import { setOtpCooldown } from "./otpCooldown";

export const getBaseUrl = (): string => {
  // Always prefer an explicitly configured deployed/local backend URL.
  if (process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim().length > 0) {
    return process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, "");
  }

  // Explicit app.json extra config
  const extraUrl = Constants.expoConfig?.extra?.apiUrl;
  if (extraUrl && typeof extraUrl === "string" && extraUrl.trim().length > 0) {
    return extraUrl.trim().replace(/\/+$/, "");
  }

  // Expo web development should use the locally running backend only when no URL is configured.
  if (__DEV__ && Platform.OS === "web") {
    return "http://localhost:5000";
  }

  // In Expo Go development, use the active Metro host only when no URL is configured.
  if (__DEV__ && (Platform.OS === "android" || Platform.OS === "ios")) {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
      (Constants as any).manifest?.debuggerHost;
    if (hostUri && !hostUri.includes("expo.dev") && !hostUri.includes("exp.host")) {
      const ip = hostUri.split(":")[0];
      if (ip && ip !== "localhost" && ip !== "127.0.0.1") {
        return `http://${ip}:5000`;
      }
    }
  }

  // On Web, standard localhost
  if (Platform.OS === "web") {
    return "http://localhost:5000";
  }

  // 4. Dynamic Expo host IP detection (Expo Go development only)
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;
  if (hostUri && !hostUri.includes("expo.dev") && !hostUri.includes("exp.host")) {
    const ip = hostUri.split(":")[0];
    if (ip && ip !== "localhost" && ip !== "127.0.0.1") {
      return `http://${ip}:5000`;
    }
  }

  // 5. Default physical device fallback
  return "http://192.168.1.24:5000";
};

function extractErrorMessage(errData: any, fallbackMessage: string): string {
  if (!errData) return fallbackMessage;

  if (errData.errors?.fieldErrors) {
    const fieldErrors = errData.errors.fieldErrors;
    const firstKey = Object.keys(fieldErrors)[0];
    if (
      firstKey &&
      Array.isArray(fieldErrors[firstKey]) &&
      fieldErrors[firstKey].length > 0
    ) {
      return fieldErrors[firstKey][0];
    }
  }

  if (
    Array.isArray(errData.errors?.formErrors) &&
    errData.errors.formErrors.length > 0
  ) {
    return errData.errors.formErrors[0];
  }

  if (
    typeof errData.message === "string" &&
    errData.message.trim().length > 0
  ) {
    return errData.message;
  }

  if (
    typeof errData.error === "string" &&
    errData.error.trim().length > 0
  ) {
    return errData.error;
  }

  if (
    typeof errData.data?.message === "string" &&
    errData.data.message.trim().length > 0
  ) {
    return errData.data.message;
  }

  return fallbackMessage;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const deviceId = await getOrCreateDeviceId();

  const headers: Record<string, string> = {
    "x-client-platform": "react-native",
    "x-device-id": deviceId,
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const resolvedToken = token || (await getAccessToken());
  if (resolvedToken) {
    headers["Authorization"] = `Bearer ${resolvedToken}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (fetchErr: any) {
    if (__DEV__) {
      console.error(`[API Error] Failed to connect to ${url}:`, fetchErr);
    }
    const classified = classifyError(fetchErr);
    throw new Error(classified.userMessage);
  }

  let json: any;
  try {
    json = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`Server returned error status ${response.status}`);
    }
    return {} as T;
  }

  if (!response.ok || json.success === false) {
    const rawMessage = extractErrorMessage(
      json,
      `Request failed with status ${response.status}`,
    );
    const remainingSeconds =
      typeof json?.errors?.remainingSeconds === "number"
        ? json.errors.remainingSeconds
        : typeof json?.errors?.retryAfterSeconds === "number"
          ? json.errors.retryAfterSeconds
          : undefined;
    const remainingAttempts =
      typeof json?.errors?.remainingAttempts === "number"
        ? json.errors.remainingAttempts
        : undefined;
    const classified = classifyError({
      message: rawMessage,
      status: response.status,
      remainingSeconds,
    });
    const error: any = new Error(classified.userMessage);
    const backendCode =
      json?.code || json?.error?.code || json?.data?.code;
    if (backendCode) {
      error.code = backendCode;
    }
    if (remainingSeconds !== undefined) {
      error.remainingSeconds = remainingSeconds;
    }
    if (remainingAttempts !== undefined) {
      error.remainingAttempts = remainingAttempts;
    }
    error.rawMessage = rawMessage;
    error.status = response.status;
    error.data = json;
    throw error;
  }

  return json;
}

export interface SendOtpResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    phone: string;
    countryCode: string;
    purpose: string;
    expiresIn: number;
    resendCooldown: number;
    devOtp?: string;
  };
}

export interface VerifyOtpResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    isNewUser: boolean;
    user: any;
    tokens: {
      accessToken: string;
      refreshToken?: string;
      expiresIn?: string;
      refreshExpiresIn?: string;
    };
  };
}

export interface ResendOtpResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    phone: string;
    countryCode: string;
    purpose: string;
    expiresIn: number;
    resendCooldown: number;
    devOtp?: string;
  };
}

export interface RefreshTokenResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    tokens: {
      accessToken: string;
      refreshToken?: string;
      expiresIn?: string;
      refreshExpiresIn?: string;
    };
  };
}

export interface LogoutResponse {
  success: boolean;
  statusCode: number;
  message: string;
}

/**
 * POST /api/v1/auth/send-otp
 */
export async function sendOtp(
  phone: string,
  countryCode: string = "+91",
  preferredLanguage?: string,
): Promise<SendOtpResponse> {
  const cleanedPhone = phone.replace(/\D/g, "");
  const res = await apiRequest<SendOtpResponse>("/api/v1/auth/send-otp", {
    method: "POST",
    body: JSON.stringify({ phone: cleanedPhone, countryCode, preferredLanguage }),
  });
  setOtpCooldown(cleanedPhone, res.data?.resendCooldown ?? 30);
  return res;
}

/**
 * POST /api/v1/auth/resend-otp
 */
export async function resendOtp(
  phone: string,
  countryCode: string = "+91",
  preferredLanguage?: string,
): Promise<ResendOtpResponse> {
  const cleanedPhone = phone.replace(/\D/g, "");
  const res = await apiRequest<ResendOtpResponse>("/api/v1/auth/resend-otp", {
    method: "POST",
    body: JSON.stringify({ phone: cleanedPhone, countryCode, preferredLanguage }),
  });
  setOtpCooldown(cleanedPhone, res.data?.resendCooldown ?? 30);
  return res;
}

/**
 * POST /api/v1/auth/verify-otp
 */
export async function verifyOtp(
  phone: string,
  otp: string,
  countryCode: string = "+91",
  preferredLanguage?: string,
): Promise<VerifyOtpResponse> {
  const cleanedPhone = phone.replace(/\D/g, "");
  const cleanedOtp = otp.trim();

  const response = await apiRequest<VerifyOtpResponse>(
    "/api/v1/auth/verify-otp",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-platform": "react-native",
      },
      body: JSON.stringify({
        phone: cleanedPhone,
        countryCode,
        otp: cleanedOtp,
        preferredLanguage,
      }),
    },
  );

  const tokens = response.data?.tokens;
  if (tokens?.accessToken) {
    if (response.data?.isNewUser) {
      resetOnboardingDrafts();
    }
    await setUserLoggedIn(true, {
      phoneNumber: cleanedPhone,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: response.data?.user,
      isOnboardingCompleted: !response.data?.isNewUser,
    });

    if (!response.data?.isNewUser) {
      try {
        await syncAndStoreUserProfile();
      } catch (e) {
        console.warn("Profile pre-sync on login warning:", e);
      }
    }
  }

  return response;
}

/**
 * POST /api/v1/auth/language
 */
export async function updateUserLanguage(language: string): Promise<any> {
  return apiRequest("/api/v1/auth/language", {
    method: "POST",
    body: JSON.stringify({ language }),
  });
}

/**
 * POST /api/v1/auth/refresh-token
 */
export async function refreshToken(): Promise<string> {
  const storedRefreshToken = await getRefreshToken();
  if (!storedRefreshToken) {
    await completeSignOutAndResetToLogin();
    throw new Error("No refresh token available");
  }

  try {
    const response = await apiRequest<RefreshTokenResponse>(
      "/api/v1/auth/refresh-token",
      {
        method: "POST",
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
      },
    );

    const tokens = response.data?.tokens;
    if (!tokens?.accessToken) {
      throw new Error("Invalid token refresh response");
    }

    await updateAuthTokens({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken || storedRefreshToken,
    });

    return tokens.accessToken;
  } catch (error: any) {
    await completeSignOutAndResetToLogin();
    throw error;
  }
}

/**
 * POST /api/v1/auth/logout
 */
export async function logout(): Promise<void> {
  const storedRefreshToken = await getRefreshToken();
  const storedAccessToken = await getAccessToken();
  const pushToken = getLastRegisteredPushToken();

  try {
    await apiRequest<LogoutResponse>(
      "/api/v1/auth/logout",
      {
        method: "POST",
        body: JSON.stringify({
          refreshToken: storedRefreshToken || "",
          ...(pushToken ? { pushToken } : {}),
        }),
      },
      storedAccessToken,
    );
  } catch {
    // Network or server error on logout - continue to clear local auth
  } finally {
    await authStorage.clearAuth();
  }
}
