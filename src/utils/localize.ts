import { AppLanguage, Product, StoreSettings } from '../types';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const EN_DIGITS = '0123456789';

export function toBnDigits(input: string | number): string {
  return String(input ?? '').replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function toAsciiDigits(input: string | number): string {
  return String(input ?? '').replace(/[০-৯]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d);
    return idx >= 0 ? EN_DIGITS[idx] : d;
  });
}

export function formatLocalizedNumber(input: string | number, lang: AppLanguage): string {
  return lang === 'bn' ? toBnDigits(input) : toAsciiDigits(input);
}

export function hasBengaliChars(text: string): boolean {
  return /[\u0980-\u09FF]/.test(String(text || ''));
}

// Complete category translations (bn -> en)
const CATEGORY_BN_TO_EN: Record<string, string> = {
  'মোবাইল ও এক্সেসরিজ': 'Mobile & Accessories',
  'পার্সোনাল কেয়ার': 'Personal Care',
  'পার্সোনাল কেয়ার': 'Personal Care',
  'ফ্যাশন': 'Fashion',
  'পোশাক': 'Clothing',
  'মনিহারি': 'Accessories & Jewelry',
  'অফিস ও স্টেশনারি': 'Office & Stationery',
  'ইলেকট্রনিক্স': 'Electronics',
  'হোম ডেকোর': 'Home Decor',
  'বেল্ট': 'Belts',
  'মানিব্যাগ': 'Wallets',
  'চশমা': 'Eyewear',
  'সকল প্রোডাক্ট': 'All Products',
  'সকল পণ্য': 'All Products',
  // Sub-categories
  'হেডফোন ও সাউন্ড': 'Headphones & Audio',
  'চার্জার ফ্যান ও মিনি ফ্যান': 'Charger & Mini Fans',
  'মাল্টিপ্লাগ ও রিমোট': 'Multiplugs & Remotes',
  'ইউএসবি হাব ও গ্যাজেট': 'USB Hubs & Gadgets',
  'সোল্ডারিং ও টুলস': 'Soldering & Tools',
  'লাইট ও অন্যান্য': 'Lights & Others',
  // Variants
  'সাইজ': 'Size',
  'কালার': 'Color',
  'মডেল': 'Model',
  'ওজন / পরিমাণ': 'Weight / Quantity',
  'লাল': 'Red',
  'কালো': 'Black',
  'সাদা': 'White',
  'সবুজ': 'Green',
  'হলুদ': 'Yellow',
  'নীল': 'Blue',
  'স্ট্যান্ডার্ড': 'Standard',
  'প্রো': 'Pro',
  'আল্ট্রা': 'Ultra',
  '২৫০ গ্রাম': '250g',
  '৫০০ গ্রাম': '500g',
  '১ কেজি': '1kg',
  // Delivery labels
  'ঢাকার ভেতরে': 'Inside Dhaka',
  'সারা বাংলাদেশ': 'All Over Bangladesh',
  'ঢাকা, বাংলাদেশ': 'Dhaka, Bangladesh',
  'আপনার বিশ্বস্ত অনলাইন শপ': 'Your Trusted Online Shop',
  'পোস্ট অফিস ডেলিভারি': 'Post Office Delivery',
};

const CATEGORY_EN_TO_BN: Record<string, string> = {};
Object.entries(CATEGORY_BN_TO_EN).forEach(([bn, en]) => {
  if (!CATEGORY_EN_TO_BN[en.toLowerCase()]) {
    CATEGORY_EN_TO_BN[en.toLowerCase()] = bn;
  }
});

