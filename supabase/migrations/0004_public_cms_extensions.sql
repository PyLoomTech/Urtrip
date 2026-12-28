-- UrTrip Phase 2: Public Website CMS Extensions
-- Adds destination sightseeing/activities, testimonials, cms_blocks (About,
-- Travel Guide with last_reviewed_at, Legal pages), and initial gallery seed.

-- ---------------------------------------------------------------------------
-- 1. Extend destinations with sightseeing & activities arrays
-- ---------------------------------------------------------------------------
alter table public.destinations
  add column if not exists sightseeing_en jsonb not null default '[]'::jsonb,
  add column if not exists sightseeing_hi jsonb not null default '[]'::jsonb,
  add column if not exists activities_en jsonb not null default '[]'::jsonb,
  add column if not exists activities_hi jsonb not null default '[]'::jsonb;

-- ---------------------------------------------------------------------------
-- 2. Testimonials (CMS-managed; sample records explicitly flagged is_sample)
-- ---------------------------------------------------------------------------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_city text not null,
  trip_taken_en text not null,
  trip_taken_hi text not null,
  quote_en text not null,
  quote_hi text not null,
  is_sample boolean not null default true,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_testimonials_updated_at on public.testimonials;
create trigger trg_testimonials_updated_at
before update on public.testimonials
for each row execute function public.set_updated_at();

alter table public.testimonials enable row level security;

drop policy if exists "Public read published testimonials" on public.testimonials;
create policy "Public read published testimonials"
  on public.testimonials for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins manage testimonials" on public.testimonials;
create policy "Admins manage testimonials"
  on public.testimonials for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. CMS Page Blocks (About Us, Travel Guide, Legal, Home Assistance)
-- ---------------------------------------------------------------------------
create table if not exists public.cms_blocks (
  id uuid primary key default gen_random_uuid(),
  page_key text not null check (
    page_key in ('home', 'about', 'travel_guide', 'privacy_policy', 'terms', 'service_partners')
  ),
  block_key text not null,
  eyebrow_en text,
  eyebrow_hi text,
  title_en text not null,
  title_hi text not null,
  body_en text not null,
  body_hi text not null,
  bullets_en jsonb not null default '[]'::jsonb,
  bullets_hi jsonb not null default '[]'::jsonb,
  last_reviewed_at date,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_key, block_key)
);

create index if not exists idx_cms_blocks_page_sort on public.cms_blocks(page_key, status, sort_order);

drop trigger if exists trg_cms_blocks_updated_at on public.cms_blocks;
create trigger trg_cms_blocks_updated_at
before update on public.cms_blocks
for each row execute function public.set_updated_at();

alter table public.cms_blocks enable row level security;

drop policy if exists "Public read published cms_blocks" on public.cms_blocks;
create policy "Public read published cms_blocks"
  on public.cms_blocks for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins manage cms_blocks" on public.cms_blocks;
create policy "Admins manage cms_blocks"
  on public.cms_blocks for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Seed Sightseeing & Activities on the 6 Initial Destinations
-- ---------------------------------------------------------------------------
update public.destinations set
  sightseeing_en = '["Pashupatinath Temple Complex", "Boudhanath Stupa", "Swayambhunath Maha Chaitya", "Kathmandu & Patan Durbar Squares", "Budhanilkantha Shrine"]'::jsonb,
  sightseeing_hi = '["पशुपतिनाथ मंदिर परिसर", "बौद्धनाथ स्तूप", "स्वयंभूनाथ महाचैत्य", "काठमांडू और पाटन दरबार स्क्वायर", "बुढानीलकंठ मंदिर"]'::jsonb,
  activities_en = '["Evening Bagmati Aarti Darshan", "Guided Heritage Walk", "Chandragiri Cable Car Panorama", "Traditional Handicraft Browsing"]'::jsonb,
  activities_hi = '["संध्या बागमती आरती दर्शन", "गाइडेड हेरिटेज वॉक", "चंद्रगिरि केबल कार दर्शन", "पारंपरिक हस्तशिल्प भ्रमण"]'::jsonb
where slug = 'kathmandu';

update public.destinations set
  sightseeing_en = '["Phewa Lake & Tal Barahi Temple", "Sarangkot Viewpoint", "Bindhyabasini Temple", "Davis Falls & Gupteshwor Cave", "World Peace Pagoda"]'::jsonb,
  sightseeing_hi = '["फेवा झील और ताल बाराही मंदिर", "सारंगकोट व्यूपॉइंट", "बिंध्यवासिनी मंदिर", "डेविस फॉल्स और गुप्तेश्वर गुफा", "विश्व शांति स्तूप"]'::jsonb,
  activities_en = '["Morning Annapurna Sunrise Viewing", "Wooden Boat Ride on Phewa Lake", "Lakeside Promenade Walk", "Optional Soft Adventure & Paragliding"]'::jsonb,
  activities_hi = '["अन्नपूर्णा सूर्योदय दर्शन", "फेवा झील में नौका विहार", "लेकसाइड सैर", "वैकल्पिक पैराग्लाइडिंग और सॉफ्ट एडवेंचर"]'::jsonb
where slug = 'pokhara';

