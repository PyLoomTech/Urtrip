import { pickLocalized } from "@/lib/i18n/config";
import type { Messages } from "@/messages";
import type { Locale, TourPackage } from "@/types/database";

export interface PackagePriceDisplay {
  showNumericPrice: boolean;
  formattedNumericPrice: string | null;
  displayText: string;
}

/**
 * Computes consistent, verified pricing display text across cards, catalog explorer,
 * and package detail pages for every CMS pricing display mode:
 * - fixed_price: exact currency + amount (only when show_price & amount > 0)
 * - starting_from: localized "Starting from" prefix + currency + amount
 * - request_quote / contact_for_price / quote_only / placeholder: hides raw numbers and renders price_label
 */
export function getPackagePriceDisplay(
  pkg: Pick<
    TourPackage,
    | "show_price"
    | "pricing_mode"
    | "starting_price_inr"
    | "currency"
    | "price_label_en"
    | "price_label_hi"
  >,
  locale: Locale,
  dict: Messages
): PackagePriceDisplay {
  const record = pkg as unknown as Record<string, unknown>;
  const localizedLabel =
    pickLocalized(record, "price_label", locale) || dict.packages.enquiryCta;

  const isNumericMode =
    pkg.pricing_mode === "fixed_price" || pkg.pricing_mode === "starting_from";
  const hasVerifiedAmount =
    pkg.show_price &&
    isNumericMode &&
    typeof pkg.starting_price_inr === "number" &&
    pkg.starting_price_inr > 0;

  if (!hasVerifiedAmount) {
    return {
      showNumericPrice: false,
      formattedNumericPrice: null,
      displayText: localizedLabel,
    };
  }

  const currency = pkg.currency ?? "INR";
  const amount = `${currency} ${pkg.starting_price_inr!.toLocaleString("en-IN")}`;
  const displayText =
    pkg.pricing_mode === "fixed_price"
      ? amount
      : `${dict.packages.startingFromLabel}: ${amount}`;

  return {
    showNumericPrice: true,
    formattedNumericPrice: amount,
    displayText,
  };
}