// Product ID dictionary for instant 100% accurate bilingual conversion of default catalog
const PRODUCT_I18N_BY_ID: Record<number, { titleEn: string; descEn: string }> = {
  101: {
    titleEn: 'Headphones',
    descEn: 'High-quality sound and deep bass premium headphones. Comfortable for long sessions and built to last.',
  },
  102: {
    titleEn: 'Wrist Watch',
    descEn: 'Modern and stylish wristwatch suitable for both casual and formal outfits.',
  },
  103: {
    titleEn: 'Cotton Undergarments (All Types)',
    descEn: '100% soft cotton and breathable fabric undergarments available in all sizes.',
  },
  104: {
    titleEn: 'Electronic Essentials',
    descEn: 'Reliable everyday electronic gadgets and home utility items.',
  },
  105: {
    titleEn: 'Mobile Charger',
    descEn: 'Fast-charging safe and durable mobile charger with built-in over-voltage protection.',
  },
  106: {
    titleEn: 'Rechargeable Charger Fan & Mini Fan',
    descEn: 'Powerful battery backup rechargeable charger fan and portable mini fan ideal for load-shedding.',
  },
  107: {
    titleEn: 'Digital Calculator',
    descEn: 'Accurate and durable digital calculator for shops, offices, and students.',
  },
  108: {
    titleEn: 'UV Protection Sunglasses',
    descEn: 'Stylish sunglasses with UV protection that shield your eyes from harsh sunlight.',
  },
  109: {
    titleEn: 'Charging & Data Cables',
    descEn: 'Type-C, Micro USB, and Lightning fast-charging and high-speed data transfer cables.',
  },
  110: {
    titleEn: 'Apparel & Clothing Collection',
    descEn: 'Attractive designs and premium quality fabrics crafted for everyday comfort.',
  },
  111: {
    titleEn: 'Fashion Jewelry',
    descEn: 'Finely crafted fashionable jewelry and small ornaments perfect for any occasion.',
  },
  112: {
    titleEn: 'Silver Jewelry',
    descEn: 'Authentic silver jewelry with elegant designs and long-lasting shine.',
  },
  113: {
    titleEn: 'Nose Pin',
    descEn: 'Attractive stone and metal nose pins that are gentle and safe for skin.',
  },
  114: {
    titleEn: 'Heavy-Duty Security Padlock',
    descEn: 'Strong steel-body padlock for reliable home, shop, or luggage protection.',
  },
  115: {
    titleEn: 'First-Aid & Essential Medicines',
    descEn: 'Essential minor first-aid supplies and everyday healthcare items.',
  },
  116: {
    titleEn: 'Cotton Socks',
    descEn: 'Soft, sweat-absorbing cotton formal and casual socks for all-day comfort.',
  },
  117: {
    titleEn: 'Cotton Vest (Undershirt)',
    descEn: '100% pure cotton breathable and durable vest.',
  },
  118: {
    titleEn: 'Everyday Stylish Shoes',
    descEn: 'Lightweight shoes with sturdy soles built for comfortable daily walking.',
  },
  119: {
    titleEn: 'Soft Cushion Shoe Insoles',
    descEn: 'Ergonomic cushion insoles to relieve foot pain and add extra comfort inside any shoe.',
  },
  120: {
    titleEn: 'Leather Belt',
    descEn: 'Durable leather belt finished with a sturdy metallic buckle.',
  },
  121: {
    titleEn: 'Shirt / T-Shirt',
    descEn: 'Color-guaranteed comfortable cotton shirts and T-shirts.',
  },
  122: {
    titleEn: 'Premium Wallet',
    descEn: 'Durable everyday wallet designed to neatly organize cash and cards.',
  },
  123: {
    titleEn: 'Metal Key Ring',
    descEn: 'Stylish and sturdy key ring for daily use.',
  },
  124: {
    titleEn: 'Universal Remote Control',
    descEn: 'Responsive and durable remote control for TV, AC, and smart devices.',
  },
  125: {
    titleEn: 'Cotton Bed Sheet (Single & Double)',
    descEn: 'Colorfast soft cotton single and double bed sheets with matching pillow covers.',
  },
  126: {
    titleEn: 'Stainless Steel Nail Clipper',
    descEn: 'Rust-resistant sharp stainless steel nail clipper.',
  },
  127: {
    titleEn: 'Combined Heavy-Duty Multiplug',
    descEn: 'Heavy-duty combined multiplug for safely powering multiple electronic devices together.',
  },
  128: {
    titleEn: 'Safety Utility Anti-Cutter',
    descEn: 'Sharp utility cutter with a secure locking blade for paper, cartons, and packaging.',
  },
  129: {
    titleEn: 'Electric Soldering Iron',
    descEn: 'Fast-heating, durable professional-grade electric soldering iron.',
  },
  130: {
    titleEn: 'Soldering Rosin Flux',
    descEn: 'High-purity rosin flux for clean and reliable soldering joints.',
  },
  131: {
    titleEn: 'Soldering Paste',
    descEn: 'High-quality soldering paste for smooth circuit and wire soldering.',
  },
  132: {
    titleEn: 'High-Speed USB Hub',
    descEn: 'High-speed USB hub to connect multiple flash drives and devices simultaneously.',
  },
  133: {
    titleEn: 'Adhesive & Electrical Insulation Tape',
    descEn: 'Strong adhesive clear tape and safe electrical insulation tape.',
  },
  134: {
    titleEn: 'Classic White Cotton Bed Sheet',
    descEn: 'Crisp white soft cotton bed sheet ideal for hotel-grade bedroom comfort.',
  },
};

