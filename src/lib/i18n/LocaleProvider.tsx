"use client";

import { createContext, useContext, useEffect } from "react";
import { useLocaleSwitch } from "@/hooks/useLocaleSwitch";
import { getMessages, type Messages } from "@/messages";
import type { Locale } from "@/types/database";

interface LocaleContextValue {
  locale: Locale;
  dict: Messages;
  isSwitching: boolean;
  setLocale: (nextLocale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const { switchLocale, isSwitching } = useLocaleSwitch(initialLocale);

  useEffect(() => {
    document.documentElement.lang = initialLocale;
  }, [initialLocale]);

  const dict = getMessages(initialLocale);

  return (
    <LocaleContext.Provider
      value={{
        locale: initialLocale,
        dict,
        isSwitching,
        setLocale: switchLocale,
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside a LocaleProvider.");
  }
  return ctx;
}
