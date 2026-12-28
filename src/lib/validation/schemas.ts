import { z } from "zod";
import { isSafeHttpUrl, isSafeMediaUrl } from "@/lib/security/sanitize";

// Disable JIT `new Function` compilation in browsers so strict CSP (`script-src` without 'unsafe-eval') never triggers eval errors
z.config({ jitless: true });

export const safeMediaUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeMediaUrl, "URL must be a safe /images/... path or https:// URL.");

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHttpUrl, "URL must use https:// or http://.");

export const localeSchema = z.enum(["en", "hi"]);

export const contentStatusSchema = z.enum([
  "draft",
  "published",
  "unpublished",
  "archived",
]);

export const pricingDisplayModeSchema = z.enum([
  "fixed_price",
  "starting_from",
  "request_quote",
  "contact_for_price",
  "quote_only",
  "placeholder",
]);

export const currencyCodeSchema = z.enum(["INR", "NPR"]);

export const packageAvailabilitySchema = z.enum([
  "available",
  "seasonal",
  "on_request",
  "unavailable",
]);

export const adminRoleSchema = z.enum([
  "SUPER_ADMIN",
  "CONTENT_MANAGER",
  "ENQUIRY_MANAGER",
]);

export const galleryCategorySchema = z.enum([
  "destinations",
  "temples",
  "mountains",
  "wildlife",
  "culture",
  "videos",
  "general",
]);

export const enquiryWorkflowStatusSchema = z.enum([
  "new",
  "contacted",
  "quotation_prepared",
  "converted",
  "closed",
  "quoted",
  "archived",
]);

const slugRegex = /^[a-z0-9-]+$/;

export const whatsappNumberSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      const cleaned = val.replace(/[\s\-()]/g, "");
      return /^\+[1-9]\d{7,14}$/.test(cleaned);
    },
    {
      message:
        "Enter a valid WhatsApp number including country code (e.g., +91 9876543210).",
    }
  )
  .transform((val) => val.replace(/[\s\-()]/g, ""));

export const enquiryInputSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(120, "Full name must be 120 characters or fewer."),
  whatsappNumber: whatsappNumberSchema,
  travellingFrom: z
    .string()
    .trim()
    .min(2, "Please enter your departure city in India.")
    .max(120, "City name must be 120 characters or fewer."),
  preferredDestination: z
    .string()
    .trim()
    .min(2, "Please choose or enter a preferred destination.")
    .max(120, "Destination must be 120 characters or fewer."),
  travelDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => {
        if (!val) return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
        const [y, m, d] = val.split("-").map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        if (
          dt.getUTCFullYear() !== y ||
          dt.getUTCMonth() !== m - 1 ||
          dt.getUTCDate() !== d
        ) {
          return false;
        }
        const todayIso = new Date().toISOString().slice(0, 10);
        return val >= todayIso;
      },
      "Please enter a valid upcoming travel date (YYYY-MM-DD)."
    ),
  numberOfTravellers: z.coerce
    .number()
    .int("Number of travellers must be a whole number.")
    .min(1, "At least 1 traveller is required.")
    .max(200, "For groups over 200 travellers, please contact us directly."),
  estimatedBudgetInr: z
    .union([
      z.literal(""),
      z.null(),
      z.undefined(),
      z.coerce
        .number()
        .int("Budget must be a whole number in INR.")
        .min(1000, "Estimated budget should be at least INR 1,000.")
        .max(50000000, "Estimated budget seems too high."),
    ])
    .optional()
    .transform((val) => (val === "" || val === undefined ? null : val)),
  additionalRequirements: z
    .string()
    .trim()
    .max(2000, "Additional requirements must be 2,000 characters or fewer.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  packageSlug: z
    .string()
    .trim()
    .max(120)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  locale: localeSchema.default("en"),
  sourcePage: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  website: z.string().max(0).optional(),
});

export type EnquiryInput = z.infer<typeof enquiryInputSchema>;