update public.destinations set
  sightseeing_en = '["Muktinath Temple & 108 Muktidhara", "Jwala Mai Eternal Flame", "Kagbeni Confluence", "Jomsom Valley Viewpoints"]'::jsonb,
  sightseeing_hi = '["मुक्तिनाथ मंदिर और 108 मुक्तिधारा", "ज्वाला माई अखंड ज्योति", "कागबेनी संगम", "जोमसोम घाटी दृश्य"]'::jsonb,
  activities_en = '["Sacred Snan at 108 Spouts", "Pitru Tarpan Rituals at Kagbeni", "High-Altitude Mountain Photography"]'::jsonb,
  activities_hi = '["108 धाराओं में पवित्र स्नान", "कागबेनी में पितृ तर्पण", "हिमालयी परिदृश्य फोटोग्राफी"]'::jsonb
where slug = 'muktinath';

update public.destinations set
  sightseeing_en = '["Chitwan National Park Buffer & Core Zones", "Rapti Riverbanks", "Tharu Cultural Village", "Elephant & Gharial Conservation Areas"]'::jsonb,
  sightseeing_hi = '["चितवन राष्ट्रीय उद्यान क्षेत्र", "राप्ती नदी तट", "थारू सांस्कृतिक ग्राम", "संरक्षण क्षेत्र"]'::jsonb,
  activities_en = '["4WD Jungle Jeep Safari", "Dugout Canoe River Ride", "Guided Birdwatching Walk", "Evening Tharu Stick Dance Program"]'::jsonb,
  activities_hi = '["4WD जंगल जीप सफारी", "डगआउट कैनो नदी सवारी", "गाइडेड पक्षी दर्शन वॉक", "संध्या थारू सांस्कृतिक कार्यक्रम"]'::jsonb
where slug = 'chitwan';

update public.destinations set
  sightseeing_en = '["Maya Devi Temple", "Emperor Ashoka Pillar", "Puskarini Sacred Pond", "World Peace Flame", "International Monastic Zone"]'::jsonb,
  sightseeing_hi = '["माया देवी मंदिर", "सम्राट अशोक स्तंभ", "पुष्करिणी पवित्र सरोवर", "विश्व शांति दीप", "अंतरराष्ट्रीय बौद्ध मठ क्षेत्र"]'::jsonb,
  activities_en = '["Mindful Walk in the Sacred Garden", "Touring Country-Themed Monasteries", "Quiet Meditation Sessions"]'::jsonb,
  activities_hi = '["पवित्र उद्यान में शांतिपूर्ण भ्रमण", "विभिन्न देशों के मठों का दर्शन", "ध्यान एवं साधना सत्र"]'::jsonb
where slug = 'lumbini';

update public.destinations set
  sightseeing_en = '["Janaki Mandir (Nau Lakha Mandir)", "Vivah Mandap", "Ram Mandir", "Ganga Sagar & Dhanush Sagar Ponds"]'::jsonb,
  sightseeing_hi = '["जानकी मंदिर (नौ लखा मंदिर)", "विवाह मंडप", "राम मंदिर", "गंगा सागर और धनुष सागर सरोवर"]'::jsonb,
  activities_en = '["Evening Ganga Sagar Maha Aarti", "Temple Courtyard Darshan", "Exploring Mithila Painting Heritage"]'::jsonb,
  activities_hi = '["संध्या गंगा सागर महाआरती", "मंदिर प्रांगण दर्शन", "मिथिला चित्रकला विरासत भ्रमण"]'::jsonb
where slug = 'janakpur';

