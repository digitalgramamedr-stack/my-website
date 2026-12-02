import type { B2BServiceType, Branch, FranchisePlan } from "@/types/database";

export const HQ_INFO = {
  brandMl: "ഡിജിറ്റൽ ഗ്രാമം CSC",
  brandEn: "Digital Gramam CSC",
  ownerMl: "മിഥുൻ ലാൽ വി ബി",
  ownerEn: "Midhun Lal V B",
  phone: "04872083582",
  phoneDisplay: "0487 2083582",
  whatsapp: "917356437712",
  whatsappDisplay: "+91 73564 37712",
  email: "digitalgramamcsc@gmail.com",
  addressMl: "ഡിജിറ്റൽ ഗ്രാമം സിഎസ്ഇ, എടക്കളത്തൂർ, പി.ഒ എടക്കളത്തൂർ, തൃശൂർ, കേരള - 680552",
  addressEn: "Digital Gramam CSC, Edakkalathur, PO Edakkalathur, Thrissur, Kerala - 680552",
  upiId: "7356437712@upi",
  upiName: "Digital Gramam CSC Edakkalathur HQ",
};

export const KERALA_DISTRICTS: { en: string; ml: string; code: string }[] = [
  { en: "Thiruvananthapuram", ml: "തിരുവനന്തപുരം", code: "TVM" },
  { en: "Kollam", ml: "കൊല്ലം", code: "KLM" },
  { en: "Pathanamthitta", ml: "പത്തനംതിട്ട", code: "PTA" },
  { en: "Alappuzha", ml: "ആലപ്പുഴ", code: "ALP" },
  { en: "Kottayam", ml: "കോട്ടയം", code: "KTM" },
  { en: "Idukki", ml: "ഇടുക്കി", code: "IDK" },
  { en: "Ernakulam", ml: "എറണാകുളം", code: "EKM" },
  { en: "Thrissur", ml: "തൃശൂർ", code: "TSR" },
  { en: "Palakkad", ml: "പാലക്കാട്", code: "PKD" },
  { en: "Malappuram", ml: "മലപ്പുറം", code: "MLP" },
  { en: "Kozhikode", ml: "കോഴിക്കോട്", code: "KKD" },
  { en: "Wayanad", ml: "വയനാട്", code: "WYD" },
  { en: "Kannur", ml: "കണ്ണൂർ", code: "KNR" },
  { en: "Kasaragod", ml: "കാസർഗോഡ്", code: "KSD" },
];