// Reverse lookup for default product titles (EN -> BN)
const PRODUCT_TITLE_BN_TO_EN: Record<string, string> = {};
const PRODUCT_DESC_BN_TO_EN: Record<string, string> = {};
const PRODUCT_TITLE_EN_TO_BN: Record<string, string> = {};

// Phrase dictionary for admin-entered addresses, taglines, footers, banners, statuses
const PHRASE_BN_TO_EN: [string, string][] = [
  ['স্বাগতম আমাদের অনলাইন শপে! সেরা মানের পণ্য ও দ্রুত হোম ডেলিভারি', 'Welcome to Trusted Shop! Best quality products & fast home delivery.'],
  ['আপনার বিশ্বস্ত অনলাইন শপ', 'Your Trusted Online Shop'],
  ['সর্বস্বত্ব সংরক্ষিত।', 'All rights reserved.'],
  ['সর্বস্বত্ব সংরক্ষিত', 'All rights reserved'],
  ['ঢাকা, বাংলাদেশ', 'Dhaka, Bangladesh'],
  ['চট্টগ্রাম, বাংলাদেশ', 'Chattogram, Bangladesh'],
  ['সিলেট, বাংলাদেশ', 'Sylhet, Bangladesh'],
  ['রাজশাহী, বাংলাদেশ', 'Rajshahi, Bangladesh'],
  ['খুলনা, বাংলাদেশ', 'Khulna, Bangladesh'],
  ['বরিশাল, বাংলাদেশ', 'Barishal, Bangladesh'],
  ['রংপুর, বাংলাদেশ', 'Rangpur, Bangladesh'],
  ['ময়মনসিংহ, বাংলাদেশ', 'Mymensingh, Bangladesh'],
  ['ময়মনসিংহ, বাংলাদেশ', 'Mymensingh, Bangladesh'],
  ['ফ্রি ডেলিভারি', 'Free Delivery'],
  ['ঢাকার ভেতরে', 'Inside Dhaka'],
  ['সারা বাংলাদেশ', 'All Over Bangladesh'],
  ['ক্যাশ অন ডেলিভারি', 'Cash on Delivery'],
  ['নতুন অর্ডার', 'New Order'],
  ['নতুন', 'New'],
  ['প্রসেসিং', 'Processing'],
  ['ডেলিভার্ড', 'Delivered'],
  ['রিটার্ন / ক্যানসেল্ড', 'Returned / Cancelled'],
  ['বাংলাদেশ', 'Bangladesh'],
  ['ঢাকা', 'Dhaka'],
  ['চট্টগ্রাম', 'Chattogram'],
  ['সিলেট', 'Sylhet'],
  ['রাজশাহী', 'Rajshahi'],
  ['খুলনা', 'Khulna'],
  ['বরিশাল', 'Barishal'],
  ['রংপুর', 'Rangpur'],
  ['বায়েজিদ', 'Bayazid'],
  ['বায়জিদ', 'Bayazid'],
  ['অক্সিজেন', 'Oxygen'],
  ['মিরপুর', 'Mirpur'],
  ['উত্তরা', 'Uttara'],
  ['ধানমন্ডি', 'Dhanmondi'],
  ['গুলশান', 'Gulshan'],
  ['বনানী', 'Banani'],
  ['মোহাম্মদপুর', 'Mohammadpur'],
  ['রোড', 'Road'],
  ['বাসা', 'House'],
  ['বাড়ি', 'House'],
  ['বাড়ি', 'House'],
  ['এলাকা', 'Area'],
  ['থানা', 'Thana'],
  ['জেলা', 'District'],
  ['সড়ক', 'Street'],
  ['সড়ক', 'Street'],
  ['বাজার', 'Bazar'],
  ['মোড়', 'Mor'],
  ['মোড়', 'Mor'],
  ['দোকান', 'Shop'],
  ['মার্কেট', 'Market'],
  ['ফ্ল্যাট', 'Flat'],
  ['তলা', 'Floor'],
  ['টাকা', 'Tk'],
  ['দিন', 'days'],
  ['পিস', 'pcs'],
];