-- ---------------------------------------------------------------------------
-- 5. Seed Sample Testimonials (Clearly flagged is_sample = true)
-- ---------------------------------------------------------------------------
insert into public.testimonials (
  author_name, author_city, trip_taken_en, trip_taken_hi, quote_en, quote_hi, is_sample, sort_order, status
) values
(
  'Sample Guest Profile 01',
  'Lucknow, India (Sample)',
  'Kathmandu & Pokhara Family Plan',
  'काठमांडू और पोखरा पारिवारिक योजना',
  'Sample Testimonial Placeholder: Replace with verified Indian guest feedback in the UrTrip CMS once live trips are completed.',
  'नमूना प्रशंसापत्र प्लेसहोल्डर: वास्तविक यात्राएं पूर्ण होने पर UrTrip CMS में सत्यापित भारतीय अतिथि प्रतिक्रिया जोड़ें।',
  true, 1, 'published'
),
(
  'Sample Guest Profile 02',
  'Pune, India (Sample)',
  'Muktinath Pilgrimage Yatra',
  'मुक्तिनाथ तीर्थयात्रा',
  'Sample Testimonial Placeholder: Highlights personalized itinerary pacing, senior-friendly transport planning, and clear communication.',
  'नमूना प्रशंसापत्र प्लेसहोल्डर: व्यक्तिगत गति, वरिष्ठ-अनुकूल परिवहन योजना और स्पष्ट संवाद को दर्शाने हेतु संपादन योग्य।',
  true, 2, 'published'
),
(
  'Sample Guest Profile 03',
  'Patna, India (Sample)',
  'Janakpur & Pashupatinath Spiritual Circuit',
  'जनकपुर और पशुपतिनाथ आध्यात्मिक सर्किट',
  'Sample Testimonial Placeholder: Editable via CMS for authentic post-trip stories from Indian families and pilgrims.',
  'नमूना प्रशंसापत्र प्लेसहोल्डर: भारतीय परिवारों और तीर्थयात्रियों की वास्तविक यात्रा कहानियों के लिए CMS से संपादन योग्य।',
  true, 3, 'published'
)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 6. Seed Sample Gallery Items (Photo & Video)
-- ---------------------------------------------------------------------------
insert into public.gallery_items (
  title_en, title_hi, caption_en, caption_hi, media_type, media_url, thumbnail_url, destination_slug, sort_order, status
) values
('Pashupatinath & Kathmandu Heritage', 'पशुपतिनाथ और काठमांडू विरासत', 'Golden morning light over traditional pagoda roofs in Kathmandu Valley.', 'काठमांडू घाटी में पारंपरिक पगोडा छतों पर सुनहरी सुबह की रोशनी।', 'image', '/images/destinations/kathmandu.jpg', '/images/destinations/kathmandu.jpg', 'kathmandu', 1, 'published'),
('Phewa Lake & Annapurna Reflection', 'फेवा झील और अन्नपूर्णा प्रतिबिंब', 'Calm morning boats on Phewa Lake facing the Annapurna massif in Pokhara.', 'पोखरा में अन्नपूर्णा पर्वत के सामने फेवा झील में शांत नावें।', 'image', '/images/destinations/pokhara.jpg', '/images/destinations/pokhara.jpg', 'pokhara', 2, 'published'),
('Muktinath Dham Courtyard', 'मुक्तिनाथ धाम प्रांगण', 'Sacred Himalayan shrine of Muktinath set against Mustang mountain peaks.', 'मुस्तांग की पर्वत चोटियों के बीच स्थित पवित्र मुक्तिनाथ धाम।', 'image', '/images/destinations/muktinath.jpg', '/images/destinations/muktinath.jpg', 'muktinath', 3, 'published'),
('Chitwan Terai Wildlife', 'चितवन तराई वन्यजीव', 'One-horned rhinoceros in lush Chitwan National Park grasslands.', 'चितवन राष्ट्रीय उद्यान के हरे-भरे मैदानों में एक सींग वाला गैंडा।', 'image', '/images/destinations/chitwan.jpg', '/images/destinations/chitwan.jpg', 'chitwan', 4, 'published'),
('Maya Devi Temple, Lumbini', 'माया देवी मंदिर, लुम्बिनी', 'Peaceful Sacred Garden and reflection pond at Lord Buddha''s birthplace.', 'भगवान बुद्ध की जन्मस्थली पर शांत पवित्र उद्यान और सरोवर।', 'image', '/images/destinations/lumbini.jpg', '/images/destinations/lumbini.jpg', 'lumbini', 5, 'published'),
('Janaki Mandir, Janakpur', 'जानकी मंदिर, जनकपुर', 'Ornate marble architecture of Janaki Mandir in Janakpurdham.', 'जनकपुरधाम में जानकी मंदिर की भव्य संगमरमर वास्तुकला।', 'image', '/images/destinations/janakpur.jpg', '/images/destinations/janakpur.jpg', 'janakpur', 6, 'published')
on conflict do nothing;

-- Point initial destination & package cover images to authentic generated assets
update public.destinations set cover_image_url = '/images/destinations/' || slug || '.jpg'
where slug in ('kathmandu', 'pokhara', 'muktinath', 'chitwan', 'lumbini', 'janakpur');

update public.tour_packages set cover_image_url = '/images/destinations/kathmandu.jpg'
where slug in ('nepal-weekend-tour', 'kathmandu-spiritual-tour');

update public.tour_packages set cover_image_url = '/images/destinations/pokhara.jpg'
where slug in ('kathmandu-pokhara-tour', 'nepal-honeymoon-tour');

update public.tour_packages set cover_image_url = '/images/destinations/muktinath.jpg'
where slug = 'muktinath-pilgrimage-tour';

update public.tour_packages set cover_image_url = '/images/destinations/chitwan.jpg'
where slug = 'nepal-family-holiday';

update public.tour_packages set cover_image_url = '/images/destinations/lumbini.jpg'
where slug = 'complete-nepal-experience';

update public.tour_packages set cover_image_url = '/images/destinations/janakpur.jpg'
where slug = 'customized-nepal-tour';

update public.homepage_sections set
  title_en = 'Discover the Magic of Nepal.',
  title_hi = 'नेपाल के जादू की खोज करें।',
  subtitle_en = 'Discover breathtaking mountains, sacred temples, peaceful lakes and unforgettable adventures.',
  subtitle_hi = 'मनोरम पर्वत, पवित्र मंदिर, शांत झीलें और अविस्मरणीय अनुभवों की खोज करें।',
  cta_label_en = 'Plan My Trip',
  cta_label_hi = 'मेरी यात्रा की योजना बनाएं',
  image_url = '/images/destinations/hero-nepal.jpg'
where section_key = 'hero';