export const FRANCHISE_PLANS: {
  id: FranchisePlan;
  titleEn: string;
  titleMl: string;
  price: string;
  gstNote: string;
  badge: string;
  highlight?: boolean;
  features: { en: string; ml: string }[];
}[] = [
  {
    id: "Basic Partner Plan - ₹6999",
    titleEn: "Basic Partner Plan",
    titleMl: "ബേസിക് പാർട്ണർ പ്ലാൻ",
    price: "₹6,999",
    gstNote: "+ GST (One-time Setup)",
    badge: "Best for Existing Shops",
    features: [
      {
        en: "Official Digital Gramam Brand Authorization & Certificate",
        ml: "ഔദ്യോഗിക ഡിജിറ്റൽ ഗ്രാമം ബ്രാൻഡ് അംഗീകാരവും സർട്ടിഫിക്കറ്റും",
      },
      {
        en: "Shop Flex, Signboard & Visiting Card Ready Designs",
        ml: "കടയുടെ ഫ്ലെക്സ്, ബോർഡ്, വിസിറ്റിംഗ് കാർഡ് ഡിസൈനുകൾ",
      },
      {
        en: "Official Branch Listing on digitalgramam.in Locator",
        ml: "digitalgramam.in വെബ്സൈറ്റിൽ ഔദ്യോഗിക ബ്രാഞ്ച് ലിസ്റ്റിംഗ്",
      },
      {
        en: "Malayalam/English DTP Template Vault & Digital Portal Access",
        ml: "മലയാളം/ഇംഗ്ലീഷ് ഡി.ടി.പി ടെംപ്ലേറ്റ് & പോർട്ടൽ ആക്സസ്",
      },
      {
        en: "Wholesale B2B Printing Support (PVC Cards, Stamps, Frames) from HQ",
        ml: "ഹെഡ് ഓഫീസിൽ നിന്ന് ഹോൾസെയിൽ നിരക്കിൽ പി.വി.സി കാർഡ് & പ്രിന്റിംഗ്",
      },
      {
        en: "UTIITSL PAN (PSA) & BBPS Bill Payment ID Onboarding Guidance",
        ml: "UTI PAN (PSA) / BBPS ഐഡി ഓൺബോർഡിംഗ് മാർഗ്ഗനിർദ്ദേശം",
      },
    ],
  },
  {
    id: "Complete Startup Plan - ₹14999",
    titleEn: "Complete Startup Plan",
    titleMl: "കംപ്ലീറ്റ് സ്റ്റാർട്ടപ്പ് പ്ലാൻ",
    price: "₹14,999",
    gstNote: "+ GST (All-Inclusive)",
    badge: "Most Popular • ₹1,000 Free Wallet",
    highlight: true,
    features: [
      {
        en: "Everything included in the Basic Partner Plan",
        ml: "ബേസിക് പാർട്ണർ പ്ലാനിലെ എല്ലാ സൗകര്യങ്ങളും ഉൾപ്പെടുന്നു",
      },
      {
        en: "5-Day Practical Hands-On Training (K-Smart, e-District Revenue/Panchayat, Scholarships, MVD, DTP & Photoshop)",
        ml: "5 ദിവസത്തെ പ്രായോഗിക പരിശീലനം (കെ-സ്മാർട്ട്, വില്ലേജ്/പഞ്ചായത്ത്, സ്കോളർഷിപ്പ്, MVD, DTP, ഫോട്ടോഷോപ്പ്)",
      },
      {
        en: "Complete Startup Marketing Kit (Standee Design, Social Media Posters, Service Rate Chart)",
        ml: "സ്റ്റാർട്ടപ്പ് മാർക്കറ്റിംഗ് കിറ്റ് (പോസ്റ്ററുകൾ, സർവീസ് റേറ്റ് ചാർട്ട്, ബ്രോഷർ)",
      },
      {
        en: "₹1,000 Free B2B Partner Wallet Credit on Activation",
        ml: "ബ്രാഞ്ച് ആക്ടിവേഷനിൽ ₹1,000 സൗജന്യ B2B വാലറ്റ് ക്രെഡിറ്റ്",
      },
      {
        en: "Dedicated WhatsApp Priority Tech Support from Edakkalathur HQ",
        ml: "എടക്കളത്തൂർ ഹെഡ് ഓഫീസിൽ നിന്ന് പ്രത്യേക വാട്സാപ്പ് ടെക് സപ്പോർട്ട്",
      },
    ],
  },
];

export const B2B_SERVICE_PRICING: Record<
  B2BServiceType,
  { unitPrice: number; unitLabel: string; descriptionMl: string; minQty: number }
> = {
  "PVC ID Card": {
    unitPrice: 35,
    unitLabel: "per PVC card",
    descriptionMl: "ഹൈ-ക്വാളിറ്റി 800 മൈക്രോൺ ഫ്യൂസ്ഡ് PVC സ്മാർട്ട് കാർഡ് പ്രിന്റിംഗ്",
    minQty: 1,
  },
  "School ID Card": {
    unitPrice: 45,
    unitLabel: "per set (Card + Lanyard + Holder)",
    descriptionMl: "സ്കൂൾ/കോളേജ് ഐഡി കാർഡ്, പ്രിന്റഡ് ടാഗ്, ഹോൾഡർ സഹിതം",
    minQty: 10,
  },
  "Rubber Stamp": {
    unitPrice: 120,
    unitLabel: "per pre-inked flash stamp",
    descriptionMl: "പ്രീ-ഇങ്ക്ഡ് ഫ്ലാഷ് സീൽ / റൗണ്ട് സീൽ / ഒപ്പ് സീൽ നിർമ്മാണം",
    minQty: 1,
  },
  "Bulk DTP/Print": {
    unitPrice: 5,
    unitLabel: "per sheet / print unit",
    descriptionMl: "ബൾക്ക് കളർ പ്രിന്റിംഗ്, നോട്ടീസ്, ബ്രോഷർ, വിസിറ്റിംഗ് കാർഡ്",
    minQty: 10,
  },
  "PAN Coupon Topup": {
    unitPrice: 107,
    unitLabel: "per UTI PSA e-Coupon",
    descriptionMl: "UTIITSL PSA പോർട്ടലിലേക്കുള്ള പാൻ കാർഡ് കൂപ്പൺ ടോപ്പപ്പ്",
    minQty: 1,
  },
};

