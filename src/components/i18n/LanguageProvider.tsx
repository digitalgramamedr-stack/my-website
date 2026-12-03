"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { translate, type AppLanguage } from "@/lib/i18n";

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "ml",
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => translate("ml", key),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>("ml");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("dg_lang");
      if (saved === "en" || saved === "ml") {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = (next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem("dg_lang", next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleLang = () => setLang(lang === "ml" ? "en" : "ml");

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t: (key) => translate(lang, key),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