-- ---------------------------------------------------------------------------
-- 7. Seed CMS Blocks (Home Assistance, About Us, Travel Guide, Legal)
-- ---------------------------------------------------------------------------
insert into public.cms_blocks (
  page_key, block_key, eyebrow_en, eyebrow_hi, title_en, title_hi, body_en, body_hi, bullets_en, bullets_hi, last_reviewed_at, sort_order, status
) values
-- Home: Why Choose UrTrip? & India-to-Nepal Travel Assistance
(
  'home', 'why_choose_urtrip',
  'Why Choose UrTrip?', 'UrTrip को क्यों चुनें?',
  'Dedicated Nepal Planning Built Around Indian Travellers',
  'भारतीय यात्रियों के लिए समर्पित नेपाल यात्रा योजना',
  'UrTrip focuses on personal travel assistance, transparent itinerary design, and responsive support before and during your journey across Nepal.',
  'UrTrip आपकी नेपाल यात्रा से पहले और यात्रा के दौरान व्यक्तिगत सहायता, पारदर्शी कार्यक्रम डिज़ाइन और त्वरित सहयोग पर केंद्रित है।',
  '["Personal trip assistance from initial enquiry to return", "Local Nepal route familiarity across spiritual & leisure circuits", "Customized pacing for families, seniors, couples & groups", "Direct human support via WhatsApp, phone & email"]'::jsonb,
  '["प्रारंभिक पूछताछ से वापसी तक व्यक्तिगत यात्रा सहायता", "आध्यात्मिक व अवकाश मार्गों की स्थानीय नेपाल समझ", "परिवारों, वरिष्ठ नागरिकों, जोड़ों और समूहों के लिए अनुकूल गति", "व्हाट्सएप, फोन और ईमेल पर प्रत्यक्ष मानवीय सहयोग"]'::jsonb,
  null, 1, 'published'
),
(
  'home', 'india_nepal_assistance',
  'India-to-Nepal Travel Assistance', 'भारत से नेपाल यात्रा सहायता',
  'Practical Cross-Border Guidance Every Step of the Way',
  'हर कदम पर व्यावहारिक सीमा-पार मार्गदर्शन',
  'Travelling from India to Nepal is simple when routes, entry points, meals, and pilgrimage logistics are clearly planned in advance.',
  'जब मार्ग, प्रवेश बिंदु, भोजन और तीर्थ व्यवस्था पहले से स्पष्ट हों तो भारत से नेपाल की यात्रा अत्यंत सहज हो जाती है।',
  '["Border pickup assistance (subject to confirmed services)", "Clear ID & border-crossing travel guidance", "Vegetarian & Indian food availability information", "Senior-friendly pilgrimage assistance for Pashupatinath & Muktinath", "100% customized travel planning from your Indian departure city"]'::jsonb,
  '["बॉर्डर पिक-अप सहायता (पुष्ट सेवाओं के अधीन)", "स्पष्ट पहचान पत्र और सीमा-प्रवेश मार्गदर्शन", "शाकाहारी और भारतीय भोजन उपलब्धता जानकारी", "पशुपतिनाथ और मुक्तिनाथ हेतु तीर्थ सहायता", "आपके भारतीय प्रस्थान शहर से 100% कस्टमाइज्ड योजना"]'::jsonb,
  null, 2, 'published'
),