export const FALLBACK_HQ_BRANCH: Branch = {
  id: "hq-edakkalathur-fallback",
  owner_id: null,
  branch_code: "DG-TSR-01",
  branch_name: "Digital Gramam CSC - Edakkalathur HQ",
  district: "Thrissur",
  location: "Edakkalathur",
  address: HQ_INFO.addressEn,
  phone: HQ_INFO.phone,
  wallet_balance: 0,
  is_active: true,
  created_at: new Date().toISOString(),
};

export const PARTNER_PORTAL_DIRECTORY = [
  {
    name: "K-SMART Kerala (LSGD)",
    ml: "കെ-സ്മാർട്ട് പഞ്ചായത്ത്/മുനിസിപ്പാലിറ്റി പോർട്ടൽ",
    url: "https://ksmart.lsgkerala.gov.in/",
    category: "LSGD / Panchayat",
    tip: "Birth, Death, Marriage Video KYC, Property Tax, Trade License & Building Permit",
  },
  {
    name: "e-District Kerala",
    ml: "ഇ-ഡിസ്ട്രിക്ട് വില്ലേജ് ഓഫീസ് സർട്ടിഫിക്കറ്റുകൾ",
    url: "https://edistrict.kerala.gov.in/",
    category: "Revenue",
    tip: "Income, Caste, Nativity, Non-Creamy Layer, Possession, Legal Heirship",
  },
  {
    name: "ReLIS Revenue Land Tax Portal",
    ml: "ഭൂനികുതി, പോക്കുവരവ് & തണ്ടപ്പേര് പോർട്ടൽ",
    url: "https://www.revenue.kerala.gov.in/",
    category: "Revenue",
    tip: "Online Land Tax Payment, BTR / Thandaper Copy, Pokkuvaravu & Form 5/6",
  },
  {
    name: "KSEB Quick Pay (No Registered Mobile Needed)",
    ml: "കെ.എസ്.ഇ.ബി ക്വിക്ക് പേ (മൊബൈൽ രജിസ്ട്രേഷൻ ഇല്ലാതെ ബിൽ അടവ്)",
    url: "https://wss.kseb.in/selfservices/quickpay",
    category: "Utility",
    tip: "Enter 13-digit Consumer Number directly to fetch & pay KSEB electricity bill instantly",
  },
  {
    name: "UTIITSL PSA Agent Login",
    ml: "യു.ടി.ഐ പാൻ കാർഡ് (PSA) ഏജന്റ് ലോഗിൻ",
    url: "https://www.psaonline.utiitsl.com/",
    category: "PAN / Identity",
    tip: "New PAN 49A, Corrections, Minor to Major PAN & Coupon balance management",
  },
  {
    name: "e-Grantz 3.0 Kerala Scholarship",
    ml: "ഇ-ഗ്രാന്റ്സ് സ്കോളർഷിപ്പ് പോർട്ടൽ",
    url: "https://egrantz.kerala.gov.in/",
    category: "Education",
    tip: "SC / ST / OBC / OEC Post-matric scholarship applications & Aadhaar seeding check",
  },
  {
    name: "National Scholarship Portal (NSP)",
    ml: "നാഷണൽ സ്കോളർഷിപ്പ് പോർട്ടൽ (NSP)",
    url: "https://scholarships.gov.in/",
    category: "Education",
    tip: "Central Sector, Minority, NMMS, Pragati & OTR student registration",
  },
  {
    name: "Parivahan Sarathi & Vahan (MVD)",
    ml: "മോട്ടോർ വാഹന വകുപ്പ് (ലൈസൻസ് & വാഹൻ)",
    url: "https://parivahan.gov.in/",
    category: "Transport",
    tip: "Learners (LLR), DL Renewal, Ownership Transfer, HP Cancellation & e-Challan",
  },
  {
    name: "Civil Supplies Kerala (Ration Card)",
    ml: "സിവിൽ സപ്ലൈസ് റേഷൻ കാർഡ് ഓൺലൈൻ സേവനങ്ങൾ",
    url: "https://ecitizen.civilsupplieskerala.gov.in/",
    category: "Civil Supplies",
    tip: "New Card, Split Card, Member Addition/Deletion, Card Conversion & e-KYC",
  },
];