// Deterministic phonetic transliteration fallback so zero Bengali characters ever appear in English mode
const BN_TO_LATIN_MAP: Record<string, string> = {
  অ: 'o', আ: 'a', ই: 'i', ঈ: 'i', উ: 'u', ঊ: 'u', ঋ: 'ri', এ: 'e', ঐ: 'oi', ও: 'o', ঔ: 'ou',
  ক: 'k', খ: 'kh', গ: 'g', ঘ: 'gh', ঙ: 'ng',
  চ: 'ch', ছ: 'chh', জ: 'j', ঝ: 'jh', ঞ: 'n',
  ট: 't', ঠ: 'th', ড: 'd', ঢ: 'dh', ণ: 'n',
  ত: 't', থ: 'th', দ: 'd', ধ: 'dh', ন: 'n',
  প: 'p', ফ: 'f', ব: 'b', ভ: 'bh', ম: 'm',
  য: 'j', র: 'r', ল: 'l', শ: 'sh', ষ: 'sh', স: 's', হ: 'h',
  'ড়': 'r', 'ড়': 'r', 'ঢ়': 'rh', 'ঢ়': 'rh', 'য়': 'y', 'য়': 'y', 'ৎ': 't', 'ং': 'ng', 'ঃ': 'h', 'ঁ': '',
  'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou', '্': '',
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  '।': '.',
};