-- About Us (6 CMS blocks)
(
  'about', 'introduction',
  'About UrTrip', 'UrTrip परिचय',
  'Thoughtful Nepal Journeys Designed for Guests From India',
  'भारत के मेहमानों के लिए विचारशील नेपाल यात्राएं',
  'UrTrip is an enquiry-driven Nepal travel planning platform created specifically to help Indian tourists explore Nepal comfortably, respectfully, and at their own pace.',
  'UrTrip विशेष रूप से भारतीय पर्यटकों को आरामदायक, सम्मानजनक और अपनी गति से नेपाल भ्रमण कराने के लिए बनाया गया पूछताछ-आधारित यात्रा योजना मंच है।',
  '[]'::jsonb, '[]'::jsonb, null, 1, 'published'
),
(
  'about', 'mission',
  'Our Mission', 'हमारा लक्ष्य',
  'Clear, Honest, and Personalized Travel Planning',
  'स्पष्ट, ईमानदार और व्यक्तिगत यात्रा योजना',
  'To replace confusing cookie-cutter packages with transparent, custom-built Nepal itineraries backed by clear communication and verified local ground coordination.',
  'भ्रामक तयशुदा पैकेजों के स्थान पर स्पष्ट संवाद और सत्यापित स्थानीय समन्वय के साथ पारदर्शी, कस्टम नेपाल यात्रा कार्यक्रम प्रदान करना।',
  '[]'::jsonb, '[]'::jsonb, null, 2, 'published'
),
(
  'about', 'vision',
  'Our Vision', 'हमारी दृष्टि',
  'Being the Most Trusted Cross-Border Travel Companion',
  'सबसे विश्वसनीय सीमा-पार यात्रा साथी बनना',
  'To make every spiritual pilgrimage, family holiday, and Himalayan getaway between India and Nepal feel effortless, culturally warm, and well-supported.',
  'भारत और नेपाल के बीच हर तीर्थयात्रा, पारिवारिक अवकाश और हिमालयी भ्रमण को सहज, सांस्कृतिक रूप से आत्मीय और सुव्यवस्थित बनाना।',
  '[]'::jsonb, '[]'::jsonb, null, 3, 'published'
),
(
  'about', 'why_choose',
  'Why UrTrip', 'UrTrip क्यों चुनें',
  'Enquiry-First Clarity Without Automated Pressure',
  'बिना स्वचालित दबाव के स्पष्ट व्यक्तिगत परामर्श',
  'We do not force instant online checkout. Every quotation is reviewed against your exact travel dates, departure city in India, dietary needs, and comfort level.',
  'हम तत्काल ऑनलाइन चेकआउट थोपते नहीं हैं। हर कोटेशन आपकी तिथियों, भारत के प्रस्थान शहर, भोजन प्राथमिकता और सुविधा के अनुसार तैयार किया जाता है।',
  '["Transparent quotation before any commitment", "Bilingual English & Hindi guidance", "Flexible accommodation and vehicle options"]'::jsonb,
  '["किसी भी बुकिंग से पहले पारदर्शी कोटेशन", "द्विभाषी अंग्रेजी और हिंदी मार्गदर्शन", "लचीले होटल और वाहन विकल्प"]'::jsonb,
  null, 4, 'published'
),
(
  'about', 'assistance_approach',
  'Travel Assistance Approach', 'यात्रा सहायता दृष्टिकोण',
  'Step-by-Step Support Before and During Your Trip',
  'यात्रा से पहले और दौरान चरण-दर-चरण सहायता',
  'From choosing the right entry route (fly to Kathmandu or cross via Gorakhpur–Sunauli, Raxaul, or Darbhanga) to clarifying border formalities and meal preferences, our planners guide you clearly.',
  'सही प्रवेश मार्ग चुनने से लेकर सीमा औपचारिकताओं और भोजन प्राथमिकताओं को स्पष्ट करने तक, हमारे योजनाकार हर चरण में मार्गदर्शन करते हैं।',
  '[]'::jsonb, '[]'::jsonb, null, 5, 'published'
),
(
  'about', 'local_expertise',
  'Local Expertise', 'स्थानीय विशेषज्ञता',
  'Grounded Knowledge Across Nepal''s Key Circuits',
  'नेपाल के प्रमुख मार्गों की व्यावहारिक समझ',
  'Our planning covers seasonal mountain weather in Muktinath and Pokhara, temple darshan timings in Kathmandu and Janakpur, and safari seasons in Chitwan and Lumbini.',
  'हमारी योजना मुक्तिनाथ और पोखरा के मौसमी मौसम, काठमांडू व जनकपुर के मंदिर दर्शन समय और चितवन व लुम्बिनी के सफारी सत्रों पर आधारित है।',
  '[]'::jsonb, '[]'::jsonb, null, 6, 'published'
),

