import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, type LanguageOption } from '../i18n';

export type TextScale = 'normal' | 'large' | 'xlarge';

const TEXT_SCALE_KEY = 'finsuraksha_text_scale';

interface PreferencesContextValue {
  currentLanguage: LanguageOption;
  languages: LanguageOption[];
  changeLanguage: (code: LanguageOption['code']) => void;
  textScale: TextScale;
  setTextScale: (scale: TextScale) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function getStoredTextScale(): TextScale {
  try {
    const value = window.localStorage.getItem(TEXT_SCALE_KEY);
    if (value === 'normal' || value === 'large' || value === 'xlarge') {
      return value;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'normal';
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [textScale, setTextScaleState] = useState<TextScale>(() =>
    typeof window !== 'undefined' ? getStoredTextScale() : 'normal'
  );

  const activeCode = (i18n.resolvedLanguage || i18n.language || 'en') as LanguageOption['code'];

  const currentLanguage = useMemo(
    () => SUPPORTED_LANGUAGES.find((lang) => lang.code === activeCode) || SUPPORTED_LANGUAGES[0],
    [activeCode]
  );

  const changeLanguage = (code: LanguageOption['code']) => {
    void i18n.changeLanguage(code);
  };

  const setTextScale = (scale: TextScale) => {
    setTextScaleState(scale);
    try {
      window.localStorage.setItem(TEXT_SCALE_KEY, scale);
    } catch {
      // Ignore storage access errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = currentLanguage.code;
    document.documentElement.dir =
      currentLanguage.code === 'ur' ||
      currentLanguage.code === 'ks' ||
      currentLanguage.code === 'sd'
        ? 'rtl'
        : 'ltr';
  }, [currentLanguage.code]);

  useEffect(() => {
    const root = document.documentElement;
    if (textScale === 'xlarge') {
      root.style.fontSize = '19px';
    } else if (textScale === 'large') {
      root.style.fontSize = '17.5px';
    } else {
      root.style.fontSize = '16px';
    }
  }, [textScale]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      currentLanguage,
      languages: SUPPORTED_LANGUAGES,
      changeLanguage,
      textScale,
      setTextScale
    }),
    [currentLanguage, textScale]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return context;
}
