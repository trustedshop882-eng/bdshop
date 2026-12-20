import { Product, StoreSettings, SubCategoriesMap, VariantPreset, Voucher } from './types';

export const FIREBASE_DB_URL = 'https://trusted-shop-397b2-default-rtdb.firebaseio.com';

export const DEFAULT_GOOGLE_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwAsmPxR987xlxtXrnXRPAxDcNvkOIr5BR4AKwmoOnh25mWgvjjEkaEEjHqXUI8FZ2hGg/exec';

export const DEFAULT_ADMIN_PASSWORD = '5482';
export const MAX_HIGHLIGHTED_PRODUCTS = 100;

export const DEFAULT_VARIANT_PRESETS: VariantPreset[] = [
  { name: 'সাইজ', options: ['S', 'M', 'L', 'XL', 'XXL'] },
  { name: 'কালার', options: ['লাল', 'কালো', 'সাদা', 'সবুজ', 'হলুদ', 'নীল'] },
  { name: 'মডেল', options: ['স্ট্যান্ডার্ড', 'প্রো', 'আল্ট্রা'] },
  { name: 'ওজন / পরিমাণ', options: ['২৫০ গ্রাম', '৫০০ গ্রাম', '১ কেজি'] },
];

export const MAIN_CATEGORIES: string[] = [
  'মোবাইল ও এক্সেসরিজ',
  'পার্সোনাল কেয়ার',
  'ফ্যাশন',
  'পোশাক',
  'মনিহারি',
  'অফিস ও স্টেশনারি',
  'ইলেকট্রনিক্স',
  'হোম ডেকোর',
  'বেল্ট',
  'মানিব্যাগ',
  'চশমা',
];

export const DEFAULT_SUB_CATEGORIES: SubCategoriesMap = {
  ইলেকট্রনিক্স: [
    'হেডফোন ও সাউন্ড',
    'চার্জার ফ্যান ও মিনি ফ্যান',
    'মাল্টিপ্লাগ ও রিমোট',
    'ইউএসবি হাব ও গ্যাজেট',
    'সোল্ডারিং ও টুলস',
    'লাইট ও অন্যান্য',
  ],
};