-- Travel Guide (10 informative sections for Indian tourists)
(
  'travel_guide', 'documents_entry',
  'Entry Rules', 'प्रवेश नियम',
  'Travel Documents & Entry Requirements',
  'यात्रा दस्तावेज और प्रवेश आवश्यकताएं',
  'Indian citizens do not require a visa to enter Nepal. When travelling by air, carry an original valid Indian Passport or an original Voter ID card issued by the Election Commission of India. Aadhaar, PAN, and driving licences are generally not accepted as standalone air travel ID at immigration.',
  'भारतीय नागरिकों को नेपाल प्रवेश के लिए वीज़ा की आवश्यकता नहीं है। हवाई यात्रा के लिए मूल वैध भारतीय पासपोर्ट या भारत निर्वाचन आयोग द्वारा जारी मूल वोटर आईडी कार्ड साथ रखें। इमिग्रेशन पर आधार, पैन या ड्राइविंग लाइसेंस सामान्यतः मान्य नहीं होते।',
  '["Carry original Passport (6+ months validity recommended) or original Voter ID", "Children under 18 should carry passport or valid school photo ID / birth certificate with parents", "Verify latest Bureau of Immigration & airline circulars before departure"]'::jsonb,
  '["मूल पासपोर्ट या मूल वोटर आईडी साथ रखें", "18 वर्ष से कम बच्चों के लिए पासपोर्ट या फोटो स्कूल आईडी / जन्म प्रमाण पत्र रखें", "यात्रा से पहले नवीनतम एयरलाइन व इमिग्रेशन नियम अवश्य जांचें"]'::jsonb,
  '2026-12-01', 1, 'published'
),
(
  'travel_guide', 'road_connectivity',
  'Overland Routes', 'सड़क मार्ग',
  'Road Connectivity From India to Nepal',
  'भारत से नेपाल सड़क संपर्क',
  'Northern and eastern Indian cities enjoy convenient overland links to Nepal via Uttar Pradesh, Bihar, and West Bengal. Highway driving times in Nepal''s hills are longer per kilometre than plains—plan daylight travel where possible.',
  'उत्तर और पूर्वी भारत के शहर उत्तर प्रदेश, बिहार और पश्चिम बंगाल के रास्ते सड़क मार्ग से नेपाल से जुड़े हैं। पहाड़ी सड़कों पर गति कम रहती है, इसलिए दिन के उजाले में यात्रा की योजना बनाएं।',
  '["Gorakhpur to Lumbini (~3–4 hrs via Sunauli)", "Patna / Muzaffarpur to Kathmandu via Raxaul–Birgunj", "Darbhanga / Jaynagar to Janakpur", "Siliguri / NJP to Eastern Nepal via Kakarbhitta"]'::jsonb,
  '["गोरखपुर से लुम्बिनी (सुनौली मार्ग, ~3–4 घंटे)", "पटना / मुजफ्फरपुर से काठमांडू (रक्सौल–बीरगंज)", "दरभंगा / जयनगर से जनकपुर", "सिलीगुड़ी / NJP से काकरभिट्टा"]'::jsonb,
  '2026-12-01', 2, 'published'
),
(
  'travel_guide', 'air_connectivity',
  'Flights', 'हवाई संपर्क',
  'Air Connectivity Between India & Nepal',
  'भारत और नेपाल के बीच हवाई संपर्क',
  'Direct flights connect major Indian hubs—including Delhi, Mumbai, Bengaluru, Kolkata, and Varanasi—to Tribhuvan International Airport (KTM) in Kathmandu, as well as regional Indian airports near Pokhara/Bhairahawa routes.',
  'दिल्ली, मुंबई, बेंगलुरु, कोलकाता और वाराणसी सहित प्रमुख भारतीय शहरों से काठमांडू के त्रिभुवन अंतरराष्ट्रीय हवाई अड्डे (KTM) के लिए सीधी उड़ानें उपलब्ध हैं।',
  '["Compare direct flights to Kathmandu (KTM) vs. flying into Gorakhpur/Darbhanga/Bagdogra", "Domestic Nepal flights link Kathmandu with Pokhara, Janakpur, Bhairahawa (Lumbini), and Jomsom"]'::jsonb,
  '["काठमांडू (KTM) सीधी उड़ानों या गोरखपुर/दरभंगा/बागडोगरा मार्ग की तुलना करें", "नेपाल की घरेलू उड़ानें काठमांडू को पोखरा, जनकपुर, भैरहवा और जोमसोम से जोड़ती हैं"]'::jsonb,
  '2026-12-01', 3, 'published'
),
(
  'travel_guide', 'border_points',
  'Land Borders', 'सीमा प्रवेश बिंदु',
  'Major India–Nepal Border Entry Points',
  'प्रमुख भारत–नेपाल सीमा प्रवेश बिंदु',
  'Key land crossings used by Indian tourists include Sunauli (near Gorakhpur), Raxaul–Birgunj (Bihar), Panitanki–Kakarbhitta (near Siliguri), Rupaidiha–Nepalgunj, and Banbasa–Mahendranagar. Indian-registered private vehicles require temporary Nepal customs permits (Bhansar) at the border.',
  'भारतीय पर्यटकों द्वारा उपयोग किए जाने वाले प्रमुख सीमा बिंदु सुनौली (गोरखपुर), रक्सौल–बीरगंज (बिहार), पानीटंकी–काकरभिट्टा (सिलीगुड़ी), रुपईडीहा–नेपालगंज और बनबसा हैं। भारतीय पंजीकृत निजी वाहनों के लिए सीमा पर अस्थायी भंसार परमिट आवश्यक होता है।',
  '[]'::jsonb, '[]'::jsonb, '2026-12-01', 4, 'published'
),
(
  'travel_guide', 'pickup_services',
  'Transfers', 'पिक-अप सेवाएं',
  'Airport & Border Pickup Services',
  'एयरपोर्ट और बॉर्डर पिक-अप सेवाएं',
  'UrTrip coordinates private transfers from Kathmandu airport and major border points (such as Sunauli/Gorakhpur, Raxaul, and Kakarbhitta) subject to confirmed service availability and approved quotations.',
  'UrTrip काठमांडू हवाई अड्डे और प्रमुख सीमा बिंदुओं (जैसे सुनौली/गोरखपुर, रक्सौल और काकरभिट्टा) से निजी पिक-अप का समन्वय करता है, जो पुष्ट सेवा उपलब्धता और स्वीकृत कोटेशन के अधीन है।',
  '["Private vehicle class matched to your group size", "Pickup timing aligned with confirmed flight or train arrival"]'::jsonb,
  '["समूह के आकार के अनुरूप निजी वाहन श्रेणी", "पुष्ट उड़ान या ट्रेन आगमन के अनुसार पिक-अप समय"]'::jsonb,
  null, 5, 'published'
),
(
  'travel_guide', 'currency_payments',
  'Money & UPI', 'मुद्रा और भुगतान',
  'Indian Currency (INR), NPR & Digital Payments',
  'भारतीय मुद्रा (INR), NPR और डिजिटल भुगतान',
  'The Nepalese Rupee (NPR) is pegged close to 1 INR ≈ 1.60 NPR. Small-denomination Indian currency notes (INR 100 and below) are widely accepted in tourist areas, whereas higher-denomination Indian notes face regulatory restrictions—carrying NPR or exchanging at authorized counters is always safest. Selected merchants support cross-border UPI.',
  'नेपाली रुपया (NPR) लगभग 1 INR ≈ 1.60 NPR के आसपास रहता है। पर्यटक क्षेत्रों में 100 रुपये और उससे छोटे भारतीय नोट सामान्यतः स्वीकार किए जाते हैं, जबकि बड़े भारतीय नोटों पर नियामक प्रतिबंध हैं—इसलिए अधिकृत काउंटर से NPR लेना सबसे सुरक्षित है। चुनिंदा व्यापारियों पर क्रॉस-बॉर्डर UPI उपलब्ध है।',
  '["Avoid carrying high-denomination INR notes across the border due to regulatory limits", "Enable international usage on Indian debit/credit cards for ATMs and hotels", "Check latest RBI & Nepal Rastra Bank currency guidelines before travel"]'::jsonb,
  '["नियामक सीमाओं के कारण बड़े मूल्यवर्ग के भारतीय नोट ले जाने से बचें", "एटीएम और होटलों के लिए भारतीय कार्ड पर अंतरराष्ट्रीय उपयोग सक्रिय करें", "यात्रा से पहले नवीनतम RBI और नेपाल राष्ट्र बैंक दिशानिर्देश जांचें"]'::jsonb,
  '2026-12-01', 6, 'published'
),
(
  'travel_guide', 'indian_food',
  'Dining', 'भोजन विकल्प',
  'Vegetarian & Indian Food Availability',
  'शाकाहारी और भारतीय भोजन की उपलब्धता',
  'Pure vegetarian, North Indian, South Indian, and Jain-friendly meals are widely available in Kathmandu, Pokhara, Lumbini, Janakpur, and Chitwan, with familiar dal, roti, sabzi, and rice options across most tourist hubs.',
  'काठमांडू, पोखरा, लुम्बिनी, जनकपुर और चितवन में शुद्ध शाकाहारी, उत्तर भारतीय, दक्षिण भारतीय और जैन-अनुकूल भोजन आसानी से उपलब्ध है।',
  '["Let UrTrip know your dietary preferences (pure veg, no onion/garlic, Jain) during enquiry"]'::jsonb,
  '["पूछताछ के समय अपनी भोजन प्राथमिकता (शुद्ध शाकाहारी, बिना प्याज/लहसुन, जैन) अवश्य बताएं"]'::jsonb,
  null, 7, 'published'
),
(
  'travel_guide', 'best_time',
  'Seasons', 'उत्तम समय',
  'Best Time to Visit Nepal',
  'नेपाल घूमने का सबसे अच्छा समय',
  'Autumn (October–November) offers crystal-clear Himalayan views and festive energy. Spring (March–May) brings warm days and blooming rhododendrons. Winter (December–February) is ideal for Chitwan, Lumbini, and Janakpur, while Monsoon (June–August) brings lush greenery with occasional mountain cloud cover.',
  'शरद ऋतु (अक्टूबर–नवंबर) में हिमालय के स्पष्ट दर्शन होते हैं। वसंत (मार्च–मई) सुहावने मौसम के लिए उत्तम है। सर्दी (दिसंबर–फरवरी) चितवन, लुम्बिनी और जनकपुर के लिए आदर्श है, जबकि मानसून (जून–अगस्त) हरियाली लाता है।',
  '[]'::jsonb, '[]'::jsonb, null, 8, 'published'
),
(
  'travel_guide', 'budget_inr',
  'Budget Planning', 'बजट अनुमान',
  'Estimated Travel Budget in INR',
  'INR में अनुमानित यात्रा बजट',
  'Trip budgets in INR vary significantly based on road vs. flight travel, hotel category (standard, deluxe, or boutique), season, and group size. Submit an enquiry with your optional estimated budget in INR so our team can recommend realistic options without hidden surprises.',
  'INR में यात्रा बजट सड़क बनाम उड़ान, होटल श्रेणी, मौसम और समूह के आकार पर निर्भर करता है। अपने वैकल्पिक INR बजट के साथ पूछताछ भेजें ताकि हमारी टीम व्यावहारिक विकल्प सुझा सके।',
  '["Sharing family/group vehicles lowers per-person cost", "Domestic flights (Kathmandu–Pokhara / Pokhara–Jomsom) add convenience but increase budget"]'::jsonb,
  '["परिवार या समूह में वाहन साझा करने से प्रति व्यक्ति खर्च कम होता है", "घरेलू उड़ानें समय बचाती हैं पर बजट बढ़ाती हैं"]'::jsonb,
  null, 9, 'published'
),
(
  'travel_guide', 'pilgrimage_destinations',
  'Sacred Circuits', 'तीर्थ स्थल',
  'Key Pilgrimage Destinations in Nepal',
  'नेपाल के प्रमुख तीर्थ गंतव्य',
  'Indian pilgrims frequently combine Pashupatinath Temple and Budhanilkantha in Kathmandu with Muktinath Dham in Mustang, Janaki Mandir in Janakpur, and Maya Devi Temple in Lumbini.',
  'भारतीय श्रद्धालु प्रायः काठमांडू में पशुपतिनाथ व बुढानीलकंठ के साथ मुस्तांग में मुक्तिनाथ धाम, जनकपुर में जानकी मंदिर और लुम्बिनी में माया देवी मंदिर के दर्शन करते हैं।',
  '["Pashupatinath & Guhyeshwari (Kathmandu)", "Muktinath Dham & Kagbeni (Mustang)", "Janaki Mandir & Vivah Mandap (Janakpur)", "Maya Devi Temple (Lumbini)"]'::jsonb,
  '["पशुपतिनाथ और गुह्येश्वरी (काठमांडू)", "मुक्तिनाथ धाम और कागबेनी (मुस्तांग)", "जानकी मंदिर और विवाह मंडप (जनकपुर)", "माया देवी मंदिर (लुम्बिनी)"]'::jsonb,
  null, 10, 'published'
),

