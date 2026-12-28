export type Locale = "en" | "hi";

export type ContentStatus = "draft" | "published" | "unpublished" | "archived";

export type PricingDisplayMode =
  | "fixed_price"
  | "starting_from"
  | "request_quote"
  | "contact_for_price"
  | "quote_only"
  | "placeholder";

export type CurrencyCode = "INR" | "NPR";

export type PackageAvailability =
  | "available"
  | "seasonal"
  | "on_request"
  | "unavailable";

export type MediaKind = "image" | "video";

export type GalleryCategory =
  | "destinations"
  | "temples"
  | "mountains"
  | "wildlife"
  | "culture"
  | "videos"
  | "general";

export type EnquiryWorkflowStatus =
  | "new"
  | "contacted"
  | "quotation_prepared"
  | "converted"
  | "closed"
  | "quoted"
  | "archived";

export type EmailDeliveryStatus = "pending" | "sent" | "failed" | "skipped";

export type FaqCategory =
  | "general"
  | "visa_entry"
  | "currency_sim"
  | "packages"
  | "custom_trips"
  | "transport";

export type CmsPageKey =
  | "home"
  | "about"
  | "travel_guide"
  | "privacy_policy"
  | "terms"
  | "service_partners";

export type AdminRole =
  | "SUPER_ADMIN"
  | "CONTENT_MANAGER"
  | "ENQUIRY_MANAGER";

export interface AdminProfile {
  user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRecord {
  id: string;
  actor_user_id: string | null;
  actor_email: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface GalleryImageRef {
  url: string;
  alt_en: string;
  alt_hi: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  tagline_en: string;
  tagline_hi: string;
  contact_phone: string;
  whatsapp_number: string;
  whatsapp_prefill_en: string;
  whatsapp_prefill_hi: string;
  contact_email: string;
  office_address_en: string;
  office_address_hi: string;
  business_hours_en: string;
  business_hours_hi: string;
  facebook_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  logo_url: string | null;
  is_temporary_branding: boolean;
  footer_note_en: string;
  footer_note_hi: string;
  about_summary_en: string;
  about_summary_hi: string;
  travel_guide_intro_en: string;
  travel_guide_intro_hi: string;
  updated_at: string;
}

export interface HomepageSection {
  id: string;
  section_key: string;
  eyebrow_en: string | null;
  eyebrow_hi: string | null;
  title_en: string;
  title_hi: string;
  subtitle_en: string | null;
  subtitle_hi: string | null;
  body_en: string | null;
  body_hi: string | null;
  cta_label_en: string | null;
  cta_label_hi: string | null;
  cta_href: string | null;
  image_url: string | null;
  extra_json: Record<string, unknown>;
  sort_order: number;
  status: ContentStatus;
}

export interface CmsBlock {
  id: string;
  page_key: CmsPageKey;
  block_key: string;
  eyebrow_en: string | null;
  eyebrow_hi: string | null;
  title_en: string;
  title_hi: string;
  body_en: string;
  body_hi: string;
  bullets_en: string[];
  bullets_hi: string[];
  last_reviewed_at: string | null;
  sort_order: number;
  status: ContentStatus;
}

export interface Testimonial {
  id: string;
  author_name: string;
  author_city: string;
  trip_taken_en: string;
  trip_taken_hi: string;
  quote_en: string;
  quote_hi: string;
  is_sample: boolean;
  sort_order: number;
  status: ContentStatus;
}

export interface Destination {
  id: string;
  slug: string;
  name_en: string;
  name_hi: string;
  tagline_en: string;
  tagline_hi: string;
  summary_en: string;
  summary_hi: string;
  description_en: string;
  description_hi: string;
  highlights_en: string[];
  highlights_hi: string[];
  sightseeing_en: string[];
  sightseeing_hi: string[];
  activities_en: string[];
  activities_hi: string[];
  best_time_en: string;
  best_time_hi: string;
  travel_tips_en: string;
  travel_tips_hi: string;
  region_en: string;
  region_hi: string;
  cover_image_url: string | null;
  gallery_images: GalleryImageRef[];
  seo_title_en: string | null;
  seo_title_hi: string | null;
  seo_description_en: string | null;
  seo_description_hi: string | null;
  is_featured: boolean;
  sort_order: number;
  status: ContentStatus;
}

export interface PackageItineraryDay {
  id: string;
  package_id: string;
  day_number: number;
  title_en: string;
  title_hi: string;
  description_en: string;
  description_hi: string;
  activities_en?: string[];
  activities_hi?: string[];
  stay_en: string | null;
  stay_hi: string | null;
  meals_en: string | null;
  meals_hi: string | null;
  transportation_en?: string | null;
  transportation_hi?: string | null;
  image_url?: string | null;
}

export interface TourPackage {
  id: string;
  slug: string;
  title_en: string;
  title_hi: string;
  short_description_en: string;
  short_description_hi: string;
  description_en: string;
  description_hi: string;
  nights: number | null;
  days: number | null;
  is_custom_duration: boolean;
  duration_label_en: string;
  duration_label_hi: string;
  category?: string;
  travel_type?: string;
  highlights_en?: string[];
  highlights_hi?: string[];
  destination_slugs: string[];
  cover_image_url: string | null;
  gallery_images: GalleryImageRef[];
  accommodation_en: string[];
  accommodation_hi: string[];
  transportation_en: string;
  transportation_hi: string;
  inclusions_en: string[];
  inclusions_hi: string[];
  exclusions_en: string[];
  exclusions_hi: string[];
  pricing_mode: PricingDisplayMode;
  currency?: CurrencyCode;
  starting_price_inr: number | null;
  price_label_en: string;
  price_label_hi: string;
  price_note_en: string;
  price_note_hi: string;
  show_price: boolean;
  availability_status: PackageAvailability;
  seo_title_en: string | null;
  seo_title_hi: string | null;
  seo_description_en: string | null;
  seo_description_hi: string | null;
  is_featured: boolean;
  sort_order: number;
  status: ContentStatus;
  itinerary?: PackageItineraryDay[];
}

export interface GalleryItem {
  id: string;
  title_en: string;
  title_hi: string;
  caption_en: string | null;
  caption_hi: string | null;
  media_type: MediaKind;
  category?: GalleryCategory;
  media_url: string;
  thumbnail_url: string | null;
  destination_slug: string | null;
  package_slug: string | null;
  sort_order: number;
  status: ContentStatus;
}

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question_en: string;
  question_hi: string;
  answer_en: string;
  answer_hi: string;
  sort_order: number;
  status: ContentStatus;
}

export interface EnquiryNote {
  id: string;
  enquiry_id: string;
  author_user_id: string | null;
  author_email: string;
  note: string;
  created_at: string;
}

export interface EnquiryRecord {
  id: string;
  full_name: string;
  whatsapp_number: string;
  travelling_from: string;
  preferred_destination: string;
  travel_date: string | null;
  number_of_travellers: number;
  estimated_budget_inr: number | null;
  additional_requirements: string | null;
  package_slug: string | null;
  locale: Locale;
  source_page: string | null;
  enquiry_status: EnquiryWorkflowStatus;
  email_status: EmailDeliveryStatus;
  email_error: string | null;
  admin_notes: string | null;
  notes?: EnquiryNote[];
  created_at: string;
  updated_at: string;
}