export const DEFAULT_PRODUCTS: Product[] = [
  { id: 101, title: 'হেডফোন', price: 650, category: 'ইলেকট্রনিক্স', subCategory: 'হেডফোন ও সাউন্ড', emoji: '🎧', description: 'হাই-কোয়ালিটি সাউন্ড ও ডিপ বেস সমৃদ্ধ প্রিমিয়াম হেডফোন। দীর্ঘক্ষণ ব্যবহারে আরামদায়ক এবং টেকসই।', images: [] },
  { id: 102, title: 'ঘড়ি', price: 850, category: 'ফ্যাশন', subCategory: '', emoji: '⌚', description: 'আধুনিক ও স্টাইলিশ ডিজাইনের হাতঘড়ি। ক্যাজুয়াল ও ফরমাল সব পোশাকের সাথে মানানসই।', images: [] },
  { id: 103, title: 'সব ধরনের আন্ডারগার্মেন্টস (অন্তর্বাস)', price: 250, category: 'পোশাক', subCategory: '', emoji: '🩲', description: '১০০% সফট কটন ও আরামদায়ক ফেব্রিকে তৈরি সব সাইজের আন্ডারগার্মেন্টস।', images: [] },
  { id: 104, title: 'ইলেকট্রনিক্স সামগ্রী', price: 500, category: 'ইলেকট্রনিক্স', subCategory: 'লাইট ও অন্যান্য', emoji: '🔌', description: 'দৈনন্দিন ব্যবহারের প্রয়োজনীয় ও মানসম্মত বিভিন্ন ইলেকট্রনিক্স সামগ্রী।', images: [] },
  { id: 105, title: 'চার্জার', price: 350, category: 'মোবাইল ও এক্সেসরিজ', subCategory: '', emoji: '🔋', description: 'ফাস্ট চার্জিং সাপোর্টেড নিরাপদ ও টেকসই মোবাইল চার্জার। ওভার-ভোল্টেজ প্রোটেকশন যুক্ত।', images: [] },
  { id: 106, title: 'চার্জার ফ্যান এবং ছোট ফ্যান', price: 750, category: 'ইলেকট্রনিক্স', subCategory: 'চার্জার ফ্যান ও মিনি ফ্যান', emoji: '🌀', description: 'লোডশেডিংয়ের জন্য শক্তিশালী ব্যাটারি ব্যাকআপ সমৃদ্ধ রিচার্জেবল চার্জার ফ্যান ও পোর্টেবল মিনি ফ্যান।', images: [] },
  { id: 107, title: 'ক্যালকুলেটর', price: 420, category: 'অফিস ও স্টেশনারি', subCategory: '', emoji: '🧮', description: 'দোকান, অফিস ও শিক্ষার্থীদের হিসাব-নিকাশের জন্য নির্ভুল ও টেকসই ডিজিটাল ক্যালকুলেটর।', images: [] },
  { id: 108, title: 'সানগ্লাস (চশমা)', price: 380, category: 'চশমা', subCategory: '', emoji: '🕶️', description: 'UV প্রোটেকশন যুক্ত স্টাইলিশ সানগ্লাস (চশমা), যা রোদের তীব্র আলো থেকে চোখকে সুরক্ষা দেয়।', images: [] },
  { id: 109, title: 'ক্যাবলস (চার্জিং ও ডেটা ক্যাবল)', price: 180, category: 'মোবাইল ও এক্সেসরিজ', subCategory: '', emoji: '➰', description: 'Type-C, Micro USB এবং Lightning ফাস্ট চার্জিং ও হাই-স্পিড ডেটা ট্রান্সফার ক্যাবল।', images: [] },
  { id: 110, title: 'পোশাক', price: 950, category: 'পোশাক', subCategory: '', emoji: '👗', description: 'আকর্ষণীয় ডিজাইন ও উন্নত মানের কাপড়ের তৈরি আরামদায়ক পোশাক কালেকশন।', images: [] },
  { id: 111, title: 'জুয়েলারি', price: 300, category: 'মনিহারি', subCategory: '', emoji: '💍', description: 'নিখুঁত কারুকাজের ফ্যাশনেবল ছোট গহনা ও জুয়েলারি সামগ্রী, যেকোনো অনুষ্ঠানের জন্য উপযোগী।', images: [] },
  { id: 112, title: 'রুপার গহনা', price: 1200, category: 'মনিহারি', subCategory: '', emoji: '✨', description: 'খাঁটি মানের রুপার তৈরি নান্দনিক ডিজাইনের গহনা, দীর্ঘদিন উজ্জ্বল থাকে।', images: [] },
  { id: 113, title: 'নাকফুল (নোজপিন)', price: 150, category: 'মনিহারি', subCategory: '', emoji: '💎', description: 'পাথর ও মেটালের আকর্ষণীয় ডিজাইনের নাকফুল (নোজপিন), ত্বকের জন্য সম্পূর্ণ নিরাপদ।', images: [] },
  { id: 114, title: 'তালা', price: 280, category: 'মনিহারি', subCategory: '', emoji: '🔒', description: 'মজবুত স্টিল বডির নিরাপত্তা তালা, ঘর, দোকান বা ব্যাগের সুরক্ষার জন্য নির্ভরযোগ্য।', images: [] },
  { id: 115, title: 'ছোটখাটো প্রয়োজনীয় ওষুধপত্র', price: 200, category: 'পার্সোনাল কেয়ার', subCategory: '', emoji: '💊', description: 'প্রাথমিক চিকিৎসার প্রয়োজনীয় ফার্স্ট-এইড সামগ্রী ও সাধারণ ওষুধপত্র।', images: [] },
  { id: 116, title: 'মোজা', price: 120, category: 'পোশাক', subCategory: '', emoji: '🧦', description: 'সফট কটন ও ঘাম শোষণকারী আরামদায়ক ফরমাল ও ক্যাজুয়াল মোজা।', images: [] },
  { id: 117, title: 'গেঞ্জি (ভেস্ট)', price: 220, category: 'পোশাক', subCategory: '', emoji: '🎽', description: '১০০% সুতি কাপড়ের তৈরি আরামদায়ক ও টেকসই গেঞ্জি (ভেস্ট)।', images: [] },
  { id: 118, title: 'জুতা', price: 1150, category: 'ফ্যাশন', subCategory: '', emoji: '👟', description: 'হালকা ওজন ও মজবুত সোলের স্টাইলিশ জুতা, প্রতিদিনের হাঁটাচলায় দারুণ আরামদায়ক।', images: [] },
  { id: 119, title: 'জুতার সোল (ইনসোল)', price: 150, category: 'ফ্যাশন', subCategory: '', emoji: '👟', description: 'পায়ের ব্যথা কমাতে ও জুতার ভেতরে বাড়তি আরামের জন্য সফট কুশন ইনসোল।', images: [] },
  { id: 120, title: 'বেল্ট', price: 450, category: 'বেল্ট', subCategory: '', emoji: '👖', description: 'টেকসই লেদার ও মজবুত বকলেস যুক্ত স্টাইলিশ বেল্ট।', images: [] },
  { id: 121, title: 'শার্ট / টি-শার্ট', price: 550, category: 'পোশাক', subCategory: '', emoji: '👕', description: 'কালার গ্যারান্টি সহ আরামদায়ক কটন শার্ট ও টি-শার্ট কালেকশন।', images: [] },
  { id: 122, title: 'মানিব্যাগ', price: 480, category: 'মানিব্যাগ', subCategory: '', emoji: '👛', description: 'টাকা ও কার্ড গুছিয়ে রাখার জন্য প্রিমিয়াম মানের টেকসই মানিব্যাগ।', images: [] },
  { id: 123, title: 'চাবির রিং', price: 100, category: 'মনিহারি', subCategory: '', emoji: '🔑', description: 'আকর্ষণীয় ও মজবুত ডিজাইনের চাবির রিং।', images: [] },
  { id: 124, title: 'রিমোট', price: 250, category: 'ইলেকট্রনিক্স', subCategory: 'মাল্টিপ্লাগ ও রিমোট', emoji: '🎛️', description: 'টিভি, এসি এবং স্মার্ট ডিভাইসের জন্য রেসপন্সিভ ও টেকসই রিমোট কন্ট্রোল।', images: [] },
  { id: 125, title: 'বিছানার চাদর (সিঙ্গেল এবং ডাবল)', price: 850, category: 'হোম ডেকোর', subCategory: '', emoji: '🛏️', description: 'রঙ পাকা ও আরামদায়ক সুতি কাপড়ের সিঙ্গেল এবং ডাবল বিছানার চাদর (বালিশের কভারসহ)।', images: [] },
  { id: 126, title: 'নেইল কাটার (নখ কাটার যন্ত্র)', price: 120, category: 'পার্সোনাল কেয়ার', subCategory: '', emoji: '✂️', description: 'মরিচা প্রতিরোধী স্টেইনলেস স্টিলের ধারালো নেইল কাটার।', images: [] },
  { id: 127, title: 'কম্বাইন্ড মাল্টিপ্লাগ', price: 380, category: 'ইলেকট্রনিক্স', subCategory: 'মাল্টিপ্লাগ ও রিমোট', emoji: '🔌', description: 'একসাথে একাধিক ইলেকট্রনিক ডিভাইস নিরাপদে চালানোর জন্য হেভি-ডিউটি কম্বাইন্ড মাল্টিপ্লাগ।', images: [] },
  { id: 128, title: 'এন্টি কাটার', price: 90, category: 'অফিস ও স্টেশনারি', subCategory: '', emoji: '🔪', description: 'কাগজ, কার্টন ও প্যাকেজিং কাটার জন্য ধারালো ও নিরাপদ লক সিস্টেম যুক্ত এন্টি কাটার।', images: [] },
  { id: 129, title: 'সোল্ডারিং আয়রন (তাতাল)', price: 320, category: 'ইলেকট্রনিক্স', subCategory: 'সোল্ডারিং ও টুলস', emoji: '🛠️', description: 'দ্রুত গরম হয় এমন টেকসই ও পেশাদার মানের ইলেকট্রিক সোল্ডারিং আয়রন (তাতাল)।', images: [] },
  { id: 130, title: 'রজন (রসিন)', price: 80, category: 'ইলেকট্রনিক্স', subCategory: 'সোল্ডারিং ও টুলস', emoji: '🟡', description: 'সোল্ডারিংয়ের কাজ নিখুঁত ও পরিষ্কার করার জন্য উন্নত মানের রজন (রসিন)।', images: [] },
  { id: 131, title: 'সোল্ডারিং পেস্ট', price: 110, category: 'ইলেকট্রনিক্স', subCategory: 'সোল্ডারিং ও টুলস', emoji: '🧪', description: 'সার্কিট ও তার সহজে ঝালাই করার জন্য হাই-কোয়ালিটি সোল্ডারিং পেস্ট।', images: [] },
  { id: 132, title: 'ইউএসবি হাব (USB Hub)', price: 350, category: 'ইলেকট্রনিক্স', subCategory: 'ইউএসবি হাব ও গ্যাজেট', emoji: '🖧', description: 'কম্পিউটার বা ল্যাপটপে একসাথে একাধিক পেনড্রাইভ ও ডিভাইস যুক্ত করার হাই-স্পিড ইউএসবি হাব।', images: [] },
  { id: 133, title: 'টেপ (কসটেপ / ইলেকট্রিক টেপ)', price: 60, category: 'ইলেকট্রনিক্স', subCategory: 'সোল্ডারিং ও টুলস', emoji: '🎞️', description: 'শক্তিশালী আঠালো যুক্ত কসটেপ এবং নিরাপদ ইনসুলেশন ইলেকট্রিক টেপ।', images: [] },
  { id: 134, title: 'সাদা বিছানার চাদর', price: 900, category: 'হোম ডেকোর', subCategory: '', emoji: '🛏️', description: 'হোটেল ও ঘরের আভিজাত্যের জন্য ধবধবে সাদা ও সফট কটন বিছানার চাদর।', images: [] },
];