-- Legal & Disclosures
(
  'privacy_policy', 'overview',
  'Privacy Policy', 'गोपनीयता नीति',
  'How UrTrip Handles Customer Enquiry Data',
  'UrTrip ग्राहक पूछताछ डेटा को कैसे सुरक्षित रखता है',
  'UrTrip collects only the information you voluntarily submit in travel enquiry forms (such as your name, WhatsApp number, Indian departure city, travel dates, group size, and optional budget) strictly to prepare customized travel quotations and communicate regarding your Nepal trip request.',
  'UrTrip केवल वही जानकारी एकत्र करता है जो आप यात्रा पूछताछ फॉर्म में स्वेच्छा से देते हैं (जैसे नाम, व्हाट्सएप नंबर, भारतीय प्रस्थान शहर, तिथियां और यात्री संख्या), ताकि आपको कस्टमाइज्ड नेपाल यात्रा कोटेशन भेजा जा सके।',
  '["No customer account registration or online payment card details are collected on this website", "Enquiry records are stored securely with restricted administrator-only access", "Editable placeholder policy — finalize legal entity details via UrTrip CMS before commercial launch"]'::jsonb,
  '["इस वेबसाइट पर कोई ग्राहक खाता पंजीकरण या ऑनलाइन भुगतान कार्ड विवरण एकत्र नहीं किया जाता", "पूछताछ रिकॉर्ड केवल अधिकृत एडमिन पहुंच के साथ सुरक्षित रखे जाते हैं", "संपादन योग्य प्लेसहोल्डर नीति — व्यावसायिक लॉन्च से पहले UrTrip CMS में कानूनी विवरण अंतिम रूप दें"]'::jsonb,
  '2026-12-01', 1, 'published'
),
(
  'terms', 'overview',
  'Terms & Conditions', 'नियम एवं शर्तें',
  'Enquiry, Quotation & Itinerary Planning Terms',
  'पूछताछ, कोटेशन और यात्रा योजना संबंधी शर्तें',
  'UrTrip operates as an enquiry-driven Nepal travel planning service. Package descriptions, durations, sample accommodations, transport notes, and placeholder pricing labels displayed on this website are informational templates and do not constitute a confirmed booking or binding offer.',
  'UrTrip एक पूछताछ-आधारित नेपाल यात्रा योजना सेवा है। वेबसाइट पर दिखाए गए पैकेज विवरण, अवधि, नमूना आवास, परिवहन और प्लेसहोल्डर मूल्य सूचनात्मक टेम्पलेट हैं और अंतिम बुकिंग अनुबंध नहीं हैं।',
  '["Final pricing, hotel availability, and vehicle allocations are confirmed only in your written UrTrip quotation", "Travel documents, permits, and weather-dependent mountain flights remain subject to government and airline regulations", "Editable placeholder terms — update with registered business terms via CMS"]'::jsonb,
  '["अंतिम मूल्य, होटल उपलब्धता और वाहन आवंटन केवल आपके लिखित UrTrip कोटेशन में पुष्ट होते हैं", "यात्रा दस्तावेज, परमिट और पहाड़ी उड़ानें सरकारी व एयरलाइन नियमों के अधीन हैं", "संपादन योग्य प्लेसहोल्डर शर्तें — CMS के माध्यम से पंजीकृत व्यवसाय शर्तें जोड़ें"]'::jsonb,
  '2026-12-01', 1, 'published'
),
(
  'service_partners', 'overview',
  'Service Partner Disclosures', 'सेवा भागीदार प्रकटीकरण',
  'Third-Party Hotels, Transport & Ground Partner Disclosures',
  'तृतीय-पक्ष होटल, परिवहन और स्थानीय भागीदार प्रकटीकरण',
  'Accommodations, domestic airlines, sightseeing vehicles, border transfer providers, and local guides are fulfilled through independent service partners across Nepal. Partner names are intentionally omitted or marked as editable placeholders until verified partner agreements are finalized and published in your quotation.',
  'होटल, घरेलू उड़ानें, दर्शनीय वाहन, बॉर्डर ट्रांसफर और स्थानीय गाइड नेपाल भर के स्वतंत्र सेवा भागीदारों द्वारा प्रदान किए जाते हैं। सत्यापित अनुबंध अंतिम रूप लेने तक भागीदार नाम प्लेसहोल्डर के रूप में रखे गए हैं।',
  '["No unverified hotel or transport brand claims are displayed", "Verified partner details are shared transparently in individual written quotations", "Editable via UrTrip CMS"]'::jsonb,
  '["कोई भी असत्यापित होटल या परिवहन दावा प्रदर्शित नहीं किया जाता", "सत्यापित भागीदार विवरण व्यक्तिगत लिखित कोटेशन में पारदर्शी रूप से साझा किए जाते हैं", "UrTrip CMS के माध्यम से संपादन योग्य"]'::jsonb,
  '2026-12-01', 1, 'published'
)
on conflict (page_key, block_key) do nothing;