function transliterateBengaliToEnglish(input: string): string {
  let out = '';
  for (const ch of input) {
    out += BN_TO_LATIN_MAP[ch] ?? (hasBengaliChars(ch) ? '' : ch);
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

export function ensureEnglishText(input: string): string {
  const raw = String(input || '').trim();
  if (!raw) return '';
  let text = toAsciiDigits(raw);
  if (!hasBengaliChars(text)) return text;

  const exactCat = CATEGORY_BN_TO_EN[text];
  if (exactCat) return exactCat;

  for (const [bn, en] of PHRASE_BN_TO_EN) {
    if (text.includes(bn)) {
      text = text.split(bn).join(en);
    }
  }
  for (const [bn, en] of Object.entries(CATEGORY_BN_TO_EN)) {
    if (text.includes(bn)) {
      text = text.split(bn).join(en);
    }
  }
  if (hasBengaliChars(text)) {
    text = transliterateBengaliToEnglish(text);
    // Title-case nicely if single short phrase
    if (text.length > 0 && /^[a-z]/.test(text)) {
      text = text.charAt(0).toUpperCase() + text.slice(1);
    }
  }
  return text.replace(/\s{2,}/g, ' ').trim();
}

export function ensureBengaliText(input: string): string {
  const raw = String(input || '').trim();
  if (!raw) return '';
  const exact = CATEGORY_EN_TO_BN[raw.toLowerCase()];
  if (exact) return toBnDigits(exact);
  let text = raw;
  // Convert known English phrases to Bengali
  const enToBnPhrases: [string, string][] = [
    ['Welcome to Trusted Shop! Best quality products & fast home delivery.', 'স্বাগতম আমাদের অনলাইন শপে! সেরা মানের পণ্য ও দ্রুত হোম ডেলিভারি'],
    ['Your Trusted Online Shop', 'আপনার বিশ্বস্ত অনলাইন শপ'],
    ['All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।'],
    ['All rights reserved', 'সর্বস্বত্ব সংরক্ষিত'],
    ['All Over Bangladesh', 'সারা বাংলাদেশ'],
    ['Inside Dhaka', 'ঢাকার ভেতরে'],
    ['Dhaka, Bangladesh', 'ঢাকা, বাংলাদেশ'],
    ['Chattogram, Bangladesh', 'চট্টগ্রাম, বাংলাদেশ'],
    ['Bangladesh', 'বাংলাদেশ'],
    ['Chattogram', 'চট্টগ্রাম'],
    ['Chittagong', 'চট্টগ্রাম'],
    ['Dhaka', 'ঢাকা'],
    ['Sylhet', 'সিলেট'],
    ['Rajshahi', 'রাজশাহী'],
    ['Khulna', 'খুলনা'],
    ['Barishal', 'বরিশাল'],
    ['Rangpur', 'রংপুর'],
    ['Free Delivery', 'ফ্রি ডেলিভারি'],
    ['All Products', 'সকল প্রোডাক্ট'],
    ['Cash on Delivery', 'ক্যাশ অন ডেলিভারি'],
    ['New Order', 'নতুন অর্ডার'],
    ['Delivered', 'ডেলিভার্ড'],
    ['Processing', 'প্রসেসিং'],
    ['House', 'বাসা'],
    ['Road', 'রোড'],
    ['Area', 'এলাকা'],
    ['Street', 'সড়ক'],
    ['Market', 'মার্কেট'],
    ['Bazar', 'বাজার'],
    ['Shop', 'দোকান'],
  ];
  for (const [en, bn] of enToBnPhrases) {
    const re = new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    text = text.replace(re, bn);
  }
  return toBnDigits(text);
}

export function registerDefaultProductTranslations(
  products: { id: number; title: string; description: string }[]
): void {
  for (const p of products) {
    const entry = PRODUCT_I18N_BY_ID[p.id];
    if (entry) {
      PRODUCT_TITLE_BN_TO_EN[p.title] = entry.titleEn;
      PRODUCT_DESC_BN_TO_EN[p.description] = entry.descEn;
      PRODUCT_TITLE_EN_TO_BN[entry.titleEn.toLowerCase()] = p.title;
    }
  }
}

export function getLocalizedCategory(category: string, lang: AppLanguage): string {
  const raw = String(category || '').trim();
  if (!raw) return '';
  if (lang === 'en') {
    return CATEGORY_BN_TO_EN[raw] || ensureEnglishText(raw);
  }
  return CATEGORY_EN_TO_BN[raw.toLowerCase()] || (hasBengaliChars(raw) ? raw : ensureBengaliText(raw));
}

export function getLocalizedVariantText(text: string, lang: AppLanguage): string {
  const raw = String(text || '').trim();
  if (!raw) return '';
  if (lang === 'en') return CATEGORY_BN_TO_EN[raw] || ensureEnglishText(raw);
  return CATEGORY_EN_TO_BN[raw.toLowerCase()] || ensureBengaliText(raw);
}

export function getLocalizedProductTitle(product: Product, lang: AppLanguage): string {
  if (lang === 'en') {
    if (product.titleEn && product.titleEn.trim() && !hasBengaliChars(product.titleEn)) {
      return toAsciiDigits(product.titleEn.trim());
    }
    const mapped = PRODUCT_I18N_BY_ID[product.id]?.titleEn || PRODUCT_TITLE_BN_TO_EN[product.title];
    if (mapped) return mapped;
    return ensureEnglishText(product.title);
  }
  if (product.titleBn && product.titleBn.trim()) return toBnDigits(product.titleBn.trim());
  const mappedBn = PRODUCT_TITLE_EN_TO_BN[(product.title || '').toLowerCase()];
  if (mappedBn) return mappedBn;
  return hasBengaliChars(product.title) ? product.title : ensureBengaliText(product.title);
}

export function getLocalizedProductDescription(product: Product, lang: AppLanguage): string {
  if (lang === 'en') {
    if (
      product.descriptionEn &&
      product.descriptionEn.trim() &&
      !hasBengaliChars(product.descriptionEn)
    ) {
      return toAsciiDigits(product.descriptionEn.trim());
    }
    const mapped =
      PRODUCT_I18N_BY_ID[product.id]?.descEn || PRODUCT_DESC_BN_TO_EN[product.description];
    if (mapped) return mapped;
    return ensureEnglishText(product.description);
  }
  if (product.descriptionBn && product.descriptionBn.trim()) {
    return toBnDigits(product.descriptionBn.trim());
  }
  return hasBengaliChars(product.description)
    ? product.description
    : ensureBengaliText(product.description);
}

export function getLocalizedSettingText(
  settings: StoreSettings,
  field: 'headerTagline' | 'bannerText' | 'footerText' | 'shopAddress' | 'insideLabel' | 'outsideLabel',
  lang: AppLanguage
): string {
  const enVal = settings[`${field}En` as keyof StoreSettings] as string | undefined;
  const bnVal = settings[`${field}Bn` as keyof StoreSettings] as string | undefined;
  const baseVal = String(settings[field] || '');
  if (lang === 'en') {
    if (enVal && enVal.trim() && !hasBengaliChars(enVal)) return toAsciiDigits(enVal.trim());
    return ensureEnglishText(baseVal);
  }
  if (bnVal && bnVal.trim()) return toBnDigits(bnVal.trim());
  return hasBengaliChars(baseVal) ? toBnDigits(baseVal) : ensureBengaliText(baseVal);
}

export function getLocalizedAnnouncement(settings: StoreSettings, lang: AppLanguage): string {
  if (lang === 'en') {
    const custom = settings.announcementEn?.trim();
    if (custom) return ensureEnglishText(custom);
    const threshold = Math.max(0, Math.round(Number(settings.freeDeliveryMinAmount) || 1000));
    return `Welcome to Trusted Shop! Free delivery across Bangladesh on orders above ৳ ${threshold.toLocaleString('en-US')} · 100% Authentic Products · Fast 48–72 Hour Home Delivery`;
  }
  const customBn = settings.announcementBn?.trim();
  if (customBn) return toBnDigits(customBn);
  const thresholdBn = toBnDigits(Math.max(0, Math.round(Number(settings.freeDeliveryMinAmount) || 1000)));
  return `ট্রাস্টেড শপে আপনাকে স্বাগতম! ${thresholdBn} টাকার উপরে অর্ডারে সারা বাংলাদেশে ফ্রি ডেলিভারি · ১০০% অরিজিনাল পণ্য · দ্রুত ৪৮–৭২ ঘণ্টায় হোম ডেলিভারি`;
}

export function getTrackingStatusMessage(
  status: string,
  lang: AppLanguage,
  pathaoConsignmentId?: string
): string {
  const s = (status || '').toLowerCase();
  if (lang === 'bn') {
    if (s.includes('delivered') || s.includes('ডেলিভার')) {
      return 'আপনার পার্সেলটি সফলভাবে ডেলিভারি সম্পন্ন হয়েছে। আমাদের সাথে থাকার জন্য ধন্যবাদ!';
    }
    if (pathaoConsignmentId || s.includes('pathao') || s.includes('transit') || s.includes('shipped')) {
      return `আপনার পার্সেলটি পাঠাও কুরিয়ারে হ্যান্ডওভার করা হয়েছে।${pathaoConsignmentId ? ` ট্র্যাকিং আইডি: ${pathaoConsignmentId}` : ''}`;
    }
    if (s.includes('process') || s.includes('প্রসেস')) {
      return 'আপনার অর্ডারটি বর্তমানে প্যাকিং ও প্রসেসিং অবস্থায় রয়েছে।';
    }
    if (s.includes('accept') || s.includes('confirm')) {
      return 'আপনার অর্ডারটি গ্রহণ করা হয়েছে এবং শীঘ্রই প্রসেস করা হবে।';
    }
    if (s.includes('cancel') || s.includes('return') || s.includes('রিটার্ন')) {
      return 'এই অর্ডারটি বাতিল বা রিটার্ন করা হয়েছে।';
    }
    return 'আমরা আপনার অর্ডারটি পেয়েছি। আমাদের প্রতিনিধি শীঘ্রই কল করে নিশ্চিত করবেন।';
  }
  if (s.includes('delivered') || s.includes('ডেলিভার')) {
    return 'Your parcel has been delivered successfully. Thank you for shopping with Trusted Shop!';
  }
  if (pathaoConsignmentId || s.includes('pathao') || s.includes('transit') || s.includes('shipped')) {
    return `Your parcel has been handed over to Pathao Courier.${pathaoConsignmentId ? ` Tracking ID: ${pathaoConsignmentId}` : ''}`;
  }
  if (s.includes('process') || s.includes('প্রসেস')) {
    return 'Your order is currently being packed and processed.';
  }
  if (s.includes('accept') || s.includes('confirm')) {
    return 'Your order has been accepted and will be processed shortly.';
  }
  if (s.includes('cancel') || s.includes('return') || s.includes('রিটার্ন')) {
    return 'This order has been cancelled or returned.';
  }
  return 'We have received your order. Our team will confirm shortly.';
}

export function getLocalizedOrderStatus(status: string, lang: AppLanguage): string {
  const s = (status || '').trim();
  if (lang === 'en') {
    if (!s || s === 'নতুন') return 'Pending';
    if (s === 'প্রসেসিং') return 'Processing';
    if (s === 'ডেলিভার্ড') return 'Delivered';
    if (s === 'রিটার্ন / ক্যানসেল্ড') return 'Returned / Cancelled';
    return ensureEnglishText(s);
  }
  const low = s.toLowerCase();
  if (!s || low === 'pending' || low === 'placed' || s === 'নতুন') return 'নতুন';
  if (low === 'processing' || s === 'প্রসেসিং') return 'প্রসেসিং';
  if (low === 'sent to pathao') return 'পাঠাও-তে পাঠানো হয়েছে';
  if (low === 'delivered' || s === 'ডেলিভার্ড') return 'ডেলিভার্ড';
  if (low.includes('cancel') || low.includes('return')) return 'রিটার্ন / ক্যানসেল্ড';
  return s;
}