export const galleryImageRefSchema = z.object({
  url: safeMediaUrlSchema.refine((u) => u.length > 0, "Image URL is required."),
  alt_en: z.string().trim().default(""),
  alt_hi: z.string().trim().default(""),
});

export const destinationSchema = z.object({
  id: z.string().min(1).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(slugRegex, "Slug must contain lowercase letters, numbers, and hyphens."),
  name_en: z.string().trim().min(2).max(120),
  name_hi: z.string().trim().min(2).max(120),
  tagline_en: z.string().trim().min(4).max(200),
  tagline_hi: z.string().trim().min(4).max(200),
  summary_en: z.string().trim().min(10).max(500),
  summary_hi: z.string().trim().min(10).max(500),
  description_en: z.string().trim().min(20),
  description_hi: z.string().trim().min(20),
  highlights_en: z.array(z.string().trim().min(1)).default([]),
  highlights_hi: z.array(z.string().trim().min(1)).default([]),
  sightseeing_en: z.array(z.string().trim().min(1)).default([]),
  sightseeing_hi: z.array(z.string().trim().min(1)).default([]),
  activities_en: z.array(z.string().trim().min(1)).default([]),
  activities_hi: z.array(z.string().trim().min(1)).default([]),
  best_time_en: z.string().trim().min(2).max(200),
  best_time_hi: z.string().trim().min(2).max(200),
  travel_tips_en: z.string().trim().min(5),
  travel_tips_hi: z.string().trim().min(5),
  region_en: z.string().trim().min(2).max(120),
  region_hi: z.string().trim().min(2).max(120),
  cover_image_url: safeMediaUrlSchema.nullable().optional(),
  gallery_images: z.array(galleryImageRefSchema).default([]),
  seo_title_en: z.string().trim().max(160).nullable().optional(),
  seo_title_hi: z.string().trim().max(160).nullable().optional(),
  seo_description_en: z.string().trim().max(320).nullable().optional(),
  seo_description_hi: z.string().trim().max(320).nullable().optional(),
  is_featured: z.boolean().default(false),
  sort_order: z.coerce.number().int().min(0).default(0),
  status: contentStatusSchema.default("draft"),
});

export const itineraryDaySchema = z.object({
  id: z.string().uuid().optional(),
  package_id: z.string().uuid().optional(),
  day_number: z.coerce.number().int().min(1).max(60),
  title_en: z.string().trim().min(2).max(200),
  title_hi: z.string().trim().min(2).max(200),
  description_en: z.string().trim().min(10),
  description_hi: z.string().trim().min(10),
  activities_en: z.array(z.string().trim().min(1)).default([]),
  activities_hi: z.array(z.string().trim().min(1)).default([]),
  stay_en: z.string().trim().nullable().optional(),
  stay_hi: z.string().trim().nullable().optional(),
  meals_en: z.string().trim().nullable().optional(),
  meals_hi: z.string().trim().nullable().optional(),
  transportation_en: z.string().trim().nullable().optional(),
  transportation_hi: z.string().trim().nullable().optional(),
  image_url: safeMediaUrlSchema.nullable().optional(),
});

