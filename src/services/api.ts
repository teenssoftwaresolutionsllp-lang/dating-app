import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { authStorage } from './authStorage';
import { getLocalizedErrorMessage } from '@/utils/localizationHelpers';
import { classifyError } from '@/utils/errorHandler';
import { getOrCreateDeviceId } from '@/utils/deviceId';

export const getBaseUrl = (): string => {
  // Always prefer an explicitly configured deployed/local backend URL.
  if (process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim().length > 0) {
    return process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, '');
  }

  // Explicit app.json extra config
  const extraUrl = Constants.expoConfig?.extra?.apiUrl;
  if (extraUrl && typeof extraUrl === 'string' && extraUrl.trim().length > 0) {
    return extraUrl.trim().replace(/\/+$/, '');
  }

  // Expo web development should use the locally running backend only when no URL is configured.
  if (__DEV__ && Platform.OS === 'web') {
    return 'http://localhost:5000';
  }

  // In Expo Go development, use the active Metro host only when no URL is configured.
  if (__DEV__ && (Platform.OS === 'android' || Platform.OS === 'ios')) {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
      (Constants as any).manifest?.debuggerHost;

    if (hostUri && !hostUri.includes('expo.dev') && !hostUri.includes('exp.host')) {
      const ip = hostUri.split(':')[0];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
        return `http://${ip}:5000`;
      }
    }
  }

  // On Web, standard localhost
  if (Platform.OS === 'web') {
    return 'http://localhost:5000';
  }

  // 4. Dynamic Expo host IP detection (Expo Go development only)
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;

  if (hostUri && !hostUri.includes('expo.dev') && !hostUri.includes('exp.host')) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:5000`;
    }
  }

  // 5. Default physical device fallback
  return 'http://192.168.1.24:5000';
};

export const API_BASE_URL = getBaseUrl();

export const formatApiImageUrl = (url?: string | null): string => {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('file:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  const base = getBaseUrl();
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};

let refreshTokenPromise: Promise<string | null> | null = null;

/**
 * Deduplicated token refresher that requests a fresh access token using the stored refresh token.
 */
async function tryRefreshToken(): Promise<string | null> {
  if (refreshTokenPromise) {
    return refreshTokenPromise;
  }

  refreshTokenPromise = (async () => {
    try {
      const refreshToken = await authStorage.getRefreshToken();
      if (!refreshToken) {
        return null;
      }

      const baseUrl = getBaseUrl();
      const res = await fetch(`${baseUrl}/api/v1/auth/refresh-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-platform': 'react-native',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        return null;
      }

      const data = await res.json();
      const newTokens = data?.data?.tokens || data?.tokens;
      if (newTokens?.accessToken) {
        await authStorage.setTokens(newTokens.accessToken, newTokens.refreshToken);
        return newTokens.accessToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshTokenPromise = null;
    }
  })();

  return refreshTokenPromise;
}

export async function uploadFormData<T>(
  path: string,
  formData: FormData,
  isRetry = false,
  method = 'POST',
): Promise<T> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const [token, deviceId] = await Promise.all([
    authStorage.getToken(),
    getOrCreateDeviceId(),
  ]);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);

    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    xhr.setRequestHeader('x-client-platform', 'react-native');
    xhr.setRequestHeader('x-device-id', deviceId);
    xhr.setRequestHeader('ngrok-skip-browser-warning', 'true');
    xhr.setRequestHeader('Bypass-Tunnel-Reminder', 'true');

    xhr.onload = async () => {
      let payload: any = {};
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = {};
      }

      // Check if access token expired and can be refreshed
      const isAuthError =
        xhr.status === 401 ||
        (payload?.message &&
          payload.message.toLowerCase().includes('token') &&
          payload.message.toLowerCase().includes('expire'));

      if (isAuthError && !isRetry) {
        const refreshedToken = await tryRefreshToken();
        if (refreshedToken) {
          try {
            const retryResult = await uploadFormData<T>(
              path,
              formData,
              true,
              method,
            );
            resolve(retryResult);
            return;
          } catch (retryErr) {
            reject(retryErr);
            return;
          }
        }
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload.success !== false) {
        resolve((payload.data ?? payload) as T);
      } else {
        const rawMsg =
          payload?.message || `Upload failed with status ${xhr.status}`;
        const errorMsg = getLocalizedErrorMessage(payload?.message ? payload : rawMsg);
        const err: any = new Error(errorMsg);
        err.rawMessage = rawMsg;
        if (payload?.code) err.code = payload.code;
        err.status = xhr.status;
        reject(err);
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network request failed during file upload. Please check your connection.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Upload timed out. Please try again.'));
    };

    xhr.timeout = 60000;
    xhr.send(formData);
  });
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  isRetry = false,
): Promise<T> {
  const isFormData =
    options.body instanceof FormData ||
    (Boolean(options.body) && typeof (options.body as any).append === 'function') ||
    (options.body as any)?.constructor?.name === 'FormData';

  if (isFormData) {
    return uploadFormData<T>(
      path,
      options.body as FormData,
      isRetry,
      (options.method || 'POST').toUpperCase(),
    );
  }

  const deviceId = await getOrCreateDeviceId();
  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-client-platform': 'react-native',
    'x-device-id': deviceId,
    'ngrok-skip-browser-warning': 'true',
    'Bypass-Tunnel-Reminder': 'true',
  };

  // Copy any custom options headers
  if (options.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((val, key) => {
        requestHeaders[key] = val;
      });
    } else if (typeof options.headers === 'object') {
      for (const [k, v] of Object.entries(options.headers)) {
        requestHeaders[k] = String(v);
      }
    }
  }

  // Attach auth token if available
  const token = await authStorage.getToken();
  if (token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }

  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers: requestHeaders,
    });
  } catch (fetchErr: any) {
    if (__DEV__) {
      console.warn(`[API Network Error] ${path}:`, fetchErr);
    }
    const classified = classifyError(fetchErr);
    throw new Error(classified.userMessage);
  }

  let payload: any = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  // If token expired, attempt automatic refresh & transparent retry once
  const isAuthError =
    response.status === 401 ||
    (payload?.message &&
      payload.message.toLowerCase().includes('token') &&
      payload.message.toLowerCase().includes('expire'));

  if (isAuthError && !isRetry) {
    const refreshedToken = await tryRefreshToken();
    if (refreshedToken) {
      return apiRequest<T>(path, options, true);
    }
  }

  if (!response.ok || payload.success === false) {
    const errorMsg = payload?.message || `Request failed with status ${response.status}`;
    const remainingSeconds =
      typeof payload?.errors?.remainingSeconds === 'number'
        ? payload.errors.remainingSeconds
        : typeof payload?.errors?.retryAfterSeconds === 'number'
          ? payload.errors.retryAfterSeconds
          : undefined;
    const remainingAttempts =
      typeof payload?.errors?.remainingAttempts === 'number'
        ? payload.errors.remainingAttempts
        : undefined;
    const classified = classifyError({
      message: errorMsg,
      status: response.status,
      remainingSeconds,
    });
    const err: any = new Error(classified.userMessage);
    err.rawMessage = errorMsg;
    if (payload?.code) err.code = payload.code;
    if (remainingSeconds !== undefined) err.remainingSeconds = remainingSeconds;
    if (remainingAttempts !== undefined) err.remainingAttempts = remainingAttempts;
    err.status = response.status;
    throw err;
  }

  return payload.data as T;
}
