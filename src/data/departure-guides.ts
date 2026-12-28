import type { Locale } from "@/types/database";

export interface DepartureCityGuide {
  slug: "gorakhpur" | "delhi" | "lucknow";
  city_en: string;
  city_hi: string;
  seoTitle_en: string;
  seoTitle_hi: string;
  seoDescription_en: string;
  seoDescription_hi: string;
  headline_en: string;
  headline_hi: string;
  intro_en: string;
  intro_hi: string;
  routeSummary_en: string;
  routeSummary_hi: string;
  transportModes_en: string[];
  transportModes_hi: string[];
  recommendedSlugs: string[];
  tips_en: string;
  tips_hi: string;
}

export const DEPARTURE_CITY_GUIDES: DepartureCityGuide[] = [
  {
    slug: "gorakhpur",
    city_en: "Gorakhpur",
    city_hi: "गोरखपुर",
    seoTitle_en: "Nepal Tour Package From Gorakhpur | Road & Border Trips — UrTrip",
    seoTitle_hi: "गोरखपुर से नेपाल टूर पैकेज | सड़क और बॉर्डर यात्रा — UrTrip",
    seoDescription_en:
      "Plan a customized Nepal tour package from Gorakhpur via Sunauli border to Lumbini, Pokhara, Chitwan, Kathmandu, and Muktinath with UrTrip.",
    seoDescription_hi:
      "गोरखपुर से सुनौली सीमा के रास्ते लुम्बिनी, पोखरा, चितवन, काठमांडू और मुक्तिनाथ के लिए कस्टमाइज्ड नेपाल टूर पैकेज की योजना बनाएं।",
    headline_en: "Nepal Tour Package From Gorakhpur",
    headline_hi: "गोरखपुर से नेपाल टूर पैकेज",
    intro_en:
      "Gorakhpur is India's most popular rail and road gateway for entering Nepal via the Sunauli–Belahiya border (~95 km, ~2.5–3 hours). It connects directly to Lumbini, Chitwan, Pokhara, and Kathmandu without requiring international airfare.",
    intro_hi:
      "गोरखपुर सुनौली–बेलहिया सीमा (~95 किमी, ~2.5–3 घंटे) के रास्ते नेपाल प्रवेश के लिए भारत का सबसे लोकप्रिय रेल और सड़क प्रवेश द्वार है। यहाँ से बिना अंतरराष्ट्रीय हवाई किराए के लुम्बिनी, चितवन, पोखरा और काठमांडू आसानी से पहुंचा जा सकता है।",
    routeSummary_en: "Gorakhpur Junction / Airport → Sunauli Border (~95 km) → Lumbini (~1 hr) or Pokhara (~6–7 hrs) or Chitwan (~4–5 hrs).",
    routeSummary_hi: "गोरखपुर जंक्शन / एयरपोर्ट → सुनौली बॉर्डर (~95 किमी) → लुम्बिनी (~1 घंटा), चितवन (~4–5 घंटे) या पोखरा (~6–7 घंटे)।",
    transportModes_en: [
      "Arrive at Gorakhpur Junction (major trains from Delhi, Mumbai, Kolkata, Lucknow) or Gorakhpur Airport (GOP)",
      "Pre-arranged Sunauli border pickup subject to confirmed UrTrip itinerary",
      "Private AC car, SUV, or Tempo Traveller for family and pilgrimage circuits",
      "Optional domestic flight from Bhairahawa (BWA) near Sunauli to Kathmandu or Pokhara",
    ],
    transportModes_hi: [
      "गोरखपुर जंक्शन (दिल्ली, मुंबई, कोलकाता, लखनऊ से सीधी ट्रेनें) या गोरखपुर एयरपोर्ट (GOP) आगमन",
      "पुष्ट UrTrip कार्यक्रम के अनुसार सुनौली बॉर्डर पिक-अप सहायता",
      "परिवार और तीर्थ यात्रा के लिए निजी AC कार, SUV या ट्रैवलर",
      "भैरहवा (BWA) से काठमांडू या पोखरा के लिए वैकल्पिक घरेलू उड़ान",
    ],
    recommendedSlugs: [
      "complete-nepal-experience",
      "nepal-family-holiday",
      "muktinath-pilgrimage-tour",
      "customized-nepal-tour",
    ],
    tips_en:
      "Carry original Voter ID or Passport even when crossing overland by road, and keep smaller INR notes or NPR handy at Sunauli.",
    tips_hi:
      "सड़क मार्ग से सीमा पार करते समय भी मूल वोटर आईडी या पासपोर्ट साथ रखें और छोटे भारतीय नोट या NPR रखें।",
  },
  {
    slug: "delhi",
    city_en: "Delhi",
    city_hi: "दिल्ली",
    seoTitle_en: "Nepal Tour Package From Delhi | Flights & Road Trips — UrTrip",
    seoTitle_hi: "दिल्ली से नेपाल टूर पैकेज | उड़ान और सड़क यात्रा — UrTrip",
    seoDescription_en:
      "Explore customizable Nepal tour packages from Delhi for Pashupatinath Darshan, Pokhara, Muktinath, and family holidays with personalized INR quotes.",
    seoDescription_hi:
      "दिल्ली से पशुपतिनाथ दर्शन, पोखरा, मुक्तिनाथ और पारिवारिक अवकाश के लिए कस्टमाइज्ड नेपाल टूर पैकेज देखें।",
    headline_en: "Nepal Tour Package From Delhi",
    headline_hi: "दिल्ली से नेपाल टूर पैकेज",
    intro_en:
      "Travellers from Delhi NCR have the fastest air access to Kathmandu (~1 hour 40 minutes direct flight from IGI Airport) alongside convenient train + road combinations via Gorakhpur or Banbasa.",
    intro_hi:
      "दिल्ली NCR के यात्रियों के लिए IGI एयरपोर्ट से काठमांडू की सीधी उड़ान (~1 घंटे 40 मिनट) के साथ गोरखपुर या बनबसा मार्ग से ट्रेन + सड़क यात्रा का सुविधाजनक विकल्प उपलब्ध है।",
    routeSummary_en: "Option 1: Direct Flight DEL → Kathmandu (KTM). Option 2: Overnight Train/Flight Delhi → Gorakhpur → Sunauli Border → Nepal Circuit.",
    routeSummary_hi: "विकल्प 1: सीधी उड़ान DEL → काठमांडू (KTM)। विकल्प 2: ट्रेन/उड़ान दिल्ली → गोरखपुर → सुनौली बॉर्डर → नेपाल सर्किट।",
    transportModes_en: [
      "Daily direct flights from New Delhi (DEL) to Kathmandu (KTM) — ideal for 3 to 5-day weekend & spiritual trips",
      "Rail/flight to Gorakhpur + private road circuit for budget-conscious multi-city family holidays",
      "Airport reception in Kathmandu and tailored Pashupatinath / Pokhara transfers",
    ],
    transportModes_hi: [
      "नई दिल्ली (DEL) से काठमांडू (KTM) के लिए दैनिक सीधी उड़ानें — 3 से 5 दिन की यात्रा के लिए उत्तम",
      "किफायती पारिवारिक यात्रा के लिए गोरखपुर तक ट्रेन/उड़ान + निजी सड़क मार्ग",
      "काठमांडू एयरपोर्ट पर स्वागत और पशुपतिनाथ / पोखरा स्थानांतरण",
    ],
    recommendedSlugs: [
      "nepal-weekend-tour",
      "kathmandu-spiritual-tour",
      "kathmandu-pokhara-tour",
      "muktinath-pilgrimage-tour",
    ],
    tips_en:
      "Air passengers departing Delhi MUST carry an original valid Indian Passport or original Voter ID (EPIC) issued by ECI.",
    tips_hi:
      "दिल्ली से हवाई यात्रा करने वाले यात्रियों के पास मूल वैध भारतीय पासपोर्ट या मूल वोटर आईडी (EPIC) होना अनिवार्य है।",
  },
  {
    slug: "lucknow",
    city_en: "Lucknow",
    city_hi: "लखनऊ",
    seoTitle_en: "Nepal Tour Package From Lucknow | Family & Pilgrimage Tours — UrTrip",
    seoTitle_hi: "लखनऊ से नेपाल टूर पैकेज | पारिवारिक और तीर्थ यात्रा — UrTrip",
    seoDescription_en:
      "Discover Nepal tour packages from Lucknow by road via Sunauli or Nepalgunj—covering Lumbini, Pokhara, Kathmandu, Chitwan, and Muktinath.",
    seoDescription_hi:
      "लखनऊ से सुनौली या नेपालगंज के रास्ते लुम्बिनी, पोखरा, काठमांडू, चितवन और मुक्तिनाथ के लिए नेपाल टूर पैकेज की योजना बनाएं।",
    headline_en: "Nepal Tour Package From Lucknow",
    headline_hi: "लखनऊ से नेपाल टूर पैकेज",
    intro_en:
      "Located just ~275 km from Gorakhpur and ~180 km from Rupaidiha–Nepalgunj, Lucknow is an ideal starting point for comfortable road trips and senior-friendly family pilgrimages into Nepal.",
    intro_hi:
      "गोरखपुर से ~275 किमी और रुपईडीहा–नेपालगंज से ~180 किमी की दूरी पर स्थित लखनऊ से सड़क मार्ग द्वारा आरामदायक पारिवारिक और तीर्थ यात्राएं अत्यंत सुगम हैं।",
    routeSummary_en: "Lucknow → Ayodhya/Gorakhpur → Sunauli Border → Lumbini → Pokhara → Kathmandu (or via Rupaidiha for Western Nepal).",
    routeSummary_hi: "लखनऊ → अयोध्या/गोरखपुर → सुनौली बॉर्डर → लुम्बिनी → पोखरा → काठमांडू (या रुपईडीहा मार्ग)।",
    transportModes_en: [
      "Overland road circuit via Gorakhpur–Sunauli (~5–6 hours drive to the border)",
      "Rail from Lucknow to Gorakhpur + private Nepal vehicle pickup at Sunauli (subject to confirmation)",
      "Flexible multi-city loops combining Ayodhya/Gorakhpur with Lumbini, Pokhara, and Pashupatinath",
    ],
    transportModes_hi: [
      "गोरखपुर–सुनौली के रास्ते सड़क यात्रा (सीमा तक ~5–6 घंटे की ड्राइव)",
      "लखनऊ से गोरखपुर ट्रेन + सुनौली बॉर्डर पर निजी नेपाल वाहन पिक-अप (पुष्टि के अधीन)",
      "अयोध्या/गोरखपुर के साथ लुम्बिनी, पोखरा और पशुपतिनाथ का लचीला मार्ग",
    ],
    recommendedSlugs: [
      "nepal-family-holiday",
      "kathmandu-pokhara-tour",
      "complete-nepal-experience",
      "customized-nepal-tour",
    ],
    tips_en:
      "For multi-generational families from Lucknow, starting via Sunauli–Lumbini keeps day-one travel gentle before heading into Pokhara's hills.",
    tips_hi:
      "लखनऊ से आने वाले परिवारों के लिए सुनौली–लुम्बिनी मार्ग से शुरुआत पहले दिन के सफर को आरामदायक बनाती है।",
  },
];

export function getDepartureCityGuide(
  citySlug: string
): DepartureCityGuide | undefined {
  return DEPARTURE_CITY_GUIDES.find((c) => c.slug === citySlug);
}

export function getLocalizedCityField<K extends keyof DepartureCityGuide>(
  guide: DepartureCityGuide,
  baseKey: string,
  locale: Locale
): DepartureCityGuide[K] {
  return guide[`${baseKey}_${locale}` as K];
}
