import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import type { Locale } from "@/types/database";

export type Messages = typeof en;

const MESSAGES: Record<Locale, Messages> = {
  en,
  hi,
};

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}