export const tourPackageSchema = z.object({
  id: z.string().min(1).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(slugRegex, "Slug must contain lowercase letters, numbers, and hyphens."),
  title_en: z.string().trim().min(2).max(160),
  title_hi: z.string().trim().min(2).max(160),
  short_description_en: z.string().trim().min(10).max(400),
  short_description_hi: z.string().trim().min(10).max(400),
  description_en: z.string().trim().min(20),
  description_hi: z.string().trim().min(20),
  nights: z.coerce.number().int().min(0).max(60).nullable(),
  days: z.coerce.number().int().min(1).max(61).nullable(),
  is_custom_duration: z.boolean().default(false),
  duration_label_en: z.string().trim().min(2).max(80),
  duration_label_hi: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(80).default("General"),
  travel_type: z.string().trim().min(2).max(80).default("Private Tour"),
  highlights_en: z.array(z.string().trim().min(1)).default([]),
  highlights_hi: z.array(z.string().trim().min(1)).default([]),
  destination_slugs: z.array(z.string().trim().min(1)).default([]),
  cover_image_url: safeMediaUrlSchema.nullable().optional(),
  gallery_images: z.array(galleryImageRefSchema).default([]),
  accommodation_en: z.array(z.string().trim().min(1)).default([]),
  accommodation_hi: z.array(z.string().trim().min(1)).default([]),
  transportation_en: z.string().trim().min(4),
  transportation_hi: z.string().trim().min(4),
  inclusions_en: z.array(z.string().trim().min(1)).default([]),
  inclusions_hi: z.array(z.string().trim().min(1)).default([]),
  exclusions_en: z.array(z.string().trim().min(1)).default([]),
  exclusions_hi: z.array(z.string().trim().min(1)).default([]),
  pricing_mode: pricingDisplayModeSchema.default("request_quote"),
  currency: currencyCodeSchema.default("INR"),
  starting_price_inr: z.coerce.number().int().min(0).nullable().optional(),
  price_label_en: z.string().trim().min(2).max(160),
  price_label_hi: z.string().trim().min(2).max(160),
  price_note_en: z.string().trim().min(2).max(400),
  price_note_hi: z.string().trim().min(2).max(400),
  show_price: z.boolean().default(false),
  availability_status: packageAvailabilitySchema.default("on_request"),
  seo_title_en: z.string().trim().max(160).nullable().optional(),
  seo_title_hi: z.string().trim().max(160).nullable().optional(),
  seo_description_en: z.string().trim().max(320).nullable().optional(),
  seo_description_hi: z.string().trim().max(320).nullable().optional(),
  is_featured: z.boolean().default(false),
  sort_order: z.coerce.number().int().min(0).default(0),
  status: contentStatusSchema.default("draft"),
});

export const galleryItemSchema = z.object({
  id: z.string().uuid().optional(),
  title_en: z.string().trim().min(2).max(160),
  title_hi: z.string().trim().min(2).max(160),
  caption_en: z.string().trim().max(400).nullable().optional(),
  caption_hi: z.string().trim().max(400).nullable().optional(),
  media_type: z.enum(["image", "video"]).default("image"),
  category: galleryCategorySchema.default("destinations"),
  media_url: safeMediaUrlSchema.default(""),
  thumbnail_url: safeMediaUrlSchema.nullable().optional(),
  destination_slug: z.string().trim().max(80).nullable().optional(),
  package_slug: z.string().trim().max(100).nullable().optional(),
  sort_order: z.coerce.number().int().min(0).default(0),
  status: contentStatusSchema.default("published"),
});

export const homepageSectionUpdateSchema = z.object({
  id: z.string().uuid().optional(),
  section_key: z.string().trim().min(2).max(80),
  eyebrow_en: z.string().trim().nullable().optional(),
  eyebrow_hi: z.string().trim().nullable().optional(),
  title_en: z.string().trim().min(2).max(240),
  title_hi: z.string().trim().min(2).max(240),
  subtitle_en: z.string().trim().nullable().optional(),
  subtitle_hi: z.string().trim().nullable().optional(),
  body_en: z.string().trim().nullable().optional(),
  body_hi: z.string().trim().nullable().optional(),
  cta_label_en: z.string().trim().nullable().optional(),
  cta_label_hi: z.string().trim().nullable().optional(),
  cta_href: z.string().trim().nullable().optional(),
  image_url: safeMediaUrlSchema.nullable().optional(),
  sort_order: z.coerce.number().int().min(0).default(0),
  status: contentStatusSchema.default("published"),
});