export const DEFAULT_VOUCHERS: Voucher[] = [
  { code: 'SAVE10', type: 'percentage', value: 10, description: '১০% ফ্ল্যাট ডিসকাউন্ট পান!' },
  { code: 'CASH200', type: 'fixed', value: 200, description: '২০০ টাকা সরাসরি ক্যাশব্যাক!' },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  shopName: 'Trusted Shop',
  headerTagline: 'Your Trusted Online Shop',
  headerTaglineEn: 'Your Trusted Online Shop',
  headerTaglineBn: 'আপনার বিশ্বস্ত অনলাইন শপ',
  waNumber: '8801854999250',
  merchantNumber: '01854999250',
  insideLabel: 'Inside Chattogram',
  insideLabelEn: 'Inside Chattogram',
  insideLabelBn: 'চট্টগ্রামের ভেতরে',
  insideCharge: 60,
  outsideLabel: 'Outside Chattogram',
  outsideLabelEn: 'Outside Chattogram',
  outsideLabelBn: 'চট্টগ্রামের বাইরে (সারা বাংলাদেশ)',
  outsideCharge: 120,
  postofficeCharge: 30,
  freeDeliveryMinAmount: 1000,
  showBanner: 'yes',
  bannerText: 'Welcome to Trusted Shop! Best quality products & fast home delivery.',
  bannerTextEn: 'Welcome to Trusted Shop! Best quality products & fast home delivery.',
  bannerTextBn: 'স্বাগতম আমাদের অনলাইন শপে! সেরা মানের পণ্য ও দ্রুত হোম ডেলিভারি',
  bannerImage: '',
  announcementEnabled: true,
  announcementEn:
    'Welcome to Trusted Shop! Free delivery across Bangladesh on orders above ৳ 1,000 · 100% Authentic Products · Fast 48–72 Hour Home Delivery',
  announcementBn:
    'ট্রাস্টেড শপে আপনাকে স্বাগতম! ১,০০০ টাকার উপরে অর্ডারে সারা বাংলাদেশে ফ্রি ডেলিভারি · ১০০% অরিজিনাল পণ্য · দ্রুত ৪৮–৭২ ঘণ্টায় হোম ডেলিভারি',
  shopLogo: 'https://res.cloudinary.com/joxfgrk7/image/upload/v1797538377/image_8c89cd29.jpg',
  footerText: '© 2026 Trusted Shop — All rights reserved.',
  footerTextEn: '© 2026 Trusted Shop — All rights reserved.',
  footerTextBn: '© ২০২৬ Trusted Shop — সর্বস্বত্ব সংরক্ষিত।',
  footerImage: '',
  qrImage: '',
  siteUrl: '',
  allCatLabel: 'All Products',
  shopAddress: 'Trusted Shop, Oxygen, Chattogram',
  shopAddressEn: 'Trusted Shop, Oxygen, Chattogram',
  shopAddressBn: 'Trusted Shop, Oxygen, Chattogram',
  googleScriptUrl: DEFAULT_GOOGLE_SCRIPT_URL,
  orderEmail: 'trustedstore882@gmail.com',
  fontScale: 100,
  enableVariants: true,
  highlightedProductIds: [],
  facebookUrl: '',
  youtubeUrl: '',
  socialFollowDiscountEnabled: false,
  socialFollowDiscountPercent: 5,
  categoryImages: {},
  affiliateEnabled: true,
  affiliateDefaultCommission: 10,
  affiliateMinWithdraw: 200,
  affiliateAutoApprove: true,
  chatSettings: {
    workTime: '09:00 AM - 10:00 PM',
    agentOnline: true,
    quickReplies: [
      'ধন্যবাদ! আপনার অর্ডারটি প্রসেস করা হচ্ছে।',
      'ঢাকা/চট্টগ্রামের ভেতরে ডেলিভারি ২৪-৪৮ ঘণ্টা।',
      'অর্ডারটি কনফার্ম করতে আপনার ঠিকানা ও ফোন নম্বর দিন।',
    ],
    autoReplyEnabled: true,
    autoReplyText: 'স্বাগতম Trusted Shop-এ! আমরা খুব শীঘ্রই আপনার মেসেজের উত্তর দিচ্ছি।',
    floatingAlertEnabled: true,
    pushReminderEnabled: true,
  },
};

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * Trusted Shop — Google Apps Script (Web App)
 * কাজ: ১) প্রতিটি অর্ডার Google Sheet-এ স্থায়ীভাবে জমা  ২) অ্যাডমিনের WhatsApp-এ অটো মেসেজ (CallMeBot)
 *
 * সেটআপ (একবারই):
 * 1. Google Sheet খুলুন → Extensions → Apps Script → এই কোড পেস্ট করে Save করুন।
 * 2. নিচের CONFIG-এ WhatsApp নম্বর ও CallMeBot API Key বসান।
 * 3. ওপরের ফাংশন-তালিকা থেকে testSetup বেছে Run করুন → অনুমতি (Authorize) দিন।
 * 4. Deploy → New deployment → Type: Web app → Execute as: Me → Who has access: Anyone
 *    → Deploy → প্রাপ্ত /exec লিংকটি অ্যাডমিন সেটিংসে বসান।
 */