export const DTP_DOWNLOAD_TEMPLATES = [
  {
    id: "rent-agreement-ml",
    title: "വാടകക്കരാർ മാതൃക (Residential/Shop Rent Agreement - ML & EN)",
    category: "Legal DTP Template",
    format: ".TXT / Copy-Ready",
    content: `വാടകക്കരാർ (RENT AGREEMENT)

ഈ വാടകക്കരാർ 2026 ______ മാസം ___ തീയതി തൃശൂർ ജില്ലയിൽ _________ താലൂക്കിൽ _________ വില്ലേജിൽ താമസിക്കുന്ന _________ (വയസ്സ് ___, ആധാർ നമ്പർ: _____________) (ഇനിമുതൽ 'ഒന്നാം കക്ഷി / കെട്ടിട ഉടമ' എന്ന് വിളിക്കപ്പെടും) എന്നയാളും,

_________ ജില്ലയിൽ _________ വില്ലേജിൽ താമസിക്കുന്ന _________ (വയസ്സ് ___, ആധാർ നമ്പർ: _____________) (ഇനിമുതൽ 'രണ്ടാം കക്ഷി / വാടകക്കാരൻ' എന്ന് വിളിക്കപ്പെടും) എന്നയാളും തമ്മിൽ എഴുതി ഒപ്പുവെയ്ക്കുന്ന കരാർ:

1. ഒന്നാം കക്ഷിയുടെ ഉടമസ്ഥതയിലുള്ള _________ പഞ്ചായത്ത്/മുനിസിപ്പാലിറ്റി വാർഡ് ___ കെട്ടിട നമ്പർ ___ ആയ കെട്ടിടം 11 മാസത്തേക്ക് പ്രതിമാസം ₹_______/- വാടകയ്ക്ക് രണ്ടാം കക്ഷിക്ക് നൽകുന്നു.
2. സെക്യൂരിറ്റി അഡ്വാൻസ് തുകയായി ₹_______/- ഒന്നാം കക്ഷി കൈപ്പറ്റിയിരിക്കുന്നു.
3. വൈദ്യുതി ബിൽ, കുടിവെള്ള ബിൽ എന്നിവ രണ്ടാം കക്ഷി കൃത്യമായി അടയ്‌ക്കേണ്ടതാണ്.
4. കരാർ കാലാവധി അവസാനിക്കുമ്പോൾ കെട്ടിടം കേടുപാടുകൾ കൂടാതെ തിരികെ ഏൽപ്പിക്കേണ്ടതാണ്.

ഒന്നാം കക്ഷി ഒപ്പ്: _______________        രണ്ടാം കക്ഷി ഒപ്പ്: _______________
സാക്ഷികൾ: 1) _______________              2) _______________`,
  },
  {
    id: "one-and-same-affidavit",
    title: "ഏക വ്യക്തി സത്യവാങ്മൂലം (One and the Same Person Affidavit)",
    category: "Affidavit Template",
    format: ".TXT / Copy-Ready",
    content: `സത്യവാങ്മൂലം (AFFIDAVIT - ONE AND THE SAME PERSON)

ഞാൻ, _______________________, മകൻ/മകൾ/ഭാര്യ _______________________, വയസ്സ് ___, താമസം _____________________________________________, പിൻകോഡ്: _________, ഇതിനാൽ സത്യപ്രതിജ്ഞ ചെയ്തു ബോധിപ്പിക്കുന്നത്:

1. എന്റെ എസ്.എസ്.എൽ.സി ബുക്ക് / ആധാർ കാർഡിൽ എന്റെ പേര് "_______________________" എന്നാണ് രേഖപ്പെടുത്തിയിട്ടുള്ളത്.
2. എന്നാൽ എന്റെ _______________ (രേഖയുടെ പേര്) എന്ന രേഖയിൽ എന്റെ പേര് "_______________________" എന്നാണ് രേഖപ്പെടുത്തിയിട്ടുള്ളത്.
3. മേൽപ്പറഞ്ഞ രണ്ട് പേരുകളിലും അറിയപ്പെടുന്നത് ഒരേ വ്യക്തിയായ ഞാൻ തന്നെയാണെന്ന് ഇതിനാൽ സത്യവാങ്മൂലം ചെയ്യുന്നു.

സ്ഥലം: _______________
തീയതി: _______________                    അപേക്ഷകന്റെ ഒപ്പ്: _______________`,
  },
  {
    id: "consent-noc-letter",
    title: "കെട്ടിട ഉടമയുടെ സമ്മതപത്രം (Building Owner Consent / Trade License NOC)",
    category: "Panchayat / K-Smart NOC",
    format: ".TXT / Copy-Ready",
    content: `സമ്മതപത്രം (CONSENT LETTER / NO OBJECTION CERTIFICATE)

സെക്രട്ടറി,
__________________ ഗ്രാമപഞ്ചായത്ത് / മുനിസിപ്പാലിറ്റി.

സർ,
വിഷയം: കെട്ടിട നമ്പർ ___/___ ൽ സ്ഥാപനം തുടങ്ങുന്നതിനുള്ള സമ്മതപത്രം.

എന്റെ ഉടമസ്ഥതയിലുള്ള __________________ ഗ്രാമപഞ്ചായത്ത് വാർഡ് ___ കെട്ടിട നമ്പർ ___ എന്ന മുറിയിൽ ശ്രീ/ശ്രീമതി __________________ എന്നയാൾക്ക് __________________ എന്ന സ്ഥാപനം പ്രവർത്തിപ്പിക്കുന്നതിനും പഞ്ചായത്ത് വ്യാപാര ലൈസൻസ് (D&O License) / വൈദ്യുതി കണക്ഷൻ / ഉദ്യം രജിസ്ട്രേഷൻ എടുക്കുന്നതിനും എനിക്ക് യാതൊരു എതിർപ്പുമില്ല എന്ന് ഇതിനാൽ സമ്മതപത്രം നൽകുന്നു.

സ്ഥലം: _______________                      കെട്ടിട ഉടമയുടെ പേര് & ഒപ്പ്: _______________
തീയതി: _______________                      ഫോൺ നമ്പർ: _______________`,
  },
  {
    id: "shop-flex-specs",
    title: "Digital Gramam Authorized Shop Flex & Signboard Brand Kit Guide",
    category: "Shop Branding Specs",
    format: ".TXT / Print Spec",
    content: `DIGITAL GRAMAM CSC — AUTHORIZED FRANCHISE SIGNBOARD & FLEX BRAND GUIDE
========================================================================
Primary Brand Colors:
- Royal Blue:    #003DA5 (CMYK: 100, 75, 0, 0)
- Emerald Green: #009E49 (CMYK: 95, 0, 100, 0)
- Pixel Gold:    #F59E0B (CMYK: 0, 38, 100, 0)

Recommended Flex Sizes:
1. Main Front Signboard: 10ft x 3ft (Star Flex / LED Backlit Board)
   - Top Left: Official DG Logo + "ഡിജിറ്റൽ ഗ്രാമം CSC (DIGITAL GRAMAM)"
   - Center Highlights: e-District | K-SMART | Passport | PAN | Ration Card | Scholarships | DigiPrint
   - Bottom Strip: Authorized Branch Code (e.g., DG-XXX-01) | Phone | WhatsApp | www.digitalgramam.in
2. Side Standee / Roll-up Banner: 6ft x 3ft
3. Service Rate Chart (A3 Glossy Poster inside shop)

For ready-to-print CorelDRAW (.CDR) / Photoshop (.PSD) files customized with your Branch Code & Phone:
WhatsApp Edakkalathur HQ: +91 73564 37712`,
  },
];
