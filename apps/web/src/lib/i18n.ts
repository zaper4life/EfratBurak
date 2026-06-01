import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { translationsEn as en, translationsHe as he } from '@efrat/utils';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      he: { translation: he },
    },
    fallbackLng: 'he',
    lng: 'he',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'efrat_language',
    },
  });

export function setLanguage(lang: 'he' | 'en') {
  i18n.changeLanguage(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  localStorage.setItem('efrat_language', lang);
}

export function getCurrentLanguage(): 'he' | 'en' {
  return (i18n.language?.startsWith('he') ? 'he' : 'en') as 'he' | 'en';
}

export default i18n;