const CONFIG = {
  SHEET_ID: '',
  SHEET_NAME: 'Orders',
  ADMIN_WHATSAPP: '8801854999250',
  CALLMEBOT_APIKEY: '',
  EMAIL_TO: 'trustedstore882@gmail.com'
};

const HEADERS = [
  'তারিখ', 'অর্ডার আইডি', 'কাস্টমারের নাম', 'মোবাইল', 'ঠিকানা', 'প্রোডাক্টের তালিকা',
  'পেমেন্ট মেথড', 'প্রেরকের নম্বর', 'TrxID', 'ডেলিভারি', 'উপমোট', 'ডিসকাউন্ট', 'ডেলিভারি চার্জ', 'মোট বিল'
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (!data || !data.orderId || !data.customerName) throw new Error('Invalid order data');

    lock.waitLock(20000);
    const isNew = saveOrder_(data);
    lock.releaseLock();

    if (isNew) {
      sendWhatsApp_(data);
      sendEmail_(data);
    }
    return json_({ ok: true, duplicate: !isNew });
  } catch (err) {
    try { lock.releaseLock(); } catch (x) {}
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return ContentService.createTextOutput('Trusted Shop order endpoint is running ✔');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  const ss = CONFIG.SHEET_ID ? SpreadsheetApp.openById(CONFIG.SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) sh = ss.insertSheet(CONFIG.SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#e2e8f0');
    sh.setFrozenRows(1);
  }
  return sh;
}

