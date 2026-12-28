import { getMessages, type Messages } from "@/messages";
import type { Locale } from "@/types/database";

export type UiDictionary = Messages;

export function getDictionary(locale: Locale): Messages {
  return getMessages(locale);
}