export const cmsBlockSchema = z.object({
  id: z.string().uuid().optional(),
  page_key: z.enum([
    "home",
    "about",
    "travel_guide",
    "privacy_policy",
    "terms",
    "service_partners",
  ]),
  block_key: z.string().trim().min(2).max(80),
  eyebrow_en: z.string().trim().nullable().optional(),
  eyebrow_hi: z.string().trim().nullable().optional(),
  title_en: z.string().trim().min(2).max(240),
  title_hi: z.string().trim().min(2).max(240),
  body_en: z.string().trim().min(5),
  body_hi: z.string().trim().min(5),
  bullets_en: z.array(z.string().trim().min(1)).default([]),
  bullets_hi: z.array(z.string().trim().min(1)).default([]),
  last_reviewed_at: z.string().trim().nullable().optional(),
  sort_order: z.coerce.number().int().min(0).default(0),
  status: contentStatusSchema.default("published"),
});

export const testimonialSchema = z.object({
  id: z.string().uuid().optional(),
  author_name: z.string().trim().min(2).max(120),
  author_city: z.string().trim().min(2).max(120),
  trip_taken_en: z.string().trim().min(2).max(160),
  trip_taken_hi: z.string().trim().min(2).max(160),
  quote_en: z.string().trim().min(10).max(1000),
  quote_hi: z.string().trim().min(10).max(1000),
  is_sample: z.boolean().default(false),
  sort_order: z.coerce.number().int().min(0).default(0),
  status: contentStatusSchema.default("published"),
});

export const faqSchema = z.object({
  id: z.string().uuid().optional(),
  category: z.enum([
    "general",
    "visa_entry",
    "currency_sim",
    "packages",
    "custom_trips",
    "transport",
  ]),
  question_en: z.string().trim().min(5).max(300),
  question_hi: z.string().trim().min(5).max(300),
  answer_en: z.string().trim().min(10).max(2000),
  answer_hi: z.string().trim().min(10).max(2000),
  sort_order: z.coerce.number().int().min(0).default(0),
  status: contentStatusSchema.default("published"),
});

export const siteSettingsSchema = z.object({
  brand_name: z.string().trim().min(2).max(80),
  tagline_en: z.string().trim().min(4).max(200),
  tagline_hi: z.string().trim().min(4).max(200),
  contact_phone: z.string().trim().min(4).max(80),
  whatsapp_number: z.string().trim().min(6).max(30),
  whatsapp_prefill_en: z.string().trim().min(4).max(300),
  whatsapp_prefill_hi: z.string().trim().min(4).max(300),
  contact_email: z.string().trim().email(),
  office_address_en: z.string().trim().min(4).max(300),
  office_address_hi: z.string().trim().min(4).max(300),
  business_hours_en: z.string().trim().min(4).max(200),
  business_hours_hi: z.string().trim().min(4).max(200),
  facebook_url: safeHttpUrlSchema.nullable().optional(),
  instagram_url: safeHttpUrlSchema.nullable().optional(),
  youtube_url: safeHttpUrlSchema.nullable().optional(),
  logo_url: safeMediaUrlSchema.nullable().optional(),
  is_temporary_branding: z.boolean().default(true),
  footer_note_en: z.string().trim().min(10).max(600),
  footer_note_hi: z.string().trim().min(10).max(600),
  about_summary_en: z.string().trim().min(10).max(1000),
  about_summary_hi: z.string().trim().min(10).max(1000),
  travel_guide_intro_en: z.string().trim().min(10).max(1000),
  travel_guide_intro_hi: z.string().trim().min(10).max(1000),
});

export const enquiryStatusUpdateSchema = z.object({
  enquiry_status: enquiryWorkflowStatusSchema,
  note: z.string().trim().max(2000).optional(),
});

export const adminProvisionSchema = z.object({
  email: z.string().trim().email(),
  full_name: z.string().trim().min(2).max(120),
  role: adminRoleSchema,
  password: z
    .string()
    .min(12, "Password must be at least 12 characters.")
    .max(128)
    .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
    .regex(/[a-z]/, "Password must include at least one lowercase letter.")
    .regex(/[0-9]/, "Password must include at least one number.")
    .regex(/[^A-Za-z0-9]/, "Password must include at least one symbol."),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required.").max(128),
});

export const adminRecoverSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const adminProfileUpdateSchema = z.object({
  user_id: z.string().uuid(),
  role: adminRoleSchema,
  is_active: z.boolean(),
});