function saveOrder_(o) {
  const sh = getSheet_();
  if (sh.getLastRow() > 1) {
    const ids = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues().flat();
    if (ids.indexOf(o.orderId) !== -1) return false;
  }
  const items = (o.items || []).map(function (i) {
    return i.title + ' × ' + i.qty + ' (৳' + (Number(i.price) * Number(i.qty)) + ')';
  }).join(' | ');
  const payment = o.paymentMethod === 'COD' ? 'ক্যাশ অন ডেলিভারি' : o.paymentMethod;

  const row = [
    o.date || '', o.orderId, o.customerName, "'" + o.phone, o.address, items,
    payment, o.senderNumber || '-', o.trxId || '-', o.deliveryLabel || o.deliveryMethod || '',
    o.subtotal, o.discount, o.deliveryCharge, o.total
  ];
  sh.appendRow(row);
  return true;
}

function buildMessage_(o) {
  const items = (o.items || []).map(function (i) { return '• ' + i.title + ' × ' + i.qty; }).join('\\n');
  return '🛒 নতুন অর্ডার!\\n' +
    'আইডি: ' + o.orderId + '\\n' +
    'নাম: ' + o.customerName + '\\n' +
    'মোবাইল: ' + o.phone + '\\n' +
    'ঠিকানা: ' + o.address + '\\n' +
    items + '\\n' +
    'পেমেন্ট: ' + (o.paymentMethod === 'COD' ? 'ক্যাশ অন ডেলিভারি' : o.paymentMethod + ' (Trx: ' + o.trxId + ')') + '\\n' +
    'মোট বিল: ৳' + o.total;
}

