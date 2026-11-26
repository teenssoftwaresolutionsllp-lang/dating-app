import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { en } from './locales/en';
import { te } from './locales/te';
import { hi } from './locales/hi';

export const resources = {
  en: { translation: en },
  te: { translation: te },
  hi: { translation: hi },
} as const;

export type SupportedLanguage = 'en' | 'te' | 'hi';

const LANGUAGE_STORAGE_KEY = '@app_language';

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    compatibilityJSON: 'v4' as any,
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  } as any);

  // Restore saved language preference eagerly on startup
  AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
    .then((stored) => {
      if (stored && (stored === 'en' || stored === 'te' || stored === 'hi')) {
        void i18n.changeLanguage(stored);
      }
    })
    .catch(() => {});
}

export default i18n;

