import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { translationsEn as en, translationsHe as he } from '@efrat/utils';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    he: { translation: he },
  },
  fallbackLng: 'he',
  lng: 'he',
  interpolation: { escapeValue: false },
});

export default i18n;