function sendWhatsApp_(o) {
  const targetWa = (o && o.adminWhatsapp) || CONFIG.ADMIN_WHATSAPP;
  if (!CONFIG.CALLMEBOT_APIKEY || !targetWa) return;
  try {
    const url = 'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(targetWa) +
      '&text=' + encodeURIComponent(buildMessage_(o)) +
      '&apikey=' + encodeURIComponent(CONFIG.CALLMEBOT_APIKEY);
    UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  } catch (err) {
    console.error('WhatsApp error: ' + err);
  }
}

function sendEmail_(o) {
  const targetEmail = (o && o.adminEmail) || CONFIG.EMAIL_TO;
  if (!targetEmail) return;
  try {
    MailApp.sendEmail(targetEmail, 'নতুন অর্ডার ' + o.orderId, buildMessage_(o));
  } catch (err) {
    console.error('Email error: ' + err);
  }
}

function testSetup() {
  const sample = {
    date: new Date().toLocaleString('bn-BD'), orderId: 'TEST-' + Math.floor(Math.random() * 1000),
    customerName: 'টেস্ট কাস্টমার', phone: '01700000000', address: 'টেস্ট ঠিকানা',
    items: [{ title: 'টেস্ট পণ্য', price: 100, qty: 2 }], paymentMethod: 'COD', senderNumber: '-', trxId: '-',
    deliveryLabel: 'ঢাকার ভেতরে', subtotal: 200, discount: 0, deliveryCharge: 60, total: 260
  };
  saveOrder_(sample);
  sendWhatsApp_(sample);
  sendEmail_(sample);
}`;
