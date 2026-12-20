import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import nodemailer from 'nodemailer';
import os from 'os';
import path from 'path';
import { ICON_192_PNG, ICON_512_PNG, PWA_MANIFEST } from './pwaManifest.ts';

interface ProductVariantOption {
  label: string;
  price?: number;
  images?: string[];
}

interface ProductVariantGroup {
  name: string;
  options: ProductVariantOption[];
}

interface VariantPreset {
  name: string;
  options: string[];
}

interface Product {
  id: number;
  title: string;
  titleEn?: string;
  titleBn?: string;
  price: number;
  salePrice?: number;
  discountPercent?: number;
  discountDurationDays?: number;
  discountDurationHours?: number;
  discountStartedAt?: number;
  discountExpiresAt?: number;
  timedDiscountEnabled?: boolean;
  sku?: string;
  stock?: number;
  stockAlert?: number;
  weightKg?: number;
  isFreeDelivery?: boolean;
  officialWarranty?: boolean;
  hasReturnWarranty?: boolean;
  offerBadge?: string;
  showOnHome?: boolean;
  homeOrder?: number;
  topReviewed?: boolean;
  ratingAvg?: number;
  reviewCount?: number;
  status?: 'Active' | 'Inactive';
  category: string;
  categoryEn?: string;
  categoryBn?: string;
  subCategory: string;
  emoji: string;
  description: string;
  descriptionEn?: string;
  descriptionBn?: string;
  images: string[];
  variants?: ProductVariantGroup[];
  commissionPercent?: number;
  deletedAt?: number;
}

interface PromoBannerSlide {
  id: string;
  imageUrl: string;
  titleEn: string;
  titleBn: string;
  subtitleEn?: string;
  subtitleBn?: string;
  badgeEn?: string;
  badgeBn?: string;
  linkUrl?: string;
  enabled?: boolean;
}

interface CustomerAddressRecord {
  id: string;
  label: 'HOME' | 'OFFICE' | 'OTHER';
  fullName: string;
  phone: string;
  city: string;
  zone: string;
  area: string;
  address: string;
  isDefault?: boolean;
}

interface CustomerRecord {
  customerId: string;
  name: string;
  phone?: string;
  email?: string;
  gender?: 'Male' | 'Female' | 'Other' | '';
  birthday?: string;
  quickLoginEnabled?: boolean;
  addresses?: CustomerAddressRecord[];
  recentlyViewedIds?: number[];
  passwordHash: string;
  passwordSalt: string;
  wishlistProductIds: number[];
  createdAt: number;
  updatedAt?: number;
}

interface ProductReviewRecord {
  reviewId: string;
  productId: number;
  productTitle: string;
  customerId: string;
  customerName: string;
  orderId?: string;
  rating: number;
  comment: string;
  photos: string[];
  verifiedPurchase?: boolean;
  createdAt: number;
}

interface Voucher {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  description: string;
}

interface CartItem {
  id: number;
  cartKey?: string;
  title: string;
  image?: string;
  variantSummary?: string;
  selectedVariants?: Record<string, string>;
  price: number;
  qty: number;
  isFreeDelivery?: boolean;
  weightKg?: number;
}

interface Order {
  orderId: string;
  timestamp: number;
  dateISO: string;
  date: string;
  customerName: string;
  phone: string;
  email?: string;
  city?: string;
  zone?: string;
  area?: string;
  address: string;
  items: CartItem[];
  paymentMethod: 'COD' | 'bKash' | 'Nagad' | 'bKash/Nagad';
  senderNumber: string;
  trxId: string;
  deliveryMethod: 'inside' | 'outside' | 'postoffice';
  deliveryLabel: string;
  freeDeliveryApplied?: boolean;
  weightKg?: number;
  subtotal: number;
  discount: number;
  voucherDiscount?: number;
  socialFollowDiscount?: number;
  socialFollowDiscountPercent?: number;
  deliveryCharge: number;
  total: number;
  voucherCode: string;
  status: string;
  cancelReason?: string;
  cancelledBy?: string;
  riskLevel?: 'low' | 'medium' | 'high';
  riskLabel?: string;
  riskScore?: number;
  riskDeliveredCount?: number;
  riskCancelledCount?: number;
  riskBlacklisted?: boolean;
  subStatus?: 'to_pack' | 'to_arrange_shipment' | 'to_handover';
  pathaoConsignmentId?: string;
  pathaoStatus?: string;
  pathaoSentAt?: number;
  affiliateRefCode?: string;
  affiliateCommissionAmount?: number;
  affiliateCommissionStatus?: 'pending' | 'credited' | 'returned';
}

interface FraudBlacklistEntry {
  identifier: string;
  note: string;
  markedAt: string;
}

interface PathaoConfig {
  environment: 'production' | 'sandbox';
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  storeId: string;
  updatedAt?: number;
}

interface CustomerLeadRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  interestedProduct: string;
  dateISO: string;
  createdAt: number;
  updatedAt: number;
  status: 'Did Not Complete Order' | 'Ordered';
}

interface AnalyticsStore {
  dailyPageViews: Record<string, number>;
  visitorIdsByDate: Record<string, string[]>;
  allTimeVisitorIds: string[];
  productViewsTotal: Record<string, number>;
  productViewsDaily: Record<string, Record<string, number>>;
  productAddToCartTotal?: Record<string, number>;
  productAddToCartDaily?: Record<string, Record<string, number>>;
  hourlyVisitors?: Record<string, number[]>;
  leads: CustomerLeadRecord[];
}

interface WeightSlab {
  id: string;
  minWeightKg: number;
  maxWeightKg: number;
  insideCharge: number;
  outsideCharge: number;
}

interface StoreSettings {
  shopName: string;
  headerTagline: string;
  headerTaglineEn?: string;
  headerTaglineBn?: string;
  waNumber: string;
  merchantNumber: string;
  insideLabel: string;
  insideLabelEn?: string;
  insideLabelBn?: string;
  insideCharge: number;
  outsideLabel: string;
  outsideLabelEn?: string;
  outsideLabelBn?: string;
  outsideCharge: number;
  postofficeCharge: number;
  postOfficeEnabled?: boolean;
  postOfficeUpTo1KgCharge?: number;
  postOffice1To6KgCharge?: number;
  postOfficeExtraKgCharge?: number;
  fraudAutoCheckEnabled?: boolean;
  fraudBlockBlacklisted?: boolean;
  freeDeliveryMinAmount?: number;
  weightSlabs?: WeightSlab[];
  extraKgInsideCharge?: number;
  extraKgOutsideCharge?: number;
  defaultBaseWeightKg?: number;
  showBanner: 'yes' | 'no';
  bannerText: string;
  bannerTextEn?: string;
  bannerTextBn?: string;
  bannerImage: string;
  promoBanners?: PromoBannerSlide[];
  announcementEnabled?: boolean;
  announcementEn?: string;
  announcementBn?: string;
  shopLogo: string;
  footerText: string;
  footerTextEn?: string;
  footerTextBn?: string;
  footerImage: string;
  qrImage: string;
  siteUrl: string;
  allCatLabel: string;
  shopAddress: string;
  shopAddressEn?: string;
  shopAddressBn?: string;
  googleScriptUrl: string;
  orderEmail?: string;
  fontScale: number;
  enableVariants?: boolean;
  highlightedProductIds?: number[];
  facebookUrl?: string;
  youtubeUrl?: string;
  socialFollowDiscountEnabled?: boolean;
  socialFollowDiscountPercent?: number;
  categoryImages?: Record<string, string>;
  affiliateEnabled?: boolean;
  affiliateDefaultCommission?: number;
  affiliateMinWithdraw?: number;
  affiliateAutoApprove?: boolean;
  chatSettings?: ChatSettingsRecord;
  updatedAt?: number;
}

interface ChatSettingsRecord {
  workTime: string;
  agentOnline: boolean;
  quickReplies: string[];
  autoReplyEnabled: boolean;
  autoReplyText: string;
  floatingAlertEnabled: boolean;
  pushReminderEnabled: boolean;
}

interface AffiliateAccountRecord {
  memberId: string;
  customerId: string;
  customerName: string;
  phone?: string;
  status: 'pending' | 'approved' | 'rejected';
  clicks: number;
  pendingOrders: number;
  creditedOrders: number;
  returnedOrders: number;
  pendingEarnings: number;
  availableBalance: number;
  totalWithdrawn: number;
  createdAt: number;
  updatedAt?: number;
}

interface AffiliateWithdrawalRecord {
  id: string;
  memberId: string;
  customerId: string;
  customerName: string;
  method: 'bKash' | 'Nagad';
  phone: string;
  amount: number;
  status: 'Pending' | 'Paid' | 'Rejected';
  createdAt: number;
  processedAt?: number;
  note?: string;
}

interface ChatMessageRecord {
  id: string;
  threadId: string;
  senderRole: 'customer' | 'admin' | 'system';
  senderName: string;
  text: string;
  category?: 'chat' | 'order' | 'alert' | 'promo' | 'affiliate';
  orderId?: string;
  createdAt: number;
}

interface ChatThreadRecord {
  threadId: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  lastMessage: string;
  lastMessageAt: number;
  unreadAdmin: number;
  unreadCustomer: number;
  messages: ChatMessageRecord[];
}

interface AdminNotificationRecord {
  id: string;
  type: 'order' | 'affiliate_withdrawal' | 'affiliate_signup' | 'chat';
  title: string;
  message: string;
  refId?: string;
  read: boolean;
  createdAt: number;
}

interface GmailSmtpConfig {
  user: string;
  appPassword: string;
  updatedAt?: number;
}

interface FraudApiConfig {
  apiUrl: string;
  apiKey: string;
  updatedAt?: number;
}

interface StoreData {
  settings: StoreSettings;
  products: Product[];
  vouchers: Voucher[];
  categories: string[];
  subCategories: Record<string, string[]>;
  variantPresets: VariantPreset[];
  orders: Order[];
  fraudBlacklist: FraudBlacklistEntry[];
  pathaoConfig: PathaoConfig;
  gmailConfig?: GmailSmtpConfig;
  fraudApiConfig?: FraudApiConfig;
  analytics: AnalyticsStore;
  customers: CustomerRecord[];
  reviews: ProductReviewRecord[];
  affiliates?: AffiliateAccountRecord[];
  affiliateWithdrawals?: AffiliateWithdrawalRecord[];
  chatThreads?: ChatThreadRecord[];
  adminNotifications?: AdminNotificationRecord[];
  adminAuth: { hash: string };
  tokenSecret: string;
}

const DEFAULT_ADMIN_PASSWORD = '5482';
const LEGACY_PASSWORD_HASH = sha256('Trusted@2026');
const MAX_IMAGE_BYTES = 200 * 1024;
const MAX_HIGHLIGHTED_PRODUCTS = 100;

function normalizeHighlightedIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const item of raw) {
    const id = Math.trunc(Number(item));
    if (!Number.isFinite(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= MAX_HIGHLIGHTED_PRODUCTS) break;
  }
  return out;
}

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

const DEFAULT_SETTINGS: StoreSettings = {
  shopName: 'Trusted Shop',
  headerTagline: 'আপনার বিশ্বস্ত অনলাইন শপ',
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
  bannerText: 'স্বাগতম আমাদের অনলাইন শপে! সেরা মানের পণ্য ও দ্রুত হোম ডেলিভারি',
  bannerImage: '',
  shopLogo: 'https://res.cloudinary.com/joxfgrk7/image/upload/v1797538377/image_8c89cd29.jpg',
  footerText: '© ২০২৬ Trusted Shop — সর্বস্বত্ব সংরক্ষিত।',
  footerImage: '',
  qrImage: '',
  siteUrl: '',
  allCatLabel: 'সকল প্রোডাক্ট',
  shopAddress: 'Trusted Shop, Oxygen, Chattogram',
  shopAddressEn: 'Trusted Shop, Oxygen, Chattogram',
  shopAddressBn: 'Trusted Shop, Oxygen, Chattogram',
  googleScriptUrl:
    'https://script.google.com/macros/s/AKfycbwAsmPxR987xlxtXrnXRPAxDcNvkOIr5BR4AKwmoOnh25mWgvjjEkaEEjHqXUI8FZ2hGg/exec',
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
      'চট্টগ্রামের ভেতরে ডেলিভারি ২৪-৪৮ ঘণ্টা।',
      'অর্ডারটি কনফার্ম করতে আপনার ঠিকানা ও ফোন নম্বর দিন।',
    ],
    autoReplyEnabled: true,
    autoReplyText: 'স্বাগতম Trusted Shop-এ! আমরা খুব শীঘ্রই আপনার মেসেজের উত্তর দিচ্ছি।',
    floatingAlertEnabled: true,
    pushReminderEnabled: true,
  },
};

const DEFAULT_VARIANT_PRESETS: VariantPreset[] = [
  { name: 'সাইজ', options: ['S', 'M', 'L', 'XL', 'XXL'] },
  { name: 'কালার', options: ['কালো', 'সাদা', 'লাল', 'নীল', 'সবুজ'] },
  { name: 'মডেল', options: ['স্ট্যান্ডার্ড', 'প্রো', 'আল্ট্রা'] },
  { name: 'ওজন / পরিমাণ', options: ['২৫০ গ্রাম', '৫০০ গ্রাম', '১ কেজি'] },
];

const DEFAULT_CATEGORIES: string[] = [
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

const DEFAULT_SUB_CATEGORIES: Record<string, string[]> = {
  ইলেকট্রনিক্স: [
    'হেডফোন ও সাউন্ড',
    'চার্জার ফ্যান ও মিনি ফ্যান',
    'মাল্টিপ্লাগ ও রিমোট',
    'ইউএসবি হাব ও গ্যাজেট',
    'সোল্ডারিং ও টুলস',
    'লাইট ও অন্যান্য',
  ],
};

const DEFAULT_VOUCHERS: Voucher[] = [
  { code: 'SAVE10', type: 'percentage', value: 10, description: '১০% ফ্ল্যাট ডিসকাউন্ট পান!' },
  { code: 'CASH200', type: 'fixed', value: 200, description: '২০০ টাকা সরাসরি ক্যাশব্যাক!' },
];

const DEFAULT_PRODUCTS: Product[] = [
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

function resolveWritableDataDir(): string {
  const primary = path.resolve(process.cwd(), 'data');
  try {
    fs.mkdirSync(primary, { recursive: true });
    const probe = path.join(primary, `.probe_${process.pid}`);
    fs.writeFileSync(probe, '1');
    fs.unlinkSync(probe);
    return primary;
  } catch {
    const fallback = path.join(os.tmpdir(), 'trusted-shop-data');
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

const DATA_DIR = resolveWritableDataDir();
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const STORE_BACKUP_FILE = path.join(DATA_DIR, 'store.backup.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function buildEmptyAnalytics(): AnalyticsStore {
  return {
    dailyPageViews: {},
    visitorIdsByDate: {},
    allTimeVisitorIds: [],
    productViewsTotal: {},
    productViewsDaily: {},
    productAddToCartTotal: {},
    productAddToCartDaily: {},
    hourlyVisitors: {},
    leads: [],
  };
}

function buildDefaultPathaoConfig(): PathaoConfig {
  return {
    environment: 'production',
    clientId: '',
    clientSecret: '',
    username: '',
    password: '',
    storeId: '',
  };
}

function buildDefaultStore(): StoreData {
  return {
    settings: { ...DEFAULT_SETTINGS },
    products: DEFAULT_PRODUCTS.map((p) => ({ ...p, images: [...p.images], variants: [] })),
    vouchers: DEFAULT_VOUCHERS.map((v) => ({ ...v })),
    categories: [...DEFAULT_CATEGORIES],
    subCategories: { ...DEFAULT_SUB_CATEGORIES },
    variantPresets: DEFAULT_VARIANT_PRESETS.map((vp) => ({ ...vp, options: [...vp.options] })),
    orders: [],
    fraudBlacklist: [],
    pathaoConfig: buildDefaultPathaoConfig(),
    analytics: buildEmptyAnalytics(),
    customers: [],
    reviews: [],
    affiliates: [],
    affiliateWithdrawals: [],
    chatThreads: [],
    adminNotifications: [],
    adminAuth: { hash: sha256(DEFAULT_ADMIN_PASSWORD) },
    tokenSecret: crypto.randomBytes(32).toString('hex'),
  };
}

function sanitizeVariants(variants: unknown): ProductVariantGroup[] {
  if (!Array.isArray(variants)) return [];
  const clean: ProductVariantGroup[] = [];
  for (const g of variants) {
    if (!g || typeof g !== 'object') continue;
    const rawGroup = g as { name?: unknown; options?: unknown };
    const name = String(rawGroup.name || '').trim();
    if (!name || !Array.isArray(rawGroup.options)) continue;
    const opts: ProductVariantOption[] = [];
    const seen = new Set<string>();
    for (const o of rawGroup.options) {
      if (typeof o === 'string') {
        const label = o.trim();
        if (label && !seen.has(label)) {
          seen.add(label);
          opts.push({ label });
        }
      } else if (o && typeof o === 'object') {
        const rawOpt = o as { label?: unknown; price?: unknown; images?: unknown };
        const label = String(rawOpt.label || '').trim();
        if (!label || seen.has(label)) continue;
        seen.add(label);
        const priceNum = Number(rawOpt.price);
        const optImages = sanitizeImageUrls(rawOpt.images).slice(0, 5);
        const entry: ProductVariantOption = { label };
        if (Number.isFinite(priceNum) && priceNum > 0) entry.price = priceNum;
        if (optImages.length > 0) entry.images = optImages;
        opts.push(entry);
      }
    }
    if (opts.length > 0) {
      clean.push({ name, options: opts });
    }
  }
  return clean;
}

function sanitizeVariantPresets(presets: unknown): VariantPreset[] {
  if (!Array.isArray(presets)) return [];
  const clean: VariantPreset[] = [];
  for (const p of presets) {
    if (!p || typeof p !== 'object') continue;
    const raw = p as { name?: unknown; options?: unknown };
    const name = String(raw.name || '').trim();
    if (!name || !Array.isArray(raw.options)) continue;
    const options = Array.from(
      new Set(raw.options.map((x) => String(x || '').trim()).filter(Boolean))
    );
    if (options.length > 0) {
      clean.push({ name, options });
    }
  }
  return clean;
}

function inlineUploadIfPresent(url: string): string {
  if (!url.startsWith('/uploads/')) return url;
  try {
    const fileName = path.basename(url);
    const filePath = path.join(UPLOADS_DIR, fileName);
    if (!fs.existsSync(filePath)) return url;
    const buf = fs.readFileSync(filePath);
    if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) return url;
    const ext = path.extname(fileName).toLowerCase().replace('.', '');
    const mimeMap: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif',
      svg: 'image/svg+xml',
    };
    const mime = mimeMap[ext] || 'image/jpeg';
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return url;
  }
}

function loadStore(): StoreData {
  const fallback = buildDefaultStore();
  try {
    let sourceFile = STORE_FILE;
    if (!fs.existsSync(STORE_FILE)) {
      if (fs.existsSync(STORE_BACKUP_FILE)) {
        sourceFile = STORE_BACKUP_FILE;
      } else {
        fs.writeFileSync(STORE_FILE, JSON.stringify(fallback, null, 2), 'utf8');
        return fallback;
      }
    }
    const raw = JSON.parse(fs.readFileSync(sourceFile, 'utf8')) as Partial<StoreData>;
    const adminHash =
      raw.adminAuth?.hash && raw.adminAuth.hash !== LEGACY_PASSWORD_HASH
        ? raw.adminAuth.hash
        : sha256(DEFAULT_ADMIN_PASSWORD);

    const mergedSettings: StoreSettings = {
      ...DEFAULT_SETTINGS,
      ...(raw.settings || {}),
      orderEmail:
        typeof raw.settings?.orderEmail === 'string' && raw.settings.orderEmail.trim()
          ? raw.settings.orderEmail.trim()
          : DEFAULT_SETTINGS.orderEmail,
      highlightedProductIds: Array.isArray(raw.settings?.highlightedProductIds)
        ? normalizeHighlightedIds(raw.settings.highlightedProductIds)
        : [],
    };

    const store: StoreData = {
      settings: mergedSettings,
      products: Array.isArray(raw.products)
        ? raw.products.map((p) => ({
            ...p,
            id: Number(p.id),
            price: Number(p.price) || 0,
            images: Array.isArray(p.images) ? p.images.map((u) => inlineUploadIfPresent(String(u))) : [],
            variants: sanitizeVariants(p.variants).map((g) => ({
              ...g,
              options: g.options.map((o) =>
                o.images ? { ...o, images: o.images.map(inlineUploadIfPresent) } : o
              ),
            })),
          }))
        : fallback.products,
      vouchers: Array.isArray(raw.vouchers) ? raw.vouchers : fallback.vouchers,
      categories: Array.isArray(raw.categories) ? raw.categories : fallback.categories,
      subCategories:
        raw.subCategories && typeof raw.subCategories === 'object'
          ? raw.subCategories
          : fallback.subCategories,
      variantPresets: Array.isArray(raw.variantPresets)
        ? sanitizeVariantPresets(raw.variantPresets)
        : fallback.variantPresets,
      orders: Array.isArray(raw.orders) ? raw.orders : [],
      fraudBlacklist: Array.isArray(raw.fraudBlacklist) ? raw.fraudBlacklist : [],
      fraudApiConfig:
        raw.fraudApiConfig && typeof raw.fraudApiConfig === 'object'
          ? {
              apiUrl: String(raw.fraudApiConfig.apiUrl || '').trim(),
              apiKey: String(raw.fraudApiConfig.apiKey || '').trim(),
              updatedAt:
                typeof raw.fraudApiConfig.updatedAt === 'number'
                  ? raw.fraudApiConfig.updatedAt
                  : undefined,
            }
          : undefined,
      pathaoConfig:
        raw.pathaoConfig && typeof raw.pathaoConfig === 'object'
          ? {
              environment: raw.pathaoConfig.environment === 'sandbox' ? 'sandbox' : 'production',
              clientId: String(raw.pathaoConfig.clientId || '').trim(),
              clientSecret: String(raw.pathaoConfig.clientSecret || '').trim(),
              username: String(raw.pathaoConfig.username || '').trim(),
              password: String(raw.pathaoConfig.password || '').trim(),
              storeId: String(raw.pathaoConfig.storeId || '').trim(),
              updatedAt:
                typeof raw.pathaoConfig.updatedAt === 'number'
                  ? raw.pathaoConfig.updatedAt
                  : undefined,
            }
          : buildDefaultPathaoConfig(),
      gmailConfig:
        raw.gmailConfig && typeof raw.gmailConfig === 'object'
          ? {
              user: String(raw.gmailConfig.user || '').trim(),
              appPassword: String(raw.gmailConfig.appPassword || '').replace(/\s+/g, ''),
              updatedAt:
                typeof raw.gmailConfig.updatedAt === 'number'
                  ? raw.gmailConfig.updatedAt
                  : undefined,
            }
          : undefined,
      analytics:
        raw.analytics && typeof raw.analytics === 'object'
          ? {
              dailyPageViews:
                raw.analytics.dailyPageViews && typeof raw.analytics.dailyPageViews === 'object'
                  ? raw.analytics.dailyPageViews
                  : {},
              visitorIdsByDate:
                raw.analytics.visitorIdsByDate && typeof raw.analytics.visitorIdsByDate === 'object'
                  ? raw.analytics.visitorIdsByDate
                  : {},
              allTimeVisitorIds: Array.isArray(raw.analytics.allTimeVisitorIds)
                ? raw.analytics.allTimeVisitorIds
                : [],
              productViewsTotal:
                raw.analytics.productViewsTotal && typeof raw.analytics.productViewsTotal === 'object'
                  ? raw.analytics.productViewsTotal
                  : {},
              productViewsDaily:
                raw.analytics.productViewsDaily && typeof raw.analytics.productViewsDaily === 'object'
                  ? raw.analytics.productViewsDaily
                  : {},
              leads: Array.isArray(raw.analytics.leads) ? raw.analytics.leads : [],
            }
          : buildEmptyAnalytics(),
      customers: Array.isArray(raw.customers) ? raw.customers : [],
      reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
      adminAuth: { hash: adminHash },
      tokenSecret: raw.tokenSecret || fallback.tokenSecret,
    };
    return store;
  } catch {
    if (fs.existsSync(STORE_BACKUP_FILE)) {
      try {
        const backupRaw = JSON.parse(fs.readFileSync(STORE_BACKUP_FILE, 'utf8')) as StoreData;
        fs.writeFileSync(STORE_FILE, JSON.stringify(backupRaw, null, 2), 'utf8');
        return backupRaw;
      } catch {
        // fall through to default
      }
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

let store: StoreData = loadStore();
let writeChain: Promise<void> = Promise.resolve();

function persistStore(): Promise<void> {
  const snapshot = JSON.stringify(store, null, 2);
  writeChain = writeChain.then(async () => {
    const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmpFile, snapshot, 'utf8');
    await fs.promises.rename(tmpFile, STORE_FILE);
    await fs.promises.writeFile(STORE_BACKUP_FILE, snapshot, 'utf8');
  });
  return writeChain;
}

function sanitizeImageUrls(images: unknown): string[] {
  if (!Array.isArray(images)) return [];
  return images.filter(
    (u): u is string =>
      typeof u === 'string' &&
      (u.startsWith('/uploads/') ||
        /^https?:\/\//i.test(u) ||
        (/^data:image\//i.test(u) && u.length <= 400 * 1024))
  );
}

function safeEqualHex(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

function createAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      pv: store.adminAuth.hash.slice(0, 16),
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', store.tokenSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string | undefined): boolean {
  if (!token || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', store.tokenSecret)
    .update(payloadB64)
    .digest('base64url');
  if (!safeEqualHex(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      exp?: number;
      pv?: string;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return false;
    if (parsed.pv !== store.adminAuth.hash.slice(0, 16)) return false;
    return true;
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!verifyAdminToken(token)) {
    res.status(401).json({ ok: false, error: 'UNAUTHORIZED' });
    return;
  }
  next();
}

// =========================================================================
// Customer Password Hashing (scrypt + random salt) & Session Management
// =========================================================================
const customerSessions = new Map<string, { customerId: string; exp: number }>();
const CUSTOMER_SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function hashCustomerPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyCustomerPassword(password: string, salt: string, storedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(storedHash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function createCustomerSession(customerId: string): string {
  const token = crypto.randomBytes(32).toString('base64url');
  customerSessions.set(token, { customerId, exp: Date.now() + CUSTOMER_SESSION_TTL_MS });
  if (customerSessions.size > 5000) {
    const now = Date.now();
    for (const [k, v] of customerSessions.entries()) {
      if (v.exp < now) customerSessions.delete(k);
    }
  }
  return token;
}

function getAuthenticatedCustomer(req: Request): CustomerRecord | null {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  const session = customerSessions.get(token);
  if (!session || Date.now() > session.exp) {
    customerSessions.delete(token);
    return null;
  }
  const found = (store.customers || []).find((c) => c.customerId === session.customerId);
  return found || null;
}

function requireCustomer(req: Request, res: Response, next: NextFunction): void {
  const customer = getAuthenticatedCustomer(req);
  if (!customer) {
    res.status(401).json({ ok: false, error: 'CUSTOMER_UNAUTHORIZED' });
    return;
  }
  (req as Request & { customer?: CustomerRecord }).customer = customer;
  next();
}

function toSafeCustomer(c: CustomerRecord) {
  return {
    customerId: c.customerId,
    name: c.name,
    ...(c.phone ? { phone: c.phone } : {}),
    ...(c.email ? { email: c.email } : {}),
    ...(c.gender ? { gender: c.gender } : {}),
    ...(c.birthday ? { birthday: c.birthday } : {}),
    quickLoginEnabled: Boolean(c.quickLoginEnabled),
    addresses: Array.isArray(c.addresses) ? c.addresses : [],
    recentlyViewedIds: Array.isArray(c.recentlyViewedIds) ? c.recentlyViewedIds : [],
    wishlistProductIds: Array.isArray(c.wishlistProductIds) ? c.wishlistProductIds : [],
    createdAt: c.createdAt,
    ...(c.updatedAt ? { updatedAt: c.updatedAt } : {}),
  };
}

function recomputeProductRating(productId: number): Product | undefined {
  const productReviews = (store.reviews || []).filter((r) => r.productId === productId);
  const count = productReviews.length;
  const avg =
    count > 0
      ? Math.round((productReviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
      : 0;
  let updated: Product | undefined;
  store.products = store.products.map((p) => {
    if (p.id !== productId) return p;
    updated = { ...p, ratingAvg: avg, reviewCount: count };
    return updated;
  });
  return updated;
}

function sanitizePromoBanners(raw: unknown): PromoBannerSlide[] {
  if (!Array.isArray(raw)) return [];
  const out: PromoBannerSlide[] = [];
  for (const item of raw.slice(0, 10)) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const imageUrl = String(r.imageUrl || '').trim();
    const titleEn = String(r.titleEn || '').trim().slice(0, 120);
    const titleBn = String(r.titleBn || '').trim().slice(0, 120);
    const badgeEn = r.badgeEn ? String(r.badgeEn).trim().slice(0, 40) : '';
    const badgeBn = r.badgeBn ? String(r.badgeBn).trim().slice(0, 40) : '';
    const subtitleEn = r.subtitleEn ? String(r.subtitleEn).trim().slice(0, 200) : '';
    const subtitleBn = r.subtitleBn ? String(r.subtitleBn).trim().slice(0, 200) : '';
    const okUrl =
      imageUrl === '' ||
      imageUrl.startsWith('/uploads/') ||
      imageUrl.startsWith('/src/assets/') ||
      /^https?:\/\//i.test(imageUrl) ||
      (/^data:image\//i.test(imageUrl) && imageUrl.length <= 420 * 1024);
    if (!okUrl) continue;
    if (!imageUrl && !titleEn && !titleBn && !badgeEn && !subtitleEn) continue;
    out.push({
      id: String(r.id || `promo_${Date.now()}_${out.length}`).trim().slice(0, 80),
      imageUrl,
      titleEn,
      titleBn,
      ...(subtitleEn ? { subtitleEn } : {}),
      ...(subtitleBn ? { subtitleBn } : {}),
      ...(badgeEn ? { badgeEn } : {}),
      ...(badgeBn ? { badgeBn } : {}),
      ...(r.linkUrl && /^https?:\/\//i.test(String(r.linkUrl).trim())
        ? { linkUrl: String(r.linkUrl).trim().slice(0, 300) }
        : {}),
      enabled: r.enabled !== false,
    });
  }
  return out;
}

const DEFAULT_NOTIFY_EMAIL = 'trustedstore882@gmail.com';
const sentEmailOrderIds = new Set<string>();

function isValidEmailAddress(value: string): boolean {
  const s = value.trim();
  if (!s || s.length > 160 || /[\r\n,;<>]/.test(s)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maskEmailAddress(email: string): string {
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 1) return trimmed ? `***${trimmed.slice(Math.max(0, atIdx))}` : '';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx);
  const visible = local.slice(0, Math.min(3, local.length));
  return `${visible}***${domain}`;
}

function cleanEnvValue(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

function resolveOrderNotifyConfig(
  settings: StoreSettings,
  overrideRecipient?: string,
  gmailConfig?: GmailSmtpConfig
): {
  configured: boolean;
  gmailUser: string;
  gmailAppPassword: string;
  recipientEmail: string;
  source: 'database' | 'env' | 'none';
} {
  const dbUser = String(gmailConfig?.user || '').trim();
  const dbPass = String(gmailConfig?.appPassword || '').replace(/\s+/g, '');
  const envUser = cleanEnvValue(process.env.GMAIL_USER);
  const envPass = cleanEnvValue(
    process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS
  ).replace(/\s+/g, '');

  const hasDb = Boolean(dbUser || dbPass);
  const gmailUser = dbUser || envUser;
  const gmailAppPassword = dbPass || envPass;
  const envNotify = cleanEnvValue(process.env.ORDER_NOTIFY_EMAIL);
  const settingsEmail = String(settings.orderEmail || '').trim();
  const overrideEmail = String(overrideRecipient || '').trim();

  const candidates = [overrideEmail, settingsEmail, envNotify, gmailUser, DEFAULT_NOTIFY_EMAIL];
  const recipientEmail =
    candidates.find((c) => c && isValidEmailAddress(c)) || DEFAULT_NOTIFY_EMAIL;

  const configured = isValidEmailAddress(gmailUser) && gmailAppPassword.length >= 8;
  const source: 'database' | 'env' | 'none' = hasDb
    ? 'database'
    : envUser || envPass
      ? 'env'
      : 'none';
  return { configured, gmailUser, gmailAppPassword, recipientEmail, source };
}

function buildOrderEmailContent(order: Order, settings: StoreSettings): {
  subject: string;
  text: string;
  html: string;
} {
  const shopName = (settings.shopName || 'Trusted Shop').trim();
  const paymentText =
    order.paymentMethod === 'bKash/Nagad'
      ? `bKash / Nagad (Sender: ${order.senderNumber}, TrxID: ${order.trxId})`
      : 'ক্যাশ অন ডেলিভারি (COD)';
  const deliveryText = `${order.deliveryLabel || order.deliveryMethod} (৳ ${order.deliveryCharge})`;

  const textItems = (order.items || [])
    .map((item, idx) => {
      const title = item.variantSummary ? `${item.title} (${item.variantSummary})` : item.title;
      return `${idx + 1}. ${title} × ${item.qty} = ৳ ${item.price * item.qty}`;
    })
    .join('\n');

  const text = [
    `${shopName} — নতুন অর্ডার কনফার্মেশন`,
    `অর্ডার আইডি: ${order.orderId}`,
    `তারিখ: ${order.date || order.dateISO}`,
    '',
    `ক্রেতার নাম: ${order.customerName}`,
    `মোবাইল: ${order.phone}`,
    order.email ? `ইমেইল / অন্যান্য ঠিকানা: ${order.email}` : null,
    `ডেলিভারি ঠিকানা: ${order.address}`,
    '',
    'অর্ডারকৃত প্রোডাক্ট:',
    textItems,
    '',
    `উপমোট: ৳ ${order.subtotal}`,
    order.voucherDiscount && order.voucherDiscount > 0
      ? `ভাউচার ডিসকাউন্ট${order.voucherCode ? ` (${order.voucherCode})` : ''}: - ৳ ${order.voucherDiscount}`
      : null,
    order.socialFollowDiscount && order.socialFollowDiscount > 0
      ? `সোশ্যাল ফলো ডিসকাউন্ট${order.socialFollowDiscountPercent ? ` (${order.socialFollowDiscountPercent}%)` : ''}: - ৳ ${order.socialFollowDiscount}`
      : null,
    order.discount > 0 &&
    !(order.voucherDiscount && order.voucherDiscount > 0) &&
    !(order.socialFollowDiscount && order.socialFollowDiscount > 0)
      ? `ডিসকাউন্ট${order.voucherCode ? ` (${order.voucherCode})` : ''}: - ৳ ${order.discount}`
      : null,
    `ডেলিভারি: ${deliveryText}`,
    `সর্বমোট বিল: ৳ ${order.total}`,
    `পেমেন্ট মাধ্যম: ${paymentText}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const htmlRows = (order.items || [])
    .map((item, idx) => {
      const title = escapeHtml(item.title);
      const variant = item.variantSummary
        ? `<div style="font-size:12px;color:#047857;margin-top:2px;">${escapeHtml(item.variantSummary)}</div>`
        : '';
      const lineTotal = (Number(item.price) || 0) * (Number(item.qty) || 1);
      return `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">
            ${idx + 1}. ${title}${variant}
          </td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#334155;text-align:center;">
            ${escapeHtml(item.qty)}
          </td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;text-align:right;font-weight:600;">
            ৳ ${escapeHtml(lineTotal)}
          </td>
        </tr>`;
    })
    .join('');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:20px;color:#0f172a;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:#0f172a;color:#ffffff;padding:18px 22px;">
          <div style="font-size:12px;color:#fbbf24;font-weight:700;letter-spacing:0.5px;">${escapeHtml(shopName)}</div>
          <h2 style="margin:4px 0 0;font-size:18px;">নতুন অর্ডার: #${escapeHtml(order.orderId)}</h2>
          <div style="margin-top:4px;font-size:12px;color:#cbd5e1;">তারিখ: ${escapeHtml(order.date || order.dateISO)}</div>
        </div>
        <div style="padding:20px 22px;">
          <div style="background:#f1f5f9;border-radius:8px;padding:12px 14px;margin-bottom:16px;font-size:13px;line-height:1.6;">
            <div><strong>ক্রেতার নাম:</strong> ${escapeHtml(order.customerName)}</div>
            <div><strong>মোবাইল:</strong> <a href="tel:${escapeHtml(order.phone)}" style="color:#0369a1;text-decoration:none;">${escapeHtml(order.phone)}</a></div>
            ${order.email ? `<div><strong>ইমেইল / অন্যান্য ঠিকানা:</strong> ${escapeHtml(order.email)}</div>` : ''}
            <div><strong>ঠিকানা:</strong> ${escapeHtml(order.address)}</div>
            <div><strong>পেমেন্ট:</strong> ${escapeHtml(paymentText)}</div>
            <div><strong>ডেলিভারি:</strong> ${escapeHtml(deliveryText)}</div>
          </div>

          <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
            <thead>
              <tr style="background:#f8fafc;">
                <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:left;font-size:12px;color:#475569;">প্রোডাক্ট</th>
                <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:center;font-size:12px;color:#475569;">পরিমাণ</th>
                <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:right;font-size:12px;color:#475569;">দাম</th>
              </tr>
            </thead>
            <tbody>${htmlRows}</tbody>
          </table>

          <div style="border-top:1px solid #cbd5e1;padding-top:10px;font-size:13px;line-height:1.7;text-align:right;">
            <div>উপমোট: <strong>৳ ${escapeHtml(order.subtotal)}</strong></div>
            ${
              order.voucherDiscount && order.voucherDiscount > 0
                ? `<div style="color:#047857;">ভাউচার ডিসকাউন্ট${order.voucherCode ? ` (${escapeHtml(order.voucherCode)})` : ''}: <strong>- ৳ ${escapeHtml(order.voucherDiscount)}</strong></div>`
                : ''
            }
            ${
              order.socialFollowDiscount && order.socialFollowDiscount > 0
                ? `<div style="color:#c2410c;">সোশ্যাল ফলো ডিসকাউন্ট${order.socialFollowDiscountPercent ? ` (${escapeHtml(order.socialFollowDiscountPercent)}%)` : ''}: <strong>- ৳ ${escapeHtml(order.socialFollowDiscount)}</strong></div>`
                : ''
            }
            ${
              order.discount > 0 &&
              !(order.voucherDiscount && order.voucherDiscount > 0) &&
              !(order.socialFollowDiscount && order.socialFollowDiscount > 0)
                ? `<div style="color:#047857;">ডিসকাউন্ট${order.voucherCode ? ` (${escapeHtml(order.voucherCode)})` : ''}: <strong>- ৳ ${escapeHtml(order.discount)}</strong></div>`
                : ''
            }
            <div>ডেলিভারি চার্জ: <strong>৳ ${escapeHtml(order.deliveryCharge)}</strong></div>
            <div style="font-size:16px;color:#047857;margin-top:4px;">সর্বমোট বিল: <strong>৳ ${escapeHtml(order.total)}</strong></div>
          </div>
        </div>
      </div>
    </div>`;

  return {
    subject: `নতুন অর্ডার #${order.orderId} — ${order.customerName} (৳ ${order.total})`,
    text,
    html,
  };
}

async function sendOrderEmailNotification(
  order: Order,
  settings: StoreSettings,
  overrideRecipient?: string,
  gmailConfig?: GmailSmtpConfig
): Promise<{ sent: boolean; reason?: string }> {
  const cfg = resolveOrderNotifyConfig(settings, overrideRecipient, gmailConfig);
  if (!cfg.configured) {
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: cfg.gmailUser,
        pass: cfg.gmailAppPassword,
      },
      connectionTimeout: 12000,
      greetingTimeout: 12000,
      socketTimeout: 20000,
    });

    const shopDisplay = (settings.shopName || 'Trusted Shop').replace(/[\r\n"]/g, '').trim() || 'Trusted Shop';
    const { subject, text, html } = buildOrderEmailContent(order, settings);

    await transporter.sendMail({
      from: `"${shopDisplay}" <${cfg.gmailUser}>`,
      to: cfg.recipientEmail,
      subject,
      text,
      html,
    });

    return { sent: true };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'SMTP_SEND_FAILED';
    const isAuthErr = /535|5\.7\.8|badcredentials|invalid login|eauth/i.test(rawMsg);
    const msg = isAuthErr
      ? 'Gmail SMTP Authentication ব্যর্থ (535 BadCredentials)। আপনার Google Account-এ 2-Step Verification চালু করে ১৬-ডিজিটের সঠিক Google App Password ব্যবহার করুন এবং সাধারণ পাসওয়ার্ড দেবেন না।'
      : rawMsg;
    console.error('Order email notification failed:', rawMsg);
    return { sent: false, reason: msg };
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '25mb' }));

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '30d',
      fallthrough: false,
    })
  );

  // Explicit PWA Manifest & PNG Icon routes (HTTP 200 without auth redirect in dev & prod)
  const manifestJsonPayload = JSON.stringify(PWA_MANIFEST);
  app.get('/manifest.json', (_req: Request, res: Response) => {
    res.status(200);
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.send(manifestJsonPayload);
  });

  app.get(['/icon-192.png', '/pwa-192x192.png'], (_req: Request, res: Response) => {
    res.status(200);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(ICON_192_PNG);
  });

  app.get(
    ['/icon-512.png', '/pwa-512x512.png', '/pwa-maskable-512x512.png'],
    (_req: Request, res: Response) => {
      res.status(200);
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(ICON_512_PNG);
    }
  );

  // Public Storefront Bootstrap
  app.get('/api/store', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      settings: store.settings,
      products: store.products,
      vouchers: store.vouchers,
      categories: store.categories,
      subCategories: store.subCategories,
      variantPresets: store.variantPresets,
      reviews: (store.reviews || []).slice(0, 500),
    });
  });

  // Admin Login & Password Change
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ ok: false, error: 'PASSWORD_REQUIRED' });
      return;
    }
    const candidateHash = sha256(password);
    if (!safeEqualHex(candidateHash, store.adminAuth.hash)) {
      res.status(401).json({ ok: false, error: 'INVALID_PASSWORD' });
      return;
    }
    res.json({ ok: true, token: createAdminToken() });
  });

  app.post('/api/admin/change-password', requireAdmin, async (req: Request, res: Response) => {
    const currentPw = typeof req.body?.currentPw === 'string' ? req.body.currentPw : '';
    const newPw = typeof req.body?.newPw === 'string' ? req.body.newPw : '';

    if (!safeEqualHex(sha256(currentPw), store.adminAuth.hash)) {
      res.status(400).json({ ok: false, error: 'WRONG_CURRENT_PASSWORD' });
      return;
    }
    if (newPw.length < 4) {
      res.status(400).json({ ok: false, error: 'WEAK_PASSWORD' });
      return;
    }

    store.adminAuth = { hash: sha256(newPw) };
    await persistStore();
    res.json({ ok: true, token: createAdminToken() });
  });

  // Image Upload (< 200 KB direct upload)
  app.post('/api/upload', requireAdmin, async (req: Request, res: Response) => {
    try {
      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ ok: false, error: 'INVALID_IMAGE_DATA' });
        return;
      }

      const mime = match[1].toLowerCase();
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0) {
        res.status(400).json({ ok: false, error: 'EMPTY_FILE' });
        return;
      }
      if (buffer.length > MAX_IMAGE_BYTES) {
        res.status(413).json({ ok: false, error: 'FILE_TOO_LARGE' });
        return;
      }

      const extMap: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif',
        'image/svg+xml': 'svg',
      };
      const ext = extMap[mime] || 'jpg';
      const fileName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const targetPath = path.join(UPLOADS_DIR, fileName);
      await fs.promises.writeFile(targetPath, buffer);

      res.json({
        ok: true,
        url: `/uploads/${fileName}`,
        sizeKB: Math.max(1, Math.round(buffer.length / 1024)),
      });
    } catch {
      res.status(500).json({ ok: false, error: 'UPLOAD_FAILED' });
    }
  });

  // Products CRUD
  app.post('/api/products', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Partial<Product>;
    const title = String(body?.title || '').trim();
    const category = String(body?.category || '').trim();
    if (!title || !category) {
      res.status(400).json({ ok: false, error: 'MISSING_FIELDS' });
      return;
    }

    const maxId = store.products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 100);
    const requestedId = Number(body?.id);
    const id =
      Number.isFinite(requestedId) &&
      requestedId > 0 &&
      !store.products.some((p) => p.id === requestedId)
        ? requestedId
        : maxId + 1;

    const salePriceRaw = Number(body?.salePrice);
    const discountPctRaw = Number(body?.discountPercent);
    const discountDaysRaw = Number(body?.discountDurationDays);
    const discountHoursRaw = Number(body?.discountDurationHours);
    const discountStartedRaw = Number(body?.discountStartedAt);
    const discountExpiresRaw = Number(body?.discountExpiresAt);
    const stockRaw = Number(body?.stock);
    const stockAlertRaw = Number(body?.stockAlert);
    const weightRaw = Number(body?.weightKg);

    const product: Product = {
      id,
      title,
      ...(typeof body?.titleEn === 'string' && body.titleEn.trim() ? { titleEn: body.titleEn.trim() } : {}),
      ...(typeof body?.titleBn === 'string' && body.titleBn.trim() ? { titleBn: body.titleBn.trim() } : {}),
      price: Math.max(0, Number(body?.price) || 0),
      ...(Number.isFinite(salePriceRaw) && salePriceRaw > 0 ? { salePrice: salePriceRaw } : {}),
      ...(Number.isFinite(discountPctRaw) && discountPctRaw > 0 && discountPctRaw < 100
        ? { discountPercent: Math.round(discountPctRaw) }
        : {}),
      ...(Number.isFinite(discountDaysRaw) && discountDaysRaw > 0
        ? { discountDurationDays: Math.round(discountDaysRaw) }
        : {}),
      ...(Number.isFinite(discountHoursRaw) && discountHoursRaw > 0
        ? { discountDurationHours: Math.round(discountHoursRaw) }
        : {}),
      ...(typeof body?.timedDiscountEnabled === 'boolean'
        ? { timedDiscountEnabled: body.timedDiscountEnabled }
        : {}),
      ...(Number.isFinite(discountStartedRaw) && discountStartedRaw > 0
        ? { discountStartedAt: Math.round(discountStartedRaw) }
        : {}),
      ...(Number.isFinite(discountExpiresRaw) && discountExpiresRaw > 0
        ? { discountExpiresAt: Math.round(discountExpiresRaw) }
        : {}),
      ...(typeof body?.sku === 'string' && body.sku.trim()
        ? { sku: body.sku.trim().slice(0, 80) }
        : {}),
      ...(Number.isFinite(stockRaw) && stockRaw >= 0 ? { stock: Math.round(stockRaw) } : {}),
      ...(Number.isFinite(stockAlertRaw) && stockAlertRaw >= 0
        ? { stockAlert: Math.round(stockAlertRaw) }
        : {}),
      ...(Number.isFinite(weightRaw) && weightRaw >= 0 ? { weightKg: weightRaw } : {}),
      isFreeDelivery: Boolean(body?.isFreeDelivery),
      officialWarranty: Boolean(body?.officialWarranty),
      hasReturnWarranty: Boolean(body?.hasReturnWarranty),
      ...(typeof body?.offerBadge === 'string' && body.offerBadge.trim()
        ? { offerBadge: body.offerBadge.trim().slice(0, 40) }
        : {}),
      showOnHome: body?.showOnHome !== false,
      ...(typeof body?.homeOrder === 'number' && Number.isFinite(body.homeOrder) && body.homeOrder > 0
        ? { homeOrder: Math.round(body.homeOrder) }
        : {}),
      topReviewed: Boolean(body?.topReviewed),
      ratingAvg: 0,
      reviewCount: 0,
      status: body?.status === 'Inactive' ? 'Inactive' : 'Active',
      category,
      ...(typeof body?.categoryEn === 'string' && body.categoryEn.trim() ? { categoryEn: body.categoryEn.trim() } : {}),
      ...(typeof body?.categoryBn === 'string' && body.categoryBn.trim() ? { categoryBn: body.categoryBn.trim() } : {}),
      subCategory: String(body?.subCategory || '').trim(),
      emoji: String(body?.emoji || '🎁').trim() || '🎁',
      description: String(body?.description || '').trim(),
      ...(typeof body?.descriptionEn === 'string' && body.descriptionEn.trim() ? { descriptionEn: body.descriptionEn.trim() } : {}),
      ...(typeof body?.descriptionBn === 'string' && body.descriptionBn.trim() ? { descriptionBn: body.descriptionBn.trim() } : {}),
      images: sanitizeImageUrls(body?.images),
      variants: sanitizeVariants(body?.variants),
      ...(typeof body?.commissionPercent === 'number' &&
      Number.isFinite(body.commissionPercent) &&
      body.commissionPercent >= 0 &&
      body.commissionPercent <= 80
        ? { commissionPercent: Math.round(body.commissionPercent * 100) / 100 }
        : {}),
      ...(typeof body?.deletedAt === 'number' && body.deletedAt > 0
        ? { deletedAt: Math.round(body.deletedAt) }
        : {}),
    };

    store.products = [product, ...store.products];
    await persistStore();
    res.json({ ok: true, product, products: store.products });
  });

  app.put('/api/products/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'INVALID_ID' });
      return;
    }

    const body = req.body as Partial<Product>;
    const title = String(body?.title || '').trim();
    const category = String(body?.category || '').trim();
    if (!title || !category) {
      res.status(400).json({ ok: false, error: 'MISSING_FIELDS' });
      return;
    }

    const salePriceRaw = Number(body?.salePrice);
    const discountPctRaw = Number(body?.discountPercent);
    const discountDaysRaw = Number(body?.discountDurationDays);
    const discountHoursRaw = Number(body?.discountDurationHours);
    const discountStartedRaw = Number(body?.discountStartedAt);
    const discountExpiresRaw = Number(body?.discountExpiresAt);
    const stockRaw = Number(body?.stock);
    const stockAlertRaw = Number(body?.stockAlert);
    const weightRaw = Number(body?.weightKg);
    const existingProductForRating = store.products.find((p) => p.id === id);

    const updated: Product = {
      id,
      title,
      ...(typeof body?.titleEn === 'string' && body.titleEn.trim() ? { titleEn: body.titleEn.trim() } : {}),
      ...(typeof body?.titleBn === 'string' && body.titleBn.trim() ? { titleBn: body.titleBn.trim() } : {}),
      price: Math.max(0, Number(body?.price) || 0),
      ...(Number.isFinite(salePriceRaw) && salePriceRaw > 0 ? { salePrice: salePriceRaw } : {}),
      ...(Number.isFinite(discountPctRaw) && discountPctRaw > 0 && discountPctRaw < 100
        ? { discountPercent: Math.round(discountPctRaw) }
        : {}),
      ...(Number.isFinite(discountDaysRaw) && discountDaysRaw > 0
        ? { discountDurationDays: Math.round(discountDaysRaw) }
        : {}),
      ...(Number.isFinite(discountHoursRaw) && discountHoursRaw > 0
        ? { discountDurationHours: Math.round(discountHoursRaw) }
        : {}),
      ...(typeof body?.timedDiscountEnabled === 'boolean'
        ? { timedDiscountEnabled: body.timedDiscountEnabled }
        : {}),
      ...(Number.isFinite(discountStartedRaw) && discountStartedRaw > 0
        ? { discountStartedAt: Math.round(discountStartedRaw) }
        : {}),
      ...(Number.isFinite(discountExpiresRaw) && discountExpiresRaw > 0
        ? { discountExpiresAt: Math.round(discountExpiresRaw) }
        : {}),
      ...(typeof body?.sku === 'string' && body.sku.trim()
        ? { sku: body.sku.trim().slice(0, 80) }
        : {}),
      ...(Number.isFinite(stockRaw) && stockRaw >= 0 ? { stock: Math.round(stockRaw) } : {}),
      ...(Number.isFinite(stockAlertRaw) && stockAlertRaw >= 0
        ? { stockAlert: Math.round(stockAlertRaw) }
        : {}),
      ...(Number.isFinite(weightRaw) && weightRaw >= 0 ? { weightKg: weightRaw } : {}),
      isFreeDelivery: Boolean(body?.isFreeDelivery),
      officialWarranty: Boolean(body?.officialWarranty),
      hasReturnWarranty: Boolean(body?.hasReturnWarranty),
      ...(typeof body?.offerBadge === 'string' && body.offerBadge.trim()
        ? { offerBadge: body.offerBadge.trim().slice(0, 40) }
        : {}),
      showOnHome:
        typeof body?.showOnHome === 'boolean'
          ? body.showOnHome
          : existingProductForRating?.showOnHome !== false,
      ...(body && 'homeOrder' in body
        ? typeof body.homeOrder === 'number' && Number.isFinite(body.homeOrder) && body.homeOrder > 0
          ? { homeOrder: Math.round(body.homeOrder) }
          : {}
        : existingProductForRating?.homeOrder && existingProductForRating.homeOrder > 0
          ? { homeOrder: existingProductForRating.homeOrder }
          : {}),
      topReviewed: Boolean(body?.topReviewed),
      ratingAvg: existingProductForRating?.ratingAvg ?? 0,
      reviewCount: existingProductForRating?.reviewCount ?? 0,
      status: body?.status === 'Inactive' ? 'Inactive' : 'Active',
      category,
      ...(typeof body?.categoryEn === 'string' && body.categoryEn.trim() ? { categoryEn: body.categoryEn.trim() } : {}),
      ...(typeof body?.categoryBn === 'string' && body.categoryBn.trim() ? { categoryBn: body.categoryBn.trim() } : {}),
      subCategory: String(body?.subCategory || '').trim(),
      emoji: String(body?.emoji || '🎁').trim() || '🎁',
      description: String(body?.description || '').trim(),
      ...(typeof body?.descriptionEn === 'string' && body.descriptionEn.trim() ? { descriptionEn: body.descriptionEn.trim() } : {}),
      ...(typeof body?.descriptionBn === 'string' && body.descriptionBn.trim() ? { descriptionBn: body.descriptionBn.trim() } : {}),
      images: sanitizeImageUrls(body?.images),
      variants: sanitizeVariants(body?.variants),
      ...(typeof body?.commissionPercent === 'number' &&
      Number.isFinite(body.commissionPercent) &&
      body.commissionPercent >= 0 &&
      body.commissionPercent <= 80
        ? { commissionPercent: Math.round(body.commissionPercent * 100) / 100 }
        : existingProductForRating?.commissionPercent !== undefined
          ? { commissionPercent: existingProductForRating.commissionPercent }
          : {}),
      ...(typeof body?.deletedAt === 'number' && body.deletedAt > 0
        ? { deletedAt: Math.round(body.deletedAt) }
        : {}),
    };

    const exists = Boolean(existingProductForRating);
    store.products = exists
      ? store.products.map((p) => (p.id === id ? updated : p))
      : [...store.products, updated];

    await persistStore();
    res.json({ ok: true, product: updated, products: store.products });
  });

  app.delete('/api/products/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    store.products = store.products.filter((p) => p.id !== id);
    await persistStore();
    res.json({ ok: true, products: store.products });
  });

  // Config updates (settings, vouchers, categories, subCategories, variantPresets)
  app.put('/api/config/:key', requireAdmin, async (req: Request, res: Response) => {
    const key = String(req.params.key || '');
    const value = req.body?.value;

    if (key === 'settings' && value && typeof value === 'object') {
      const incoming = value as Partial<StoreSettings>;
      const rawEmail =
        typeof incoming.orderEmail === 'string'
          ? incoming.orderEmail.trim()
          : store.settings.orderEmail || DEFAULT_SETTINGS.orderEmail || '';
      if (rawEmail && !isValidEmailAddress(rawEmail)) {
        res.status(400).json({ ok: false, error: 'INVALID_ORDER_EMAIL' });
        return;
      }
      store.settings = {
        ...DEFAULT_SETTINGS,
        ...store.settings,
        ...incoming,
        freeDeliveryMinAmount:
          typeof incoming.freeDeliveryMinAmount === 'number' &&
          Number.isFinite(incoming.freeDeliveryMinAmount)
            ? Math.max(0, Math.round(incoming.freeDeliveryMinAmount))
            : typeof store.settings.freeDeliveryMinAmount === 'number'
              ? store.settings.freeDeliveryMinAmount
              : 1000,
        announcementEnabled:
          typeof incoming.announcementEnabled === 'boolean'
            ? incoming.announcementEnabled
            : store.settings.announcementEnabled !== false,
        ...(Array.isArray(incoming.promoBanners)
          ? { promoBanners: sanitizePromoBanners(incoming.promoBanners) }
          : {}),
        ...(Array.isArray(incoming.weightSlabs)
          ? {
              weightSlabs: incoming.weightSlabs
                .filter((sl) => sl && typeof sl === 'object')
                .slice(0, 20)
                .map((sl, idx) => ({
                  id: String(sl.id || `slab_${idx + 1}`).slice(0, 40),
                  minWeightKg: Math.max(0, Number(sl.minWeightKg) || 0),
                  maxWeightKg: Math.max(0.1, Number(sl.maxWeightKg) || 1),
                  insideCharge: Math.max(0, Math.round(Number(sl.insideCharge) || 0)),
                  outsideCharge: Math.max(0, Math.round(Number(sl.outsideCharge) || 0)),
                })),
            }
          : {}),
        ...(typeof incoming.extraKgInsideCharge === 'number' && Number.isFinite(incoming.extraKgInsideCharge)
          ? { extraKgInsideCharge: Math.max(0, Math.round(incoming.extraKgInsideCharge)) }
          : {}),
        ...(typeof incoming.extraKgOutsideCharge === 'number' && Number.isFinite(incoming.extraKgOutsideCharge)
          ? { extraKgOutsideCharge: Math.max(0, Math.round(incoming.extraKgOutsideCharge)) }
          : {}),
        ...(typeof incoming.defaultBaseWeightKg === 'number' && Number.isFinite(incoming.defaultBaseWeightKg)
          ? { defaultBaseWeightKg: Math.max(0.05, Math.min(50, Number(incoming.defaultBaseWeightKg))) }
          : {}),
        orderEmail: rawEmail || DEFAULT_SETTINGS.orderEmail,
        highlightedProductIds: Array.isArray(incoming.highlightedProductIds)
          ? normalizeHighlightedIds(incoming.highlightedProductIds)
          : store.settings.highlightedProductIds || [],
        facebookUrl: (() => {
          const raw = typeof incoming.facebookUrl === 'string' ? incoming.facebookUrl.trim() : store.settings.facebookUrl || '';
          if (!raw) return '';
          try {
            const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
            return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString().slice(0, 300) : '';
          } catch {
            return '';
          }
        })(),
        youtubeUrl: (() => {
          const raw = typeof incoming.youtubeUrl === 'string' ? incoming.youtubeUrl.trim() : store.settings.youtubeUrl || '';
          if (!raw) return '';
          try {
            const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
            return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString().slice(0, 300) : '';
          } catch {
            return '';
          }
        })(),
        socialFollowDiscountEnabled:
          typeof incoming.socialFollowDiscountEnabled === 'boolean'
            ? incoming.socialFollowDiscountEnabled
            : Boolean(store.settings.socialFollowDiscountEnabled),
        socialFollowDiscountPercent: (() => {
          const rawPct =
            typeof incoming.socialFollowDiscountPercent === 'number' &&
            Number.isFinite(incoming.socialFollowDiscountPercent)
              ? incoming.socialFollowDiscountPercent
              : typeof store.settings.socialFollowDiscountPercent === 'number'
                ? store.settings.socialFollowDiscountPercent
                : 5;
          return Math.max(0, Math.min(50, Math.round(rawPct)));
        })(),
        categoryImages: (() => {
          const src =
            incoming.categoryImages && typeof incoming.categoryImages === 'object'
              ? incoming.categoryImages
              : store.settings.categoryImages || {};
          const out: Record<string, string> = {};
          for (const [k, v] of Object.entries(src)) {
            if (typeof v === 'string' && v.trim()) {
              const s = v.trim();
              if (/^https?:\/\//i.test(s) || s.startsWith('/uploads/') || /^data:image\//i.test(s)) {
                out[String(k).trim()] = s.slice(0, 400 * 1024);
              }
            }
          }
          return out;
        })(),
        affiliateEnabled:
          typeof incoming.affiliateEnabled === 'boolean'
            ? incoming.affiliateEnabled
            : store.settings.affiliateEnabled !== false,
        affiliateDefaultCommission: (() => {
          const raw =
            typeof incoming.affiliateDefaultCommission === 'number' &&
            Number.isFinite(incoming.affiliateDefaultCommission)
              ? incoming.affiliateDefaultCommission
              : typeof store.settings.affiliateDefaultCommission === 'number'
                ? store.settings.affiliateDefaultCommission
                : 10;
          return Math.max(0, Math.min(80, Math.round(raw * 100) / 100));
        })(),
        affiliateMinWithdraw: (() => {
          const raw =
            typeof incoming.affiliateMinWithdraw === 'number' &&
            Number.isFinite(incoming.affiliateMinWithdraw)
              ? incoming.affiliateMinWithdraw
              : typeof store.settings.affiliateMinWithdraw === 'number'
                ? store.settings.affiliateMinWithdraw
                : 200;
          return Math.max(50, Math.round(raw));
        })(),
        affiliateAutoApprove:
          typeof incoming.affiliateAutoApprove === 'boolean'
            ? incoming.affiliateAutoApprove
            : store.settings.affiliateAutoApprove !== false,
        chatSettings: (() => {
          const prev = store.settings.chatSettings || DEFAULT_SETTINGS.chatSettings!;
          const c =
            incoming.chatSettings && typeof incoming.chatSettings === 'object'
              ? incoming.chatSettings
              : prev;
          return {
            workTime: String(c.workTime || prev.workTime || '09:00 AM - 10:00 PM').slice(0, 80),
            agentOnline: typeof c.agentOnline === 'boolean' ? c.agentOnline : prev.agentOnline,
            quickReplies: Array.isArray(c.quickReplies)
              ? c.quickReplies.map((q) => String(q || '').trim().slice(0, 200)).filter(Boolean).slice(0, 20)
              : prev.quickReplies,
            autoReplyEnabled:
              typeof c.autoReplyEnabled === 'boolean' ? c.autoReplyEnabled : prev.autoReplyEnabled,
            autoReplyText: String(c.autoReplyText || prev.autoReplyText || '').slice(0, 400),
            floatingAlertEnabled:
              typeof c.floatingAlertEnabled === 'boolean'
                ? c.floatingAlertEnabled
                : prev.floatingAlertEnabled,
            pushReminderEnabled:
              typeof c.pushReminderEnabled === 'boolean'
                ? c.pushReminderEnabled
                : prev.pushReminderEnabled,
          };
        })(),
        updatedAt:
          typeof incoming.updatedAt === 'number' && Number.isFinite(incoming.updatedAt)
            ? incoming.updatedAt
            : Date.now(),
      };
    } else if (key === 'vouchers' && Array.isArray(value)) {
      store.vouchers = value as Voucher[];
    } else if (key === 'categories' && Array.isArray(value)) {
      store.categories = value.map((c) => String(c).trim()).filter(Boolean);
    } else if (key === 'subCategories' && value && typeof value === 'object') {
      store.subCategories = value as Record<string, string[]>;
    } else if (key === 'variantPresets' && Array.isArray(value)) {
      store.variantPresets = sanitizeVariantPresets(value);
    } else {
      res.status(400).json({ ok: false, error: 'INVALID_CONFIG' });
      return;
    }

    await persistStore();
    res.json({ ok: true });
  });

  // Category Rename (updates categories, subCategories, and products atomically)
  app.post('/api/categories/rename', requireAdmin, async (req: Request, res: Response) => {
    const oldName = String(req.body?.oldName || '').trim();
    const newName = String(req.body?.newName || '').trim();
    if (!oldName || !newName) {
      res.status(400).json({ ok: false, error: 'INVALID_CATEGORY_NAME' });
      return;
    }
    if (oldName !== newName && store.categories.includes(newName)) {
      res.status(409).json({ ok: false, error: 'CATEGORY_EXISTS' });
      return;
    }

    store.categories = store.categories.map((c) => (c === oldName ? newName : c));
    if (store.subCategories[oldName]) {
      store.subCategories[newName] = store.subCategories[oldName];
      delete store.subCategories[oldName];
    }
    store.products = store.products.map((p) =>
      p.category === oldName ? { ...p, category: newName } : p
    );

    await persistStore();
    res.json({
      ok: true,
      categories: store.categories,
      subCategories: store.subCategories,
      products: store.products,
    });
  });

  // Admin Gmail Notification Status, Config Save & Test
  app.get('/api/admin/email-status', requireAdmin, (_req: Request, res: Response) => {
    const cfg = resolveOrderNotifyConfig(store.settings, undefined, store.gmailConfig);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      configured: cfg.configured,
      gmailUser: cfg.gmailUser || '',
      gmailUserMasked: cfg.gmailUser ? maskEmailAddress(cfg.gmailUser) : '',
      hasGmailUser: Boolean(cfg.gmailUser),
      invalidGmailUser: Boolean(cfg.gmailUser && !isValidEmailAddress(cfg.gmailUser)),
      recipientEmail: cfg.recipientEmail,
      hasAppPassword: cfg.gmailAppPassword.length >= 8,
      source: cfg.source,
    });
  });

  app.put('/api/admin/email-config', requireAdmin, async (req: Request, res: Response) => {
    const rawUser =
      typeof req.body?.gmailUser === 'string' ? req.body.gmailUser.trim() : undefined;
    const rawPass =
      typeof req.body?.gmailAppPassword === 'string'
        ? req.body.gmailAppPassword.replace(/\s+/g, '')
        : undefined;
    const rawOrderEmail =
      typeof req.body?.orderEmail === 'string' ? req.body.orderEmail.trim() : undefined;

    if (rawUser && !isValidEmailAddress(rawUser)) {
      res.status(400).json({ ok: false, error: 'INVALID_GMAIL_USER' });
      return;
    }
    if (rawOrderEmail && !isValidEmailAddress(rawOrderEmail)) {
      res.status(400).json({ ok: false, error: 'INVALID_ORDER_EMAIL' });
      return;
    }
    if (rawPass !== undefined && rawPass.length > 0 && rawPass.length < 8) {
      res.status(400).json({ ok: false, error: 'INVALID_APP_PASSWORD' });
      return;
    }

    const existing = store.gmailConfig || { user: '', appPassword: '' };
    store.gmailConfig = {
      user: rawUser !== undefined ? rawUser : existing.user,
      appPassword: rawPass !== undefined && rawPass.length > 0 ? rawPass : existing.appPassword,
      updatedAt: Date.now(),
    };
    if (rawOrderEmail !== undefined && rawOrderEmail) {
      store.settings.orderEmail = rawOrderEmail;
    }

    await persistStore();
    const cfg = resolveOrderNotifyConfig(store.settings, undefined, store.gmailConfig);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      configured: cfg.configured,
      gmailUser: cfg.gmailUser || '',
      gmailUserMasked: cfg.gmailUser ? maskEmailAddress(cfg.gmailUser) : '',
      hasGmailUser: Boolean(cfg.gmailUser),
      invalidGmailUser: Boolean(cfg.gmailUser && !isValidEmailAddress(cfg.gmailUser)),
      recipientEmail: cfg.recipientEmail,
      hasAppPassword: cfg.gmailAppPassword.length >= 8,
      source: cfg.source,
    });
  });

  app.post('/api/admin/test-email', requireAdmin, async (req: Request, res: Response) => {
    const rawOverride = typeof req.body?.orderEmail === 'string' ? req.body.orderEmail.trim() : '';
    if (rawOverride && !isValidEmailAddress(rawOverride)) {
      res.status(400).json({ ok: false, error: 'INVALID_ORDER_EMAIL' });
      return;
    }
    const cfg = resolveOrderNotifyConfig(
      store.settings,
      rawOverride || undefined,
      store.gmailConfig
    );
    if (!cfg.configured) {
      res.status(400).json({
        ok: false,
        error: 'SMTP_NOT_CONFIGURED',
      });
      return;
    }

    const now = new Date();
    const sampleOrder: Order = {
      orderId: `TEST-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: now.getTime(),
      dateISO: now.toISOString().slice(0, 10),
      date: now.toLocaleString('bn-BD'),
      customerName: 'টেস্ট কাস্টমার',
      phone: '01700000000',
      address: 'টেস্ট ডেলিভারি ঠিকানা, Oxygen, Chattogram',
      items: [{ id: 101, title: 'টেস্ট প্রোডাক্ট', price: 500, qty: 1 }],
      paymentMethod: 'COD',
      senderNumber: '-',
      trxId: '-',
      deliveryMethod: 'inside',
      deliveryLabel: store.settings.insideLabel || 'ঢাকার ভেতরে',
      subtotal: 500,
      discount: 0,
      deliveryCharge: Number(store.settings.insideCharge) || 60,
      total: 500 + (Number(store.settings.insideCharge) || 60),
      voucherCode: '',
      status: 'নতুন',
    };

    const result = await sendOrderEmailNotification(
      sampleOrder,
      store.settings,
      rawOverride || undefined,
      store.gmailConfig
    );
    if (!result.sent) {
      res.status(502).json({
        ok: false,
        error: result.reason || 'SMTP_SEND_FAILED',
      });
      return;
    }
    res.json({ ok: true, sentTo: cfg.recipientEmail });
  });

  // Customer Fraud Blacklist & Courier Fraud Check API (Admin only)
  function normalizeBdPhone(rawPhone: unknown): string {
    let digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.startsWith('880') && digits.length >= 13) {
      digits = digits.slice(2);
    } else if (digits.startsWith('88') && digits.length === 13) {
      digits = digits.slice(2);
    } else if (digits.length === 10 && digits.startsWith('1')) {
      digits = `0${digits}`;
    }
    return digits;
  }

  function normalizeCustomerIdentifier(rawVal: string): string {
    const trimmed = String(rawVal || '').trim();
    if (!trimmed) return '';
    if (trimmed.includes('@')) return trimmed.toLowerCase();
    const bdPhone = normalizeBdPhone(trimmed);
    return /^01\d{9}$/.test(bdPhone) ? bdPhone : trimmed.toLowerCase();
  }

  app.get('/api/admin/fraud-blacklist', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, entries: store.fraudBlacklist });
  });

  app.post('/api/admin/fraud-blacklist', requireAdmin, async (req: Request, res: Response) => {
    const rawId = String(req.body?.identifier || '').trim();
    const identifier = normalizeCustomerIdentifier(rawId);
    if (!identifier || identifier.length < 4 || identifier.length > 160) {
      res.status(400).json({ ok: false, error: 'INVALID_IDENTIFIER' });
      return;
    }
    const note = String(req.body?.note || 'সন্দেহজনক / রিটার্ন ঝুঁকি')
      .trim()
      .slice(0, 300);
    const entry: FraudBlacklistEntry = {
      identifier,
      note: note || 'ব্ল্যাকলিস্টেড',
      markedAt: new Date().toLocaleString('bn-BD'),
    };
    const filtered = store.fraudBlacklist.filter(
      (e) => normalizeCustomerIdentifier(e.identifier) !== identifier
    );
    store.fraudBlacklist = [entry, ...filtered].slice(0, 500);
    await persistStore();
    res.json({ ok: true, entry, entries: store.fraudBlacklist });
  });

  app.delete(
    '/api/admin/fraud-blacklist/:identifier',
    requireAdmin,
    async (req: Request, res: Response) => {
      const target = normalizeCustomerIdentifier(
        decodeURIComponent(String(req.params.identifier || ''))
      );
      store.fraudBlacklist = store.fraudBlacklist.filter(
        (e) => normalizeCustomerIdentifier(e.identifier) !== target
      );
      await persistStore();
      res.json({ ok: true, entries: store.fraudBlacklist });
    }
  );

  // SSRF-safe external Fraud Checker API URL validator
  function validateExternalFraudApiUrl(rawUrl: string): { ok: boolean; url?: string; error?: string } {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return { ok: true, url: '' };
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return { ok: false, error: 'INVALID_URL' };
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'INVALID_PROTOCOL' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '::1' ||
      host === '[::1]' ||
      host === '0.0.0.0' ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^fe80:/i.test(host) ||
      /^fc00:/i.test(host) ||
      /^fd/i.test(host)
    ) {
      return { ok: false, error: 'BLOCKED_PRIVATE_HOST' };
    }
    return { ok: true, url: parsed.toString() };
  }

  async function computeCustomerRisk(
    rawPhone: string,
    includeExternal: boolean
  ): Promise<{
    phone: string;
    totalOrders: number;
    deliveredCount: number;
    cancelledCount: number;
    pendingCount: number;
    successRate: number;
    totalSpent: number;
    blacklisted: boolean;
    blacklistNote?: string;
    riskLevel: 'low' | 'medium' | 'high';
    riskLabel: string;
    riskScore: number;
    pathaoMatchedCount: number;
    externalChecked: boolean;
    externalSummary?: string;
    externalError?: string;
    source: 'local_and_pathao' | 'local_pathao_external';
  }> {
    const normPhone = normalizeBdPhone(rawPhone);
    const blMatch = normPhone
      ? store.fraudBlacklist.find(
          (b) => normalizeCustomerIdentifier(b.identifier) === normalizeCustomerIdentifier(normPhone)
        )
      : undefined;

    const matching = normPhone
      ? store.orders.filter((o) => normalizeBdPhone(o.phone) === normPhone)
      : [];

    let deliveredCount = 0;
    let cancelledCount = 0;
    let pendingCount = 0;
    let pathaoMatchedCount = 0;
    let totalSpent = 0;

    for (const o of matching) {
      totalSpent += Number(o.total) || 0;
      const st = `${o.status || ''} ${o.pathaoStatus || ''}`.toLowerCase();
      if (o.pathaoConsignmentId || o.pathaoStatus) pathaoMatchedCount += 1;
      if (/delivered|ডেলিভার্ড/.test(st)) deliveredCount += 1;
      else if (/cancel|return|failed|বাতিল|রিটার্ন/.test(st)) cancelledCount += 1;
      else pendingCount += 1;
    }

    let externalChecked = false;
    let externalSummary: string | undefined;
    let externalError: string | undefined;

    const cfg = store.fraudApiConfig;
    if (includeExternal && normPhone && cfg?.apiUrl) {
      const checkUrl = validateExternalFraudApiUrl(cfg.apiUrl);
      if (checkUrl.ok && checkUrl.url) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        try {
          const targetUrl = new URL(checkUrl.url);
          targetUrl.searchParams.set('phone', normPhone);
          const headers: Record<string, string> = { Accept: 'application/json' };
          if (cfg.apiKey) {
            headers['Authorization'] = `Bearer ${cfg.apiKey}`;
            headers['x-api-key'] = cfg.apiKey;
          }
          const extRes = await fetch(targetUrl.toString(), {
            method: 'GET',
            headers,
            signal: controller.signal,
          });
          if (extRes.ok) {
            externalChecked = true;
            const json = (await extRes.json().catch(() => null)) as Record<string, unknown> | null;
            if (json && typeof json === 'object') {
              const extDel = Number(
                json.delivered ?? json.total_delivered ?? json.success_parcel ?? (json.data as Record<string, unknown> | undefined)?.delivered ?? 0
              );
              const extCan = Number(
                json.cancelled ?? json.canceled ?? json.total_cancel ?? json.cancel_parcel ?? (json.data as Record<string, unknown> | undefined)?.cancelled ?? 0
              );
              if (Number.isFinite(extDel) && extDel > 0) deliveredCount += Math.round(extDel);
              if (Number.isFinite(extCan) && extCan > 0) cancelledCount += Math.round(extCan);
              externalSummary = `External API synced (${Number.isFinite(extDel) ? Math.round(extDel) : 0} delivered, ${Number.isFinite(extCan) ? Math.round(extCan) : 0} cancelled)`;
            } else {
              externalSummary = 'External API responded';
            }
          } else {
            externalError = `External API HTTP ${extRes.status}`;
          }
        } catch {
          externalError = 'External API timeout or unreachable';
        } finally {
          clearTimeout(timer);
        }
      } else {
        externalError = 'Invalid external API URL';
      }
    }

    const totalOrders = Math.max(matching.length, deliveredCount + cancelledCount + pendingCount);
    const resolved = deliveredCount + cancelledCount;
    const successRate = resolved > 0 ? Math.round((deliveredCount / resolved) * 100) : totalOrders > 0 ? 100 : 100;

    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    let riskLabel = 'Low Risk';
    if (blMatch) {
      riskLevel = 'high';
      riskLabel = 'High Risk – Blacklisted';
    } else if (cancelledCount >= 2 || (resolved >= 2 && successRate < 50)) {
      riskLevel = 'high';
      riskLabel = 'High Risk / Frequent Canceller';
    } else if (cancelledCount === 1 || (resolved >= 2 && successRate < 85)) {
      riskLevel = 'medium';
      riskLabel = 'Medium Risk';
    } else if (deliveredCount >= 1 && successRate >= 90) {
      riskLevel = 'low';
      riskLabel = 'Low Risk / 90%+ Delivered';
    } else {
      riskLevel = 'low';
      riskLabel = totalOrders === 0 ? 'Low Risk / New Customer' : 'Low Risk';
    }

    return {
      phone: normPhone,
      totalOrders,
      deliveredCount,
      cancelledCount,
      pendingCount,
      successRate,
      totalSpent,
      blacklisted: Boolean(blMatch),
      blacklistNote: blMatch?.note,
      riskLevel,
      riskLabel,
      riskScore: successRate,
      pathaoMatchedCount,
      externalChecked,
      externalSummary,
      externalError,
      source: externalChecked ? 'local_pathao_external' : 'local_and_pathao',
    };
  }

  app.get('/api/admin/fraud/settings', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = store.fraudApiConfig;
    res.json({
      ok: true,
      apiUrl: cfg?.apiUrl || '',
      hasApiKey: Boolean(cfg?.apiKey),
      updatedAt: cfg?.updatedAt,
    });
  });

  app.put('/api/admin/fraud/settings', requireAdmin, async (req: Request, res: Response) => {
    const rawUrl = String(req.body?.apiUrl || '').trim();
    const rawKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
    const clearApiKey = Boolean(req.body?.clearApiKey);
    const check = validateExternalFraudApiUrl(rawUrl);
    if (!check.ok) {
      res.status(400).json({ ok: false, error: check.error || 'INVALID_URL' });
      return;
    }
    const prevKey = store.fraudApiConfig?.apiKey || '';
    store.fraudApiConfig = {
      apiUrl: check.url || '',
      apiKey: clearApiKey ? '' : rawKey || prevKey,
      updatedAt: Date.now(),
    };
    await persistStore();
    res.json({
      ok: true,
      apiUrl: store.fraudApiConfig.apiUrl,
      hasApiKey: Boolean(store.fraudApiConfig.apiKey),
      updatedAt: store.fraudApiConfig.updatedAt,
    });
  });

  app.post('/api/admin/fraud/lookup', requireAdmin, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const phone = normalizeBdPhone(req.body?.phone);
    if (!/^01\d{9}$/.test(phone)) {
      res.status(400).json({ ok: false, error: 'INVALID_PHONE' });
      return;
    }
    const result = await computeCustomerRisk(phone, true);
    res.json({ ok: true, result });
  });

  // Pathao Courier Merchant API Integration (Admin only)
  const ALLOWED_PATHAO_HOSTS = new Set([
    'api-hermes.pathao.com',
    'courier-api-sandbox.pathao.com',
    'pathao.com',
    'www.pathao.com',
  ]);

  function resolvePathaoConfig() {
    const dbCfg = store.pathaoConfig || buildDefaultPathaoConfig();
    const hasDbAny = Boolean(
      dbCfg.clientId || dbCfg.clientSecret || dbCfg.username || dbCfg.password || dbCfg.storeId
    );
    const environment: 'production' | 'sandbox' =
      dbCfg.environment === 'sandbox' ? 'sandbox' : 'production';
    const rawEnvBase = cleanEnvValue(process.env.PATHAO_BASE_URL).replace(/\/+$/, '');
    const baseUrlRaw = hasDbAny
      ? environment === 'sandbox'
        ? 'https://courier-api-sandbox.pathao.com'
        : 'https://api-hermes.pathao.com'
      : rawEnvBase || 'https://api-hermes.pathao.com';

    const clientId = (dbCfg.clientId || cleanEnvValue(process.env.PATHAO_CLIENT_ID)).trim();
    const clientSecret = (
      dbCfg.clientSecret || cleanEnvValue(process.env.PATHAO_CLIENT_SECRET)
    ).trim();
    const username = (dbCfg.username || cleanEnvValue(process.env.PATHAO_USERNAME)).trim();
    const password = (dbCfg.password || cleanEnvValue(process.env.PATHAO_PASSWORD)).trim();
    const storeIdStr = (dbCfg.storeId || cleanEnvValue(process.env.PATHAO_STORE_ID)).trim();
    const storeIdNum = Number(storeIdStr);

    const missingVars: string[] = [];
    if (!clientId) missingVars.push('CLIENT_ID');
    if (!clientSecret) missingVars.push('CLIENT_SECRET');
    if (!username) missingVars.push('USERNAME');
    if (!password) missingVars.push('PASSWORD');
    if (!Number.isFinite(storeIdNum) || storeIdNum <= 0) missingVars.push('STORE_ID');

    const source: 'database' | 'env' | 'none' = hasDbAny
      ? 'database'
      : missingVars.length < 5
        ? 'env'
        : 'none';

    return {
      environment,
      baseUrlRaw,
      clientId,
      clientSecret,
      username,
      password,
      storeIdStr,
      storeIdNum,
      missingVars,
      source,
    };
  }

  app.get('/api/admin/pathao-config', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = resolvePathaoConfig();
    res.json({
      ok: true,
      environment: cfg.environment,
      clientId: cfg.clientId,
      hasClientSecret: Boolean(cfg.clientSecret),
      username: cfg.username,
      hasPassword: Boolean(cfg.password),
      storeId: cfg.storeIdStr,
      configured: cfg.missingVars.length === 0,
      source: cfg.source,
      updatedAt: store.pathaoConfig?.updatedAt,
    });
  });

  app.put('/api/admin/pathao-config', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Partial<PathaoConfig> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false, error: 'INVALID_PAYLOAD' });
      return;
    }

    const current = store.pathaoConfig || buildDefaultPathaoConfig();
    const nextEnvironment: 'production' | 'sandbox' =
      body.environment === 'sandbox' ? 'sandbox' : 'production';
    const nextClientId =
      typeof body.clientId === 'string' ? body.clientId.trim().slice(0, 200) : current.clientId;
    const nextClientSecret =
      typeof body.clientSecret === 'string' && body.clientSecret.trim()
        ? body.clientSecret.trim().slice(0, 300)
        : current.clientSecret;
    const nextUsername =
      typeof body.username === 'string' ? body.username.trim().slice(0, 200) : current.username;
    const nextPassword =
      typeof body.password === 'string' && body.password.trim()
        ? body.password.trim().slice(0, 200)
        : current.password;
    const nextStoreId =
      typeof body.storeId === 'string' || typeof body.storeId === 'number'
        ? String(body.storeId).trim().slice(0, 40)
        : current.storeId;

    if (nextStoreId && (!/^\d+$/.test(nextStoreId) || Number(nextStoreId) <= 0)) {
      res.status(400).json({ ok: false, error: 'Store ID অবশ্যই একটি সঠিক সংখ্যা হতে হবে।' });
      return;
    }

    store.pathaoConfig = {
      environment: nextEnvironment,
      clientId: nextClientId,
      clientSecret: nextClientSecret,
      username: nextUsername,
      password: nextPassword,
      storeId: nextStoreId,
      updatedAt: Date.now(),
    };
    await persistStore();

    const cfg = resolvePathaoConfig();
    res.json({
      ok: true,
      environment: cfg.environment,
      clientId: cfg.clientId,
      hasClientSecret: Boolean(cfg.clientSecret),
      username: cfg.username,
      hasPassword: Boolean(cfg.password),
      storeId: cfg.storeIdStr,
      configured: cfg.missingVars.length === 0,
      source: cfg.source,
      updatedAt: store.pathaoConfig.updatedAt,
    });
  });

  app.get('/api/pathao/status', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = resolvePathaoConfig();
    res.json({
      ok: true,
      configured: cfg.missingVars.length === 0,
      missingVars: cfg.missingVars,
      baseUrl: cfg.baseUrlRaw,
      storeId: Number.isFinite(cfg.storeIdNum) && cfg.storeIdNum > 0 ? cfg.storeIdNum : null,
      hasClientId: Boolean(cfg.clientId),
      hasClientSecret: Boolean(cfg.clientSecret),
      hasUsername: Boolean(cfg.username),
      hasPassword: Boolean(cfg.password),
      source: cfg.source,
      environment: cfg.environment,
    });
  });

  // In-memory Pathao OAuth token cache & resilient fetch helper (30s timeout + 1 automatic retry)
  let pathaoTokenCache: {
    key: string;
    token: string;
    baseOrigin: string;
    expiresAt: number;
  } | null = null;

  async function fetchPathaoWithRetry(
    url: string,
    init: RequestInit,
    timeoutMs = 30000
  ): Promise<globalThis.Response> {
    const maxAttempts = 2;
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('PATHAO_TIMEOUT')), timeoutMs);
      try {
        const response = await fetch(url, { ...init, signal: controller.signal });
        clearTimeout(timer);
        return response;
      } catch (err) {
        clearTimeout(timer);
        lastError = err;
        const isAbortOrNetwork =
          err instanceof Error &&
          (err.name === 'AbortError' ||
            err.name === 'TimeoutError' ||
            /abort|timeout|fetch failed|econnreset|etimedout/i.test(err.message));
        if (attempt < maxAttempts && isAbortOrNetwork) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  }

  async function getPathaoAccessToken(
    baseOrigin: string,
    clientId: string,
    clientSecret: string,
    username: string,
    password: string,
    forceRefresh = false
  ): Promise<
    | { ok: true; token: string; baseOrigin: string }
    | { ok: false; status: number; error: string }
  > {
    const cacheKey = `${baseOrigin}|${clientId}|${username}|${sha256(`${clientSecret}:${password}`)}`;
    if (
      !forceRefresh &&
      pathaoTokenCache &&
      pathaoTokenCache.key === cacheKey &&
      pathaoTokenCache.expiresAt > Date.now() + 60_000
    ) {
      return { ok: true, token: pathaoTokenCache.token, baseOrigin: pathaoTokenCache.baseOrigin };
    }

    const issueTokenPayload = JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'password',
      username,
      password,
    });

    let activeOrigin = baseOrigin;
    let tokenRes = await fetchPathaoWithRetry(`${activeOrigin}/aladdin/api/v1/issue-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: issueTokenPayload,
    });

    let tokenText = await tokenRes.text();
    let tokenJson: Record<string, unknown> = {};
    try {
      tokenJson = JSON.parse(tokenText) as Record<string, unknown>;
    } catch {
      if (activeOrigin !== 'https://api-hermes.pathao.com') {
        activeOrigin = 'https://api-hermes.pathao.com';
        tokenRes = await fetchPathaoWithRetry(`${activeOrigin}/aladdin/api/v1/issue-token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: issueTokenPayload,
        });
        tokenText = await tokenRes.text();
        try {
          tokenJson = JSON.parse(tokenText) as Record<string, unknown>;
        } catch {
          return {
            ok: false,
            status: 502,
            error: `Pathao issue-token API JSON রিটার্ন করেনি (HTTP ${tokenRes.status})। PATHAO_BASE_URL হিসেবে https://api-hermes.pathao.com ব্যবহার করুন।`,
          };
        }
      } else {
        return {
          ok: false,
          status: 502,
          error: `Pathao issue-token API JSON রিটার্ন করেনি (HTTP ${tokenRes.status})। PATHAO_BASE_URL হিসেবে https://api-hermes.pathao.com ব্যবহার করুন।`,
        };
      }
    }

    const accessToken = String(tokenJson.access_token || '').trim();
    if (!tokenRes.ok || !accessToken) {
      const msg =
        String(tokenJson.message || tokenJson.error_description || tokenJson.error || '') ||
        `Pathao authentication failed (HTTP ${tokenRes.status})`;
      return {
        ok: false,
        status: tokenRes.status >= 400 && tokenRes.status < 500 ? tokenRes.status : 502,
        error: `Pathao অথেনটিকেশন ব্যর্থ (HTTP ${tokenRes.status}): ${msg}`,
      };
    }

    const expiresInSec = Number(tokenJson.expires_in);
    const ttlMs =
      Number.isFinite(expiresInSec) && expiresInSec > 120
        ? expiresInSec * 1000
        : 3600 * 1000 * 12;
    pathaoTokenCache = {
      key: cacheKey,
      token: accessToken,
      baseOrigin: activeOrigin,
      expiresAt: Date.now() + ttlMs,
    };

    return { ok: true, token: accessToken, baseOrigin: activeOrigin };
  }

  app.post('/api/pathao/create-order', requireAdmin, async (req: Request, res: Response) => {
    const cfg = resolvePathaoConfig();
    const { baseUrlRaw, clientId, clientSecret, username, password, storeIdNum, missingVars } = cfg;

    if (missingVars.length > 0) {
      res.status(400).json({
        ok: false,
        error: `Pathao সেটিংস অসম্পূর্ণ (${missingVars.join(', ')})। Admin Panel → Pathao & Integrations থেকে সংরক্ষণ করুন।`,
      });
      return;
    }

    let parsedBaseUrl: URL;
    try {
      parsedBaseUrl = new URL(baseUrlRaw);
      if (parsedBaseUrl.protocol !== 'https:' && parsedBaseUrl.protocol !== 'http:') {
        throw new Error('INVALID_PROTOCOL');
      }
      if (!ALLOWED_PATHAO_HOSTS.has(parsedBaseUrl.hostname.toLowerCase())) {
        throw new Error('DISALLOWED_HOST');
      }
    } catch {
      res.status(400).json({
        ok: false,
        error: 'PATHAO_BASE_URL সঠিক Pathao URL নয় (যেমন: https://api-hermes.pathao.com)।',
      });
      return;
    }

    const inputOrder = (req.body?.order || req.body) as Partial<Order> | undefined;
    const orderId = String(inputOrder?.orderId || '').trim();
    if (!orderId) {
      res.status(400).json({ ok: false, error: 'অর্ডার আইডি (orderId) পাওয়া যায়নি।' });
      return;
    }

    const existingOrder = store.orders.find((o) => o.orderId === orderId);
    if (existingOrder?.pathaoConsignmentId) {
      res.status(409).json({
        ok: false,
        error: `অর্ডার ${orderId} ইতিমধ্যেই Pathao-তে পাঠানো হয়েছে (Consignment ID: ${existingOrder.pathaoConsignmentId})।`,
        consignmentId: existingOrder.pathaoConsignmentId,
      });
      return;
    }

    const sourceOrder = existingOrder || inputOrder;
    const recipientName = String(sourceOrder?.customerName || '').trim();
    const recipientPhone = normalizeBdPhone(sourceOrder?.phone);
    let recipientAddress = String(sourceOrder?.address || '').trim();

    if (!recipientName) {
      res.status(400).json({ ok: false, error: 'ক্রেতার নাম খালি রাখা যাবে না।' });
      return;
    }
    if (!/^01\d{9}$/.test(recipientPhone)) {
      res.status(400).json({
        ok: false,
        error: `ক্রেতার মোবাইল নম্বরটি সঠিক ১১-ডিজিটের BD নম্বর নয় (${String(sourceOrder?.phone || '')})।`,
      });
      return;
    }
    if (recipientAddress.length < 10) {
      recipientAddress = `${recipientAddress}${recipientAddress ? ', ' : ''}Bangladesh`.padEnd(
        10,
        ' '
      );
    }

    const amountToCollect = Math.max(0, Math.round(Number(sourceOrder?.total) || 0));
    let baseOrigin =
      parsedBaseUrl.hostname.toLowerCase() === 'pathao.com' ||
      parsedBaseUrl.hostname.toLowerCase() === 'www.pathao.com'
        ? 'https://api-hermes.pathao.com'
        : parsedBaseUrl.origin;

    try {
      // Step 1: Get cached or fresh OAuth access token from Pathao
      const tokenAttempt = await getPathaoAccessToken(
        baseOrigin,
        clientId,
        clientSecret,
        username,
        password,
        false
      );
      if (!tokenAttempt.ok) {
        res.status(tokenAttempt.status).json({
          ok: false,
          error: tokenAttempt.error,
        });
        return;
      }
      let accessToken = tokenAttempt.token;
      baseOrigin = tokenAttempt.baseOrigin;

      // Step 2: Create parcel order in Pathao (with 1-time token refresh on 401)
      const cityPart = String(sourceOrder?.city || '').trim();
      const zonePart = String(sourceOrder?.zone || '').trim();
      const areaPart = String(sourceOrder?.area || '').trim();
      const locationPrefix = [areaPart, zonePart, cityPart].filter(Boolean).join(', ');
      const fullAddress =
        locationPrefix && !recipientAddress.toLowerCase().includes(cityPart.toLowerCase())
          ? `${recipientAddress}, ${locationPrefix}`
          : recipientAddress;
      const itemsDesc = Array.isArray(sourceOrder?.items)
        ? sourceOrder.items
            .map((i) => `${i.title}${i.variantSummary ? ` (${i.variantSummary})` : ''} x${i.qty}`)
            .join(', ')
            .slice(0, 250)
        : `Order #${orderId}`;
      const totalQty = Array.isArray(sourceOrder?.items)
        ? Math.max(
            1,
            sourceOrder.items.reduce((s, i) => s + Math.max(1, Number(i.qty) || 1), 0)
          )
        : 1;
      const itemWeight =
        typeof sourceOrder?.weightKg === 'number' && sourceOrder.weightKg > 0
          ? Math.max(0.1, Math.min(20, Number(sourceOrder.weightKg.toFixed(2))))
          : 0.5;

      const parcelPayload = {
        store_id: storeIdNum,
        merchant_order_id: orderId,
        recipient_name: recipientName,
        recipient_phone: recipientPhone,
        recipient_address: fullAddress.slice(0, 250),
        delivery_type: 48,
        item_type: 2,
        item_quantity: totalQty,
        item_weight: itemWeight,
        amount_to_collect: amountToCollect,
        item_description: itemsDesc,
      };

      const sendOrderReq = (token: string) =>
        fetchPathaoWithRetry(`${baseOrigin}/aladdin/api/v1/orders`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(parcelPayload),
        });

      let orderRes = await sendOrderReq(accessToken);
      if (orderRes.status === 401) {
        pathaoTokenCache = null;
        const refreshed = await getPathaoAccessToken(
          baseOrigin,
          clientId,
          clientSecret,
          username,
          password,
          true
        );
        if (!refreshed.ok) {
          res.status(refreshed.status).json({
            ok: false,
            error: refreshed.error,
          });
          return;
        }
        accessToken = refreshed.token;
        baseOrigin = refreshed.baseOrigin;
        orderRes = await sendOrderReq(accessToken);
      }

      const orderText = await orderRes.text();
      let orderJson: Record<string, unknown> = {};
      try {
        orderJson = JSON.parse(orderText) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          ok: false,
          error: `Pathao create-order API থেকে অপ্রত্যাশিত উত্তর পাওয়া গেছে (HTTP ${orderRes.status})।`,
        });
        return;
      }

      if (!orderRes.ok) {
        const errorsMap =
          orderJson.errors && typeof orderJson.errors === 'object'
            ? Object.values(orderJson.errors as Record<string, unknown>)
                .flat()
                .map((v) => String(v))
                .join(' | ')
            : '';
        const msg =
          errorsMap ||
          String(orderJson.message || orderJson.error || '') ||
          `Pathao parcel creation failed (HTTP ${orderRes.status})`;
        res.status(orderRes.status >= 400 && orderRes.status < 500 ? orderRes.status : 502).json({
          ok: false,
          error: msg,
        });
        return;
      }

      const dataObj =
        orderJson.data && typeof orderJson.data === 'object'
          ? (orderJson.data as Record<string, unknown>)
          : orderJson;
      const consignmentId = String(
        dataObj.consignment_id || orderJson.consignment_id || ''
      ).trim();
      const orderStatus = String(dataObj.order_status || 'Pending').trim();
      const sentAt = Date.now();

      if (!consignmentId) {
        res.status(502).json({
          ok: false,
          error: 'Pathao অর্ডার তৈরি হয়েছে কিন্তু Consignment ID পাওয়া যায়নি।',
        });
        return;
      }

      if (existingOrder) {
        store.orders = store.orders.map((o) =>
          o.orderId === orderId
            ? {
                ...o,
                pathaoConsignmentId: consignmentId,
                pathaoStatus: orderStatus,
                pathaoSentAt: sentAt,
                status: 'Sent to Pathao',
              }
            : o
        );
        await persistStore();
      }

      res.json({
        ok: true,
        consignmentId,
        orderStatus,
        sentAt,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PATHAO_REQUEST_FAILED';
      res.status(502).json({
        ok: false,
        error: `Pathao সার্ভারে সংযোগ করা যায়নি: ${msg}`,
      });
    }
  });

  // Backend proxy for Google Apps Script Web App (avoids browser CORS issues)
  const ALLOWED_GAS_HOSTS = new Set(['script.google.com', 'script.googleusercontent.com']);

  app.post('/api/google-script/proxy', async (req: Request, res: Response) => {
    const orderPayload = req.body?.order as Record<string, unknown> | undefined;
    if (
      !orderPayload ||
      typeof orderPayload !== 'object' ||
      !orderPayload.orderId ||
      !orderPayload.customerName
    ) {
      res.status(400).json({ ok: false, error: 'INVALID_ORDER_PAYLOAD' });
      return;
    }

    const candidateRaw =
      typeof req.body?.scriptUrl === 'string' && req.body.scriptUrl.trim()
        ? req.body.scriptUrl.trim()
        : (store.settings.googleScriptUrl || DEFAULT_SETTINGS.googleScriptUrl || '').trim();

    if (!candidateRaw) {
      res.status(400).json({ ok: false, error: 'SCRIPT_URL_NOT_CONFIGURED' });
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(candidateRaw);
      if (
        parsedUrl.protocol !== 'https:' ||
        !ALLOWED_GAS_HOSTS.has(parsedUrl.hostname.toLowerCase())
      ) {
        res.status(400).json({ ok: false, error: 'INVALID_GOOGLE_SCRIPT_URL' });
        return;
      }
    } catch {
      res.status(400).json({ ok: false, error: 'INVALID_GOOGLE_SCRIPT_URL' });
      return;
    }

    try {
      const upstream = await fetch(parsedUrl.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/plain, */*',
        },
        body: JSON.stringify(orderPayload),
        redirect: 'follow',
        signal: AbortSignal.timeout(15000),
      });

      const responseText = await upstream.text();
      res.status(upstream.ok ? 200 : 502).json({
        ok: upstream.ok,
        status: upstream.status,
        response: responseText.slice(0, 500),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GOOGLE_SCRIPT_PROXY_FAILED';
      res.status(502).json({ ok: false, error: msg });
    }
  });

  // Public Order Tracking ("Verify Yourself" — strict 11-digit BD phone lookup, sanitized fields)
  app.post('/api/orders/track', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const normalizedPhone = normalizeBdPhone(req.body?.phone);
    if (!/^01\d{9}$/.test(normalizedPhone)) {
      res.status(400).json({
        ok: false,
        error: 'অনুগ্রহ করে সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।',
      });
      return;
    }

    const matched = store.orders
      .filter((o) => normalizeBdPhone(o.phone) === normalizedPhone)
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .slice(0, 20)
      .map((o) => ({
        orderId: o.orderId,
        date: o.date,
        dateISO: o.dateISO,
        timestamp: o.timestamp,
        status: o.status,
        cancelReason: o.cancelReason,
        cancelledBy: o.cancelledBy,
        items: (o.items || []).map((item) => ({
          id: Number(item.id),
          title: String(item.title || ''),
          variantSummary: item.variantSummary ? String(item.variantSummary) : undefined,
          price: Number(item.price) || 0,
          qty: Number(item.qty) || 1,
        })),
        paymentMethod: o.paymentMethod,
        deliveryLabel: o.deliveryLabel,
        city: o.city,
        zone: o.zone,
        area: o.area,
        subtotal: o.subtotal,
        discount: o.discount,
        deliveryCharge: o.deliveryCharge,
        total: o.total,
        pathaoConsignmentId: o.pathaoConsignmentId,
        pathaoStatus: o.pathaoStatus,
      }));

    res.json({ ok: true, phone: normalizedPhone, orders: matched });
  });

  // Real-Time Visitor, Product View & Lead Analytics
  function getTodayKey(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function ensureAnalytics(): AnalyticsStore {
    if (!store.analytics || typeof store.analytics !== 'object') {
      store.analytics = buildEmptyAnalytics();
    }
    return store.analytics;
  }

  app.post('/api/analytics/visit', async (req: Request, res: Response) => {
    const rawVisitorId = String(req.body?.visitorId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 80);
    if (!rawVisitorId || rawVisitorId.length < 6) {
      res.status(400).json({ ok: false });
      return;
    }
    const countPageView = req.body?.pageView !== false;
    const today = getTodayKey();
    const a = ensureAnalytics();

    if (countPageView) {
      a.dailyPageViews[today] = (Number(a.dailyPageViews[today]) || 0) + 1;
      if (!a.hourlyVisitors) a.hourlyVisitors = {};
      if (!Array.isArray(a.hourlyVisitors[today]) || a.hourlyVisitors[today].length !== 24) {
        a.hourlyVisitors[today] = Array(24).fill(0);
      }
      const hour = new Date().getHours();
      a.hourlyVisitors[today][hour] = (Number(a.hourlyVisitors[today][hour]) || 0) + 1;
    }

    const todayList = Array.isArray(a.visitorIdsByDate[today]) ? a.visitorIdsByDate[today] : [];
    let changed = countPageView;
    if (!todayList.includes(rawVisitorId) && todayList.length < 50000) {
      todayList.push(rawVisitorId);
      a.visitorIdsByDate[today] = todayList;
      changed = true;
    }
    if (!a.allTimeVisitorIds.includes(rawVisitorId) && a.allTimeVisitorIds.length < 100000) {
      a.allTimeVisitorIds.push(rawVisitorId);
      changed = true;
    }

    // Keep only last 30 days of per-date visitor arrays to keep store.json compact
    const dateKeys = Object.keys(a.visitorIdsByDate).sort();
    while (dateKeys.length > 30) {
      const oldest = dateKeys.shift();
      if (oldest) {
        delete a.visitorIdsByDate[oldest];
        delete a.dailyPageViews[oldest];
        if (a.hourlyVisitors) delete a.hourlyVisitors[oldest];
      }
    }

    if (changed) {
      await persistStore();
    }
    res.json({ ok: true });
  });

  app.post('/api/analytics/product-view', async (req: Request, res: Response) => {
    const productId = Math.trunc(Number(req.body?.productId));
    if (!Number.isFinite(productId) || productId <= 0) {
      res.status(400).json({ ok: false });
      return;
    }
    const exists = store.products.some((p) => p.id === productId);
    if (!exists) {
      res.json({ ok: false });
      return;
    }
    const key = String(productId);
    const today = getTodayKey();
    const a = ensureAnalytics();
    a.productViewsTotal[key] = (Number(a.productViewsTotal[key]) || 0) + 1;
    if (!a.productViewsDaily[today]) {
      a.productViewsDaily[today] = {};
    }
    a.productViewsDaily[today][key] = (Number(a.productViewsDaily[today][key]) || 0) + 1;

    const pDateKeys = Object.keys(a.productViewsDaily).sort();
    while (pDateKeys.length > 30) {
      const oldest = pDateKeys.shift();
      if (oldest) delete a.productViewsDaily[oldest];
    }

    await persistStore();
    res.json({ ok: true });
  });

  app.post('/api/analytics/lead', async (req: Request, res: Response) => {
    const rawId = String(req.body?.sessionId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 80);
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const phone = String(req.body?.phone || '').trim().slice(0, 30);
    const email = String(req.body?.email || '').trim().slice(0, 140);
    const interestedProduct = String(req.body?.interestedProduct || '').trim().slice(0, 200);
    const requestedStatus: 'Did Not Complete Order' | 'Ordered' =
      req.body?.status === 'Ordered' ? 'Ordered' : 'Did Not Complete Order';

    if (!name && !phone && !email) {
      res.status(400).json({ ok: false });
      return;
    }

    const normPhone = normalizeBdPhone(phone);
    const leadId =
      rawId ||
      (normPhone ? `p_${normPhone}` : email ? `e_${sha256(email.toLowerCase()).slice(0, 16)}` : `l_${Date.now()}`);
    const today = getTodayKey();
    const now = Date.now();
    const a = ensureAnalytics();

    const idx = a.leads.findIndex(
      (l) =>
        l.id === leadId ||
        (normPhone && /^01\d{9}$/.test(normPhone) && normalizeBdPhone(l.phone) === normPhone && l.dateISO === today)
    );

    if (idx >= 0) {
      const prev = a.leads[idx];
      a.leads[idx] = {
        ...prev,
        name: name || prev.name,
        phone: phone || prev.phone,
        email: email || prev.email,
        interestedProduct: interestedProduct || prev.interestedProduct,
        updatedAt: now,
        status: prev.status === 'Ordered' ? 'Ordered' : requestedStatus,
      };
    } else {
      a.leads.unshift({
        id: leadId,
        name: name || 'Unknown Visitor',
        phone,
        ...(email ? { email } : {}),
        interestedProduct: interestedProduct || 'Store Checkout',
        dateISO: today,
        createdAt: now,
        updatedAt: now,
        status: requestedStatus,
      });
      if (a.leads.length > 500) {
        a.leads = a.leads.slice(0, 500);
      }
    }

    await persistStore();
    res.json({ ok: true });
  });

  app.get('/api/analytics/summary', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const today = getTodayKey();
    const a = ensureAnalytics();
    const todayUniqueVisitors = Array.isArray(a.visitorIdsByDate[today])
      ? a.visitorIdsByDate[today].length
      : 0;
    const todayPageViews = Number(a.dailyPageViews[today]) || 0;
    const allTimeVisitors = Array.isArray(a.allTimeVisitorIds) ? a.allTimeVisitorIds.length : 0;
    const todayLeadsCount = a.leads.filter((l) => l.dateISO === today).length;

    const todayProdMap = a.productViewsDaily[today] || {};
    const productViews = store.products
      .map((p) => {
        const key = String(p.id);
        return {
          productId: p.id,
          title: p.title,
          image: Array.isArray(p.images) && p.images[0] ? p.images[0] : '',
          todayViews: Number(todayProdMap[key]) || 0,
          totalViews: Number(a.productViewsTotal[key]) || 0,
        };
      })
      .sort((x, y) => y.todayViews - x.todayViews || y.totalViews - x.totalViews);

    const leads = [...a.leads].sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0)).slice(0, 200);

    res.json({
      ok: true,
      todayDate: today,
      todayUniqueVisitors,
      todayPageViews,
      allTimeVisitors,
      todayLeadsCount,
      productViews,
      leads,
    });
  });

  // Orders: Admin read, status update & delete, Public customer create
  app.get('/api/orders', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, orders: store.orders });
  });

  app.patch('/api/orders/:orderId', requireAdmin, async (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '').trim();
    const status = typeof req.body?.status === 'string' ? req.body.status.trim().slice(0, 40) : '';
    const cancelReason =
      typeof req.body?.cancelReason === 'string'
        ? req.body.cancelReason.trim().slice(0, 300)
        : undefined;
    const cancelledBy =
      typeof req.body?.cancelledBy === 'string'
        ? req.body.cancelledBy.trim().slice(0, 40)
        : undefined;
    const subStatusRaw = String(req.body?.subStatus || '').trim();
    const subStatus: Order['subStatus'] | undefined =
      subStatusRaw === 'to_pack' ||
      subStatusRaw === 'to_arrange_shipment' ||
      subStatusRaw === 'to_handover'
        ? subStatusRaw
        : undefined;
    const pathaoConsignmentId =
      typeof req.body?.pathaoConsignmentId === 'string'
        ? req.body.pathaoConsignmentId.trim().slice(0, 80)
        : undefined;
    const pathaoStatus =
      typeof req.body?.pathaoStatus === 'string'
        ? req.body.pathaoStatus.trim().slice(0, 64)
        : undefined;
    const pathaoSentAt =
      typeof req.body?.pathaoSentAt === 'number' && Number.isFinite(req.body.pathaoSentAt)
        ? req.body.pathaoSentAt
        : undefined;

    if (!orderId || (!status && !subStatus && !pathaoConsignmentId && cancelReason === undefined)) {
      res.status(400).json({ ok: false, error: 'INVALID_UPDATE' });
      return;
    }

    const idx = store.orders.findIndex((o) => o.orderId === orderId);
    if (idx >= 0) {
      const prevOrder = store.orders[idx];
      const nextOrder: Order = {
        ...prevOrder,
        ...(status ? { status } : {}),
        ...(cancelReason !== undefined ? { cancelReason } : {}),
        ...(cancelledBy !== undefined ? { cancelledBy } : {}),
        ...(subStatus ? { subStatus } : {}),
        ...(pathaoConsignmentId ? { pathaoConsignmentId } : {}),
        ...(pathaoStatus ? { pathaoStatus } : {}),
        ...(pathaoSentAt !== undefined ? { pathaoSentAt } : {}),
      };

      // Affiliate commission auto-credit on Delivered / reversal on Returned or Cancellation
      if (nextOrder.affiliateRefCode && (nextOrder.affiliateCommissionAmount || 0) > 0) {
        if (!Array.isArray(store.affiliates)) store.affiliates = [];
        const affIdx = store.affiliates.findIndex(
          (a) => a.memberId.toUpperCase() === String(nextOrder.affiliateRefCode).toUpperCase()
        );
        if (affIdx >= 0) {
          const aff = store.affiliates[affIdx];
          const amt = Number(nextOrder.affiliateCommissionAmount) || 0;
          const sLow = (status || nextOrder.status || '').toLowerCase();
          const isDelivered = sLow.includes('delivered') || sLow.includes('ডেলিভারড');
          const isReturnedOrCancel =
            sLow.includes('return') ||
            sLow.includes('cancel') ||
            sLow.includes('failed') ||
            sLow.includes('বাতিল') ||
            sLow.includes('রিটার্ন');

          if (isDelivered && prevOrder.affiliateCommissionStatus !== 'credited') {
            if (prevOrder.affiliateCommissionStatus === 'pending') {
              aff.pendingOrders = Math.max(0, (aff.pendingOrders || 0) - 1);
              aff.pendingEarnings = Math.max(0, Number(((aff.pendingEarnings || 0) - amt).toFixed(2)));
            }
            aff.creditedOrders = (aff.creditedOrders || 0) + 1;
            aff.availableBalance = Number(((aff.availableBalance || 0) + amt).toFixed(2));
            aff.updatedAt = Date.now();
            nextOrder.affiliateCommissionStatus = 'credited';
          } else if (isReturnedOrCancel && prevOrder.affiliateCommissionStatus === 'pending') {
            aff.pendingOrders = Math.max(0, (aff.pendingOrders || 0) - 1);
            aff.pendingEarnings = Math.max(0, Number(((aff.pendingEarnings || 0) - amt).toFixed(2)));
            aff.returnedOrders = (aff.returnedOrders || 0) + 1;
            aff.updatedAt = Date.now();
            nextOrder.affiliateCommissionStatus = 'returned';
          }
        }
      }

      store.orders[idx] = nextOrder;
      await persistStore();
    }
    res.json({ ok: true });
  });

  app.post('/api/orders', async (req: Request, res: Response) => {
    const o = req.body as Partial<Order>;
    if (!o?.orderId || !o?.customerName || !o?.phone || !o?.address || !Array.isArray(o?.items)) {
      res.status(400).json({ ok: false, error: 'INVALID_ORDER' });
      return;
    }

    // Fraud blacklist & automatic risk check at checkout (fail-safe)
    const normBuyerPhone = normalizeBdPhone(o.phone);
    const isBlacklisted = normBuyerPhone
      ? store.fraudBlacklist.some(
          (b) => normalizeCustomerIdentifier(b.identifier) === normalizeCustomerIdentifier(normBuyerPhone)
        )
      : false;
    if (isBlacklisted && store.settings.fraudBlockBlacklisted) {
      res.status(403).json({
        ok: false,
        error: 'BLACKLISTED_PHONE',
        message: 'Please contact support via WhatsApp to confirm this order.',
      });
      return;
    }

    let riskFields: Partial<
      Pick<
        Order,
        | 'riskLevel'
        | 'riskLabel'
        | 'riskScore'
        | 'riskDeliveredCount'
        | 'riskCancelledCount'
        | 'riskBlacklisted'
      >
    > = {};
    if (store.settings.fraudAutoCheckEnabled !== false && normBuyerPhone) {
      try {
        const risk = await computeCustomerRisk(normBuyerPhone, true);
        riskFields = {
          riskLevel: risk.riskLevel,
          riskLabel: risk.riskLabel,
          riskScore: risk.riskScore,
          riskDeliveredCount: risk.deliveredCount,
          riskCancelledCount: risk.cancelledCount,
          riskBlacklisted: risk.blacklisted,
        };
      } catch {
        // Fail-safe: never block checkout on external lookup errors
      }
    }

    const safeDeliveryMethod: Order['deliveryMethod'] =
      o.deliveryMethod === 'outside' || o.deliveryMethod === 'postoffice'
        ? o.deliveryMethod
        : 'inside';
    const safePaymentMethod: Order['paymentMethod'] =
      safeDeliveryMethod === 'postoffice'
        ? 'COD'
        : o.paymentMethod === 'bKash' ||
            o.paymentMethod === 'Nagad' ||
            o.paymentMethod === 'bKash/Nagad'
          ? o.paymentMethod
          : 'COD';

    const order: Order = {
      orderId: String(o.orderId),
      timestamp: Number(o.timestamp) || Date.now(),
      dateISO: String(o.dateISO || ''),
      date: String(o.date || ''),
      customerName: String(o.customerName).trim(),
      phone: String(o.phone).trim(),
      ...(typeof o.email === 'string' && o.email.trim()
        ? { email: o.email.trim().slice(0, 240) }
        : {}),
      ...(typeof o.city === 'string' && o.city.trim()
        ? { city: o.city.trim().slice(0, 80) }
        : {}),
      ...(typeof o.zone === 'string' && o.zone.trim()
        ? { zone: o.zone.trim().slice(0, 80) }
        : {}),
      ...(typeof o.area === 'string' && o.area.trim()
        ? { area: o.area.trim().slice(0, 80) }
        : {}),
      address: String(o.address).trim(),
      items: o.items.map((i) => ({
        id: Number(i.id),
        cartKey: i.cartKey ? String(i.cartKey) : undefined,
        title: String(i.title || ''),
        image: typeof i.image === 'string' && /^https?:\/\//i.test(i.image) ? i.image : undefined,
        variantSummary: i.variantSummary ? String(i.variantSummary).trim() : undefined,
        selectedVariants:
          i.selectedVariants && typeof i.selectedVariants === 'object'
            ? i.selectedVariants
            : undefined,
        price: Number(i.price) || 0,
        qty: Number(i.qty) || 1,
        isFreeDelivery: Boolean(i.isFreeDelivery),
        weightKg: typeof i.weightKg === 'number' && i.weightKg > 0 ? i.weightKg : undefined,
      })),
      paymentMethod: safePaymentMethod,
      senderNumber: safePaymentMethod === 'COD' ? '' : String(o.senderNumber || '').trim(),
      trxId: safePaymentMethod === 'COD' ? '' : String(o.trxId || '').trim(),
      deliveryMethod: safeDeliveryMethod,
      deliveryLabel: String(o.deliveryLabel || ''),
      freeDeliveryApplied: Boolean(o.freeDeliveryApplied),
      ...(typeof o.weightKg === 'number' && o.weightKg > 0 ? { weightKg: o.weightKg } : {}),
      subtotal: Number(o.subtotal) || 0,
      discount: Number(o.discount) || 0,
      ...(typeof o.voucherDiscount === 'number' && Number.isFinite(o.voucherDiscount) && o.voucherDiscount >= 0
        ? { voucherDiscount: Math.round(o.voucherDiscount) }
        : {}),
      ...(typeof o.socialFollowDiscount === 'number' && Number.isFinite(o.socialFollowDiscount) && o.socialFollowDiscount >= 0
        ? { socialFollowDiscount: Math.round(o.socialFollowDiscount) }
        : {}),
      ...(typeof o.socialFollowDiscountPercent === 'number' &&
      Number.isFinite(o.socialFollowDiscountPercent) &&
      o.socialFollowDiscountPercent >= 0 &&
      o.socialFollowDiscountPercent <= 50
        ? { socialFollowDiscountPercent: Math.round(o.socialFollowDiscountPercent) }
        : {}),
      deliveryCharge: Number(o.deliveryCharge) || 0,
      total: Number(o.total) || 0,
      voucherCode: String(o.voucherCode || ''),
      status: String(o.status || 'To Ship'),
      subStatus: 'to_pack',
      ...riskFields,
      ...(typeof o.affiliateRefCode === 'string' && o.affiliateRefCode.trim()
        ? { affiliateRefCode: o.affiliateRefCode.trim().toUpperCase().slice(0, 32) }
        : {}),
    };

    // Compute affiliate commission if order has a valid referral code
    if (order.affiliateRefCode && store.settings.affiliateEnabled !== false) {
      if (!Array.isArray(store.affiliates)) store.affiliates = [];
      const aff = store.affiliates.find(
        (a) => a.memberId.toUpperCase() === order.affiliateRefCode!.toUpperCase() && a.status === 'approved'
      );
      if (aff) {
        const defaultPct = Number(store.settings.affiliateDefaultCommission) || 10;
        let rawCommission = 0;
        for (const item of order.items) {
          const prod = store.products.find((p) => p.id === item.id);
          const pct =
            typeof prod?.commissionPercent === 'number' && prod.commissionPercent >= 0
              ? prod.commissionPercent
              : defaultPct;
          rawCommission += ((Number(item.price) || 0) * (Number(item.qty) || 1) * pct) / 100;
        }
        const commAmt = Math.max(0, Math.round(rawCommission * 100) / 100);
        if (commAmt > 0) {
          order.affiliateCommissionAmount = commAmt;
          order.affiliateCommissionStatus = 'pending';
        }
      }
    }

    const isNewOrder = !store.orders.some((existing) => existing.orderId === order.orderId);
    if (isNewOrder) {
      store.orders = [order, ...store.orders];

      if (order.affiliateRefCode && order.affiliateCommissionAmount && order.affiliateCommissionAmount > 0) {
        const aff = (store.affiliates || []).find(
          (a) => a.memberId.toUpperCase() === order.affiliateRefCode!.toUpperCase()
        );
        if (aff) {
          aff.pendingOrders = (aff.pendingOrders || 0) + 1;
          aff.pendingEarnings = Number(((aff.pendingEarnings || 0) + order.affiliateCommissionAmount).toFixed(2));
          aff.updatedAt = Date.now();
        }
      }

      if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
      store.adminNotifications.unshift({
        id: `notif_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        type: 'order',
        title: `New Order #${order.orderId}`,
        message: `${order.customerName} placed an order of ৳${order.total}`,
        refId: order.orderId,
        read: false,
        createdAt: Date.now(),
      });
      if (store.adminNotifications.length > 200) {
        store.adminNotifications = store.adminNotifications.slice(0, 200);
      }

      // Mark any matching captured lead as Ordered
      const normOrderPhone = normalizeBdPhone(order.phone);
      const a = ensureAnalytics();
      if (normOrderPhone && /^01\d{9}$/.test(normOrderPhone)) {
        a.leads = a.leads.map((l) =>
          normalizeBdPhone(l.phone) === normOrderPhone
            ? { ...l, status: 'Ordered', updatedAt: Date.now() }
            : l
        );
      }

      await persistStore();
    }

    let emailNotification: { sent: boolean; reason?: string } = { sent: false, reason: 'DUPLICATE_ORDER' };
    if (isNewOrder && !sentEmailOrderIds.has(order.orderId)) {
      sentEmailOrderIds.add(order.orderId);
      if (sentEmailOrderIds.size > 1000) {
        const first = sentEmailOrderIds.values().next().value;
        if (first) sentEmailOrderIds.delete(first);
      }
      emailNotification = await sendOrderEmailNotification(
        order,
        store.settings,
        undefined,
        store.gmailConfig
      );
    }

    res.json({ ok: true, order, emailNotification });
  });

  app.delete('/api/orders/:orderId', requireAdmin, async (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '');
    store.orders = store.orders.filter((o) => o.orderId !== orderId);
    await persistStore();
    res.json({ ok: true });
  });

  // =========================================================================
  // Customer Auth, Profile, Wishlist & Orders Endpoints
  // =========================================================================
  app.post('/api/customer/register', async (req: Request, res: Response) => {
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const rawPhone = String(req.body?.phone || '').trim();
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name) {
      res.status(400).json({ ok: false, error: 'NAME_REQUIRED' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ ok: false, error: 'PASSWORD_TOO_SHORT' });
      return;
    }

    const normPhone = rawPhone ? normalizeBdPhone(rawPhone) : '';
    const validPhone = /^01\d{9}$/.test(normPhone) ? normPhone : '';
    const validEmail = rawEmail && isValidEmailAddress(rawEmail) ? rawEmail : '';

    if (!validPhone && !validEmail) {
      res.status(400).json({ ok: false, error: 'PHONE_OR_EMAIL_REQUIRED' });
      return;
    }

    if (!Array.isArray(store.customers)) store.customers = [];
    const duplicate = store.customers.find(
      (c) =>
        (validPhone && c.phone && c.phone === validPhone) ||
        (validEmail && c.email && c.email.toLowerCase() === validEmail)
    );
    if (duplicate) {
      res.status(409).json({ ok: false, error: 'ACCOUNT_EXISTS' });
      return;
    }

    const { salt, hash } = hashCustomerPassword(password);
    const customerId = `cust_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
    const record: CustomerRecord = {
      customerId,
      name,
      ...(validPhone ? { phone: validPhone } : {}),
      ...(validEmail ? { email: validEmail } : {}),
      passwordHash: hash,
      passwordSalt: salt,
      wishlistProductIds: [],
      createdAt: Date.now(),
    };
    store.customers = [record, ...store.customers];
    await persistStore();
    const token = createCustomerSession(customerId);
    res.status(201).json({ ok: true, token, customer: toSafeCustomer(record) });
  });

  app.post('/api/customer/login', (req: Request, res: Response) => {
    const rawIdentifier = String(req.body?.identifier || '').trim();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!rawIdentifier || !password) {
      res.status(400).json({ ok: false, error: 'CREDENTIALS_REQUIRED' });
      return;
    }
    const isEmail = rawIdentifier.includes('@');
    const normEmail = isEmail ? rawIdentifier.toLowerCase() : '';
    const normPhone = !isEmail ? normalizeBdPhone(rawIdentifier) : '';

    const found = (store.customers || []).find((c) =>
      isEmail
        ? Boolean(c.email && c.email.toLowerCase() === normEmail)
        : Boolean(c.phone && normPhone && c.phone === normPhone)
    );
    if (!found || !verifyCustomerPassword(password, found.passwordSalt, found.passwordHash)) {
      res.status(401).json({ ok: false, error: 'INVALID_CREDENTIALS' });
      return;
    }
    const token = createCustomerSession(found.customerId);
    res.json({ ok: true, token, customer: toSafeCustomer(found) });
  });

  app.post('/api/customer/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) customerSessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/customer/me', requireCustomer, (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, customer: toSafeCustomer(customer) });
  });

  app.put('/api/customer/profile', requireCustomer, async (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const rawPhone = String(req.body?.phone || '').trim();
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!name) {
      res.status(400).json({ ok: false, error: 'NAME_REQUIRED' });
      return;
    }
    const normPhone = rawPhone ? normalizeBdPhone(rawPhone) : '';
    const validPhone = /^01\d{9}$/.test(normPhone) ? normPhone : '';
    const validEmail = rawEmail && isValidEmailAddress(rawEmail) ? rawEmail : '';
    if (!validPhone && !validEmail) {
      res.status(400).json({ ok: false, error: 'PHONE_OR_EMAIL_REQUIRED' });
      return;
    }
    const clash = (store.customers || []).find(
      (c) =>
        c.customerId !== customer.customerId &&
        ((validPhone && c.phone === validPhone) || (validEmail && c.email === validEmail))
    );
    if (clash) {
      res.status(409).json({ ok: false, error: 'CONTACT_IN_USE' });
      return;
    }
    customer.name = name;
    customer.phone = validPhone || undefined;
    customer.email = validEmail || undefined;
    if (typeof req.body?.gender === 'string') {
      const g = req.body.gender.trim();
      customer.gender = g === 'Male' || g === 'Female' || g === 'Other' ? g : '';
    }
    if (typeof req.body?.birthday === 'string') {
      customer.birthday = req.body.birthday.trim().slice(0, 20);
    }
    if (typeof req.body?.quickLoginEnabled === 'boolean') {
      customer.quickLoginEnabled = req.body.quickLoginEnabled;
    }
    customer.updatedAt = Date.now();
    await persistStore();
    res.json({ ok: true, customer: toSafeCustomer(customer) });
  });

  app.post('/api/customer/change-password', requireCustomer, async (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!verifyCustomerPassword(currentPassword, customer.passwordSalt, customer.passwordHash)) {
      res.status(401).json({ ok: false, error: 'WRONG_CURRENT_PASSWORD' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ ok: false, error: 'PASSWORD_TOO_SHORT' });
      return;
    }
    const { salt, hash } = hashCustomerPassword(newPassword);
    customer.passwordSalt = salt;
    customer.passwordHash = hash;
    customer.updatedAt = Date.now();
    await persistStore();
    res.json({ ok: true });
  });

  app.put('/api/customer/addresses', requireCustomer, async (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    const raw = Array.isArray(req.body?.addresses) ? req.body.addresses : [];
    const clean: CustomerAddressRecord[] = raw
      .filter((a: unknown) => a && typeof a === 'object')
      .slice(0, 15)
      .map((a: Record<string, unknown>, idx: number) => ({
        id: String(a.id || `addr_${Date.now()}_${idx}`).trim().slice(0, 64),
        label: a.label === 'OFFICE' || a.label === 'OTHER' ? a.label : 'HOME',
        fullName: String(a.fullName || '').trim().slice(0, 120),
        phone: String(a.phone || '').trim().slice(0, 30),
        city: String(a.city || 'Chattogram').trim().slice(0, 60),
        zone: String(a.zone || '').trim().slice(0, 80),
        area: String(a.area || '').trim().slice(0, 80),
        address: String(a.address || '').trim().slice(0, 300),
        isDefault: Boolean(a.isDefault),
      }))
      .filter((a: CustomerAddressRecord) => Boolean(a.fullName && a.phone && a.address));
    if (clean.length > 0 && !clean.some((a) => a.isDefault)) {
      clean[0].isDefault = true;
    }
    customer.addresses = clean;
    customer.updatedAt = Date.now();
    await persistStore();
    res.json({ ok: true, addresses: clean, customer: toSafeCustomer(customer) });
  });

  app.put('/api/customer/wishlist', requireCustomer, async (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    const rawList = Array.isArray(req.body?.wishlistProductIds) ? req.body.wishlistProductIds : [];
    const clean = Array.from(
      new Set(
        rawList
          .map((x: unknown) => Math.trunc(Number(x)))
          .filter((n: number) => Number.isFinite(n) && n > 0)
      )
    ).slice(0, 200) as number[];
    customer.wishlistProductIds = clean;
    customer.updatedAt = Date.now();
    await persistStore();
    res.json({ ok: true, wishlistProductIds: clean });
  });

  app.get('/api/customer/orders', requireCustomer, (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    const matched = store.orders
      .filter((o) => {
        const orderPhone = normalizeBdPhone(o.phone);
        const orderEmail = String(o.email || '').trim().toLowerCase();
        const phoneMatch = Boolean(customer.phone && orderPhone && customer.phone === orderPhone);
        const emailMatch = Boolean(customer.email && orderEmail && customer.email === orderEmail);
        return phoneMatch || emailMatch;
      })
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .map((o) => ({
        orderId: o.orderId,
        date: o.date,
        dateISO: o.dateISO,
        timestamp: o.timestamp,
        status: o.status,
        items: (o.items || []).map((i) => ({
          id: i.id,
          title: i.title,
          ...(i.variantSummary ? { variantSummary: i.variantSummary } : {}),
          price: i.price,
          qty: i.qty,
        })),
        paymentMethod: o.paymentMethod,
        deliveryLabel: o.deliveryLabel,
        ...(o.city ? { city: o.city } : {}),
        ...(o.zone ? { zone: o.zone } : {}),
        ...(o.area ? { area: o.area } : {}),
        subtotal: o.subtotal,
        discount: o.discount,
        deliveryCharge: o.deliveryCharge,
        total: o.total,
        ...(o.pathaoConsignmentId ? { pathaoConsignmentId: o.pathaoConsignmentId } : {}),
        ...(o.pathaoStatus ? { pathaoStatus: o.pathaoStatus } : {}),
      }));
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, orders: matched });
  });

  app.get('/api/admin/customers', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      customers: (store.customers || []).map((c) => toSafeCustomer(c)),
    });
  });

  // =========================================================================
  // Product Reviews Endpoints
  // =========================================================================
  app.get('/api/reviews', (req: Request, res: Response) => {
    const productIdParam = Number(req.query.productId);
    const list = Array.isArray(store.reviews) ? store.reviews : [];
    const filtered =
      Number.isFinite(productIdParam) && productIdParam > 0
        ? list.filter((r) => r.productId === productIdParam)
        : list;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, reviews: filtered.slice(0, 500) });
  });

  app.post('/api/reviews', async (req: Request, res: Response) => {
    const customer = getAuthenticatedCustomer(req);
    if (!customer) {
      res.status(401).json({ ok: false, error: 'LOGIN_REQUIRED' });
      return;
    }

    const productId = Math.trunc(Number(req.body?.productId));
    const rating = Math.trunc(Number(req.body?.rating));
    const comment = String(req.body?.comment || '').trim().slice(0, 800);
    const orderId = String(req.body?.orderId || '').trim().slice(0, 64);

    if (!Number.isFinite(productId) || productId <= 0) {
      res.status(400).json({ ok: false, error: 'INVALID_PRODUCT' });
      return;
    }
    const product = store.products.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({ ok: false, error: 'PRODUCT_NOT_FOUND' });
      return;
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ ok: false, error: 'INVALID_RATING' });
      return;
    }
    if (!comment) {
      res.status(400).json({ ok: false, error: 'COMMENT_REQUIRED' });
      return;
    }

    const purchasedOrder = store.orders.find((o) => {
      const orderPhone = normalizeBdPhone(o.phone);
      const orderEmail = String(o.email || '').trim().toLowerCase();
      const ownsOrder =
        (customer.phone && orderPhone === customer.phone) ||
        (customer.email && orderEmail === customer.email);
      if (!ownsOrder) return false;
      if (String(o.status || '').trim().toLowerCase() !== 'delivered') return false;
      if (orderId && o.orderId !== orderId) return false;
      return (o.items || []).some((i) => Number(i.id) === productId);
    });

    if (!purchasedOrder) {
      res.status(403).json({ ok: false, error: 'VERIFIED_DELIVERED_ORDER_REQUIRED' });
      return;
    }

    const rawPhotos = Array.isArray(req.body?.photos) ? req.body.photos : [];
    const safePhotos: string[] = [];
    for (const item of rawPhotos) {
      if (safePhotos.length >= 3) break;
      const s = String(item || '').trim();
      if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(s) && s.length < 220_000) {
        safePhotos.push(s);
      } else {
        const sanitized = sanitizeImageUrls([s]);
        if (sanitized.length > 0) safePhotos.push(sanitized[0]);
      }
    }

    if (!Array.isArray(store.reviews)) store.reviews = [];

    const review: ProductReviewRecord = {
      reviewId: `rev_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
      productId,
      productTitle: product.titleEn || product.title,
      customerId: customer.customerId,
      customerName: customer.name || 'Verified Buyer',
      orderId: purchasedOrder.orderId,
      rating,
      comment,
      photos: safePhotos,
      verifiedPurchase: true,
      createdAt: Date.now(),
    };
    store.reviews = [review, ...store.reviews];
    const updatedProduct = recomputeProductRating(productId);
    await persistStore();
    res.status(201).json({
      ok: true,
      review,
      product: updatedProduct,
      reviews: store.reviews.slice(0, 500),
    });
  });

  app.delete('/api/reviews/:reviewId', requireAdmin, async (req: Request, res: Response) => {
    const reviewId = String(req.params.reviewId || '').trim();
    const target = (store.reviews || []).find((r) => r.reviewId === reviewId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'REVIEW_NOT_FOUND' });
      return;
    }
    store.reviews = store.reviews.filter((r) => r.reviewId !== reviewId);
    const updatedProduct = recomputeProductRating(target.productId);
    await persistStore();
    res.json({
      ok: true,
      product: updatedProduct,
      reviews: store.reviews.slice(0, 500),
    });
  });

  // =========================================================================
  // Product Soft-Delete / Restore & Add-to-Cart Analytics Tracking
  // =========================================================================
  app.patch('/api/products/:id/status', requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const target = store.products.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: 'NOT_FOUND' });
      return;
    }
    if (req.body?.status === 'Active' || req.body?.status === 'Inactive') {
      target.status = req.body.status;
    }
    if (req.body?.deleted === true) {
      target.deletedAt = Date.now();
      target.status = 'Inactive';
    } else if (req.body?.deleted === false) {
      delete target.deletedAt;
    }
    await persistStore();
    res.json({ ok: true, product: target, products: store.products });
  });

  app.post('/api/analytics/add-to-cart', async (req: Request, res: Response) => {
    const productId = Math.trunc(Number(req.body?.productId));
    if (!Number.isFinite(productId) || productId <= 0) {
      res.status(400).json({ ok: false });
      return;
    }
    const a = ensureAnalytics();
    const key = String(productId);
    const today = getTodayKey();
    if (!a.productAddToCartTotal) a.productAddToCartTotal = {};
    if (!a.productAddToCartDaily) a.productAddToCartDaily = {};
    a.productAddToCartTotal[key] = (Number(a.productAddToCartTotal[key]) || 0) + 1;
    if (!a.productAddToCartDaily[today]) a.productAddToCartDaily[today] = {};
    a.productAddToCartDaily[today][key] = (Number(a.productAddToCartDaily[today][key]) || 0) + 1;
    await persistStore();
    res.json({ ok: true });
  });

  app.get('/api/analytics/business-advisor', requireAdmin, (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const rangeParam = String(req.query.range || 'realtime');
    const range: 'realtime' | 'yesterday' | '7d' | '30d' =
      rangeParam === 'yesterday' || rangeParam === '7d' || rangeParam === '30d'
        ? rangeParam
        : 'realtime';

    const now = new Date();
    const fmtDate = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const todayKey = fmtDate(now);
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(now.getDate() - 1);
    const yesterdayKey = fmtDate(yesterdayDate);

    const dayMs = 24 * 60 * 60 * 1000;
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - dayMs;

    const filterByWindow = (ts: number, startMs: number, endMs: number) => ts >= startMs && ts < endMs;
    const validOrder = (o: Order) => !String(o.status || '').toLowerCase().includes('cancel');

    const ordersToday = store.orders.filter((o) => validOrder(o) && filterByWindow(o.timestamp || 0, todayStart, todayStart + dayMs));
    const ordersYesterday = store.orders.filter((o) => validOrder(o) && filterByWindow(o.timestamp || 0, yesterdayStart, todayStart));

    let curOrders = ordersToday;
    let prevOrders = ordersYesterday;
    if (range === 'yesterday') {
      curOrders = ordersYesterday;
      prevOrders = store.orders.filter((o) => validOrder(o) && filterByWindow(o.timestamp || 0, yesterdayStart - dayMs, yesterdayStart));
    } else if (range === '7d') {
      curOrders = store.orders.filter((o) => validOrder(o) && filterByWindow(o.timestamp || 0, todayStart - 6 * dayMs, todayStart + dayMs));
      prevOrders = store.orders.filter((o) => validOrder(o) && filterByWindow(o.timestamp || 0, todayStart - 13 * dayMs, todayStart - 6 * dayMs));
    } else if (range === '30d') {
      curOrders = store.orders.filter((o) => validOrder(o) && filterByWindow(o.timestamp || 0, todayStart - 29 * dayMs, todayStart + dayMs));
      prevOrders = store.orders.filter((o) => validOrder(o) && filterByWindow(o.timestamp || 0, todayStart - 59 * dayMs, todayStart - 29 * dayMs));
    }

    const revenue = curOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const prevRevenue = prevOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const growthPct = (c: number, p: number) =>
      p > 0 ? Math.round(((c - p) / p) * 100) : c > 0 ? 100 : 0;

    const a = ensureAnalytics();
    const sumVisitorsInDays = (daysBackStart: number, daysBackEnd: number) => {
      let total = 0;
      for (let i = daysBackStart; i <= daysBackEnd; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const k = fmtDate(d);
        total += Array.isArray(a.visitorIdsByDate[k]) ? a.visitorIdsByDate[k].length : 0;
      }
      return total;
    };

    const visitorsCount =
      range === 'yesterday'
        ? sumVisitorsInDays(1, 1)
        : range === '7d'
          ? sumVisitorsInDays(0, 6)
          : range === '30d'
            ? sumVisitorsInDays(0, 29)
            : sumVisitorsInDays(0, 0);
    const prevVisitors =
      range === 'yesterday'
        ? sumVisitorsInDays(2, 2)
        : range === '7d'
          ? sumVisitorsInDays(7, 13)
          : range === '30d'
            ? sumVisitorsInDays(30, 59)
            : sumVisitorsInDays(1, 1);

    const hourlyToday = Array.isArray(a.hourlyVisitors?.[todayKey]) && a.hourlyVisitors![todayKey].length === 24
      ? [...a.hourlyVisitors![todayKey]]
      : Array(24).fill(0);
    const hourlyYesterday = Array.isArray(a.hourlyVisitors?.[yesterdayKey]) && a.hourlyVisitors![yesterdayKey].length === 24
      ? [...a.hourlyVisitors![yesterdayKey]]
      : Array(24).fill(0);

    const hourlyRevenueToday = Array(24).fill(0);
    const hourlyRevenueYesterday = Array(24).fill(0);
    ordersToday.forEach((o) => {
      const h = new Date(o.timestamp || Date.now()).getHours();
      hourlyRevenueToday[h] += Number(o.total) || 0;
    });
    ordersYesterday.forEach((o) => {
      const h = new Date(o.timestamp || Date.now()).getHours();
      hourlyRevenueYesterday[h] += Number(o.total) || 0;
    });

    const soldUnitsMap = new Map<number, number>();
    const soldRevMap = new Map<number, number>();
    curOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const pid = Number(it.id);
        const q = Number(it.qty) || 1;
        soldUnitsMap.set(pid, (soldUnitsMap.get(pid) || 0) + q);
        soldRevMap.set(pid, (soldRevMap.get(pid) || 0) + (Number(it.price) || 0) * q);
      });
    });

    const todayViewsMap = a.productViewsDaily[todayKey] || {};
    const productPerformance = store.products
      .filter((p) => !p.deletedAt)
      .map((p) => {
        const key = String(p.id);
        return {
          productId: p.id,
          title: p.title,
          image: Array.isArray(p.images) && p.images[0] ? p.images[0] : '',
          category: p.category,
          price: Number(p.salePrice && p.salePrice > 0 ? p.salePrice : p.price) || 0,
          visitors: Number(a.productViewsTotal[key]) || 0,
          todayViews: Number(todayViewsMap[key]) || 0,
          addToCart: Number(a.productAddToCartTotal?.[key]) || 0,
          unitsSold: soldUnitsMap.get(p.id) || 0,
          revenue: Math.round(soldRevMap.get(p.id) || 0),
        };
      });

    res.json({
      ok: true,
      range,
      todayDate: todayKey,
      revenue: Math.round(revenue),
      revenueGrowth: growthPct(revenue, prevRevenue),
      ordersCount: curOrders.length,
      ordersGrowth: growthPct(curOrders.length, prevOrders.length),
      visitorsCount,
      visitorsGrowth: growthPct(visitorsCount, prevVisitors),
      hourlyToday,
      hourlyYesterday,
      hourlyRevenueToday,
      hourlyRevenueYesterday,
      productPerformance,
    });
  });

  // =========================================================================
  // Affiliate Partner Center & bKash/Nagad Payout Endpoints
  // =========================================================================
  function ensureAffiliates() {
    if (!Array.isArray(store.affiliates)) store.affiliates = [];
    if (!Array.isArray(store.affiliateWithdrawals)) store.affiliateWithdrawals = [];
    if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
  }

  app.get('/api/affiliate/me', requireCustomer, (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    ensureAffiliates();
    const account = store.affiliates!.find((a) => a.customerId === customer.customerId) || null;
    const withdrawals = account
      ? store.affiliateWithdrawals!.filter((w) => w.memberId === account.memberId)
      : [];
    const orders = account
      ? store.orders
          .filter((o) => String(o.affiliateRefCode || '').toUpperCase() === account.memberId.toUpperCase())
          .map((o) => ({
            orderId: o.orderId,
            date: o.date,
            status: o.status,
            total: o.total,
            commissionAmount: o.affiliateCommissionAmount || 0,
            commissionStatus: o.affiliateCommissionStatus || 'pending',
          }))
      : [];
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, account, withdrawals, orders });
  });

  app.post('/api/affiliate/register', requireCustomer, async (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    ensureAffiliates();
    const existing = store.affiliates!.find((a) => a.customerId === customer.customerId);
    if (existing) {
      res.json({ ok: true, account: existing });
      return;
    }
    const memberId = `TS${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const autoApprove = store.settings.affiliateAutoApprove !== false;
    const account: AffiliateAccountRecord = {
      memberId,
      customerId: customer.customerId,
      customerName: customer.name,
      phone: customer.phone,
      status: autoApprove ? 'approved' : 'pending',
      clicks: 0,
      pendingOrders: 0,
      creditedOrders: 0,
      returnedOrders: 0,
      pendingEarnings: 0,
      availableBalance: 0,
      totalWithdrawn: 0,
      createdAt: Date.now(),
    };
    store.affiliates!.unshift(account);
    store.adminNotifications!.unshift({
      id: `notif_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      type: 'affiliate_signup',
      title: `New Affiliate Partner: ${customer.name}`,
      message: `Member ID: ${memberId} (${account.status})`,
      refId: memberId,
      read: false,
      createdAt: Date.now(),
    });
    await persistStore();
    res.status(201).json({ ok: true, account });
  });

  app.post('/api/affiliate/track-click', async (req: Request, res: Response) => {
    const ref = String(req.body?.ref || '').trim().toUpperCase().slice(0, 32);
    if (!ref) {
      res.status(400).json({ ok: false });
      return;
    }
    ensureAffiliates();
    const aff = store.affiliates!.find((a) => a.memberId.toUpperCase() === ref);
    if (aff) {
      aff.clicks = (aff.clicks || 0) + 1;
      aff.updatedAt = Date.now();
      await persistStore();
    }
    res.json({ ok: Boolean(aff) });
  });

  app.post('/api/affiliate/withdraw', requireCustomer, async (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    ensureAffiliates();
    const account = store.affiliates!.find((a) => a.customerId === customer.customerId);
    if (!account || account.status !== 'approved') {
      res.status(403).json({ ok: false, error: 'NOT_APPROVED_AFFILIATE' });
      return;
    }
    const method: 'bKash' | 'Nagad' = req.body?.method === 'Nagad' ? 'Nagad' : 'bKash';
    const phone = normalizeBdPhone(String(req.body?.phone || ''));
    const amount = Math.round(Number(req.body?.amount) || 0);
    const minWithdraw = Number(store.settings.affiliateMinWithdraw) || 200;

    if (!/^01\d{9}$/.test(phone)) {
      res.status(400).json({ ok: false, error: 'INVALID_PHONE' });
      return;
    }
    if (amount < minWithdraw) {
      res.status(400).json({ ok: false, error: 'BELOW_MIN_WITHDRAW', minWithdraw });
      return;
    }
    if (amount > (account.availableBalance || 0)) {
      res.status(400).json({ ok: false, error: 'INSUFFICIENT_BALANCE' });
      return;
    }

    account.availableBalance = Number(((account.availableBalance || 0) - amount).toFixed(2));
    account.updatedAt = Date.now();

    const withdrawal: AffiliateWithdrawalRecord = {
      id: `wd_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      memberId: account.memberId,
      customerId: customer.customerId,
      customerName: customer.name,
      method,
      phone,
      amount,
      status: 'Pending',
      createdAt: Date.now(),
    };
    store.affiliateWithdrawals!.unshift(withdrawal);
    store.adminNotifications!.unshift({
      id: `notif_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      type: 'affiliate_withdrawal',
      title: `Affiliate Payout Request: ৳${amount}`,
      message: `${customer.name} (${account.memberId}) requested ৳${amount} via ${method} (${phone})`,
      refId: withdrawal.id,
      read: false,
      createdAt: Date.now(),
    });
    await persistStore();
    res.status(201).json({ ok: true, withdrawal, account });
  });

  app.get('/api/affiliate/leaderboard', (_req: Request, res: Response) => {
    ensureAffiliates();
    const top = [...(store.affiliates || [])]
      .filter((a) => a.status === 'approved')
      .map((a) => ({
        memberId: a.memberId,
        customerName: a.customerName,
        ordersCount: (a.creditedOrders || 0) + (a.pendingOrders || 0),
        totalEarned: Number(((a.availableBalance || 0) + (a.totalWithdrawn || 0)).toFixed(2)),
        clicks: a.clicks || 0,
      }))
      .sort((a, b) => b.totalEarned - a.totalEarned || b.ordersCount - a.ordersCount || b.clicks - a.clicks)
      .slice(0, 10);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, leaderboard: top });
  });

  app.get('/api/admin/affiliates', requireAdmin, (_req: Request, res: Response) => {
    ensureAffiliates();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      affiliates: store.affiliates,
      withdrawals: store.affiliateWithdrawals,
    });
  });

  app.patch('/api/admin/affiliates/:memberId', requireAdmin, async (req: Request, res: Response) => {
    ensureAffiliates();
    const memberId = String(req.params.memberId || '').trim().toUpperCase();
    const aff = store.affiliates!.find((a) => a.memberId.toUpperCase() === memberId);
    if (!aff) {
      res.status(404).json({ ok: false, error: 'NOT_FOUND' });
      return;
    }
    if (req.body?.status === 'approved' || req.body?.status === 'pending' || req.body?.status === 'rejected') {
      aff.status = req.body.status;
      aff.updatedAt = Date.now();
      await persistStore();
    }
    res.json({ ok: true, account: aff });
  });

  app.patch('/api/admin/affiliate-withdrawals/:id', requireAdmin, async (req: Request, res: Response) => {
    ensureAffiliates();
    const id = String(req.params.id || '').trim();
    const wd = store.affiliateWithdrawals!.find((w) => w.id === id);
    if (!wd) {
      res.status(404).json({ ok: false, error: 'NOT_FOUND' });
      return;
    }
    const nextStatus = req.body?.status;
    if (nextStatus === 'Paid' && wd.status === 'Pending') {
      wd.status = 'Paid';
      wd.processedAt = Date.now();
      wd.note = String(req.body?.note || '').slice(0, 200);
      const aff = store.affiliates!.find((a) => a.memberId === wd.memberId);
      if (aff) {
        aff.totalWithdrawn = Number(((aff.totalWithdrawn || 0) + wd.amount).toFixed(2));
        aff.updatedAt = Date.now();
      }
      await persistStore();
    } else if (nextStatus === 'Rejected' && wd.status === 'Pending') {
      wd.status = 'Rejected';
      wd.processedAt = Date.now();
      wd.note = String(req.body?.note || '').slice(0, 200);
      const aff = store.affiliates!.find((a) => a.memberId === wd.memberId);
      if (aff) {
        aff.availableBalance = Number(((aff.availableBalance || 0) + wd.amount).toFixed(2));
        aff.updatedAt = Date.now();
      }
      await persistStore();
    }
    res.json({ ok: true, withdrawal: wd });
  });

  // =========================================================================
  // Messages, Chat Threads & Admin Notifications Endpoints
  // =========================================================================
  function ensureMessaging() {
    if (!Array.isArray(store.chatThreads)) store.chatThreads = [];
    if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
  }

  app.get('/api/customer/messages', requireCustomer, (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    ensureMessaging();
    const thread = store.chatThreads!.find((t) => t.customerId === customer.customerId) || null;
    if (thread) thread.unreadCustomer = 0;
    const customerOrders = store.orders
      .filter((o) => {
        const op = normalizeBdPhone(o.phone);
        const oe = String(o.email || '').trim().toLowerCase();
        return (customer.phone && op === customer.phone) || (customer.email && oe === customer.email);
      })
      .slice(0, 10)
      .map((o) => ({
        id: `ord_msg_${o.orderId}`,
        orderId: o.orderId,
        status: o.status,
        total: o.total,
        date: o.date,
        pathaoConsignmentId: o.pathaoConsignmentId,
        title: `Order #${o.orderId} — ${o.status}`,
        text: o.pathaoConsignmentId
          ? `Parcel sent to Pathao (${o.pathaoConsignmentId}). Total: ৳${o.total}`
          : `Your order of ৳${o.total} is currently ${o.status}.`,
        createdAt: o.timestamp || Date.now(),
      }));
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      thread,
      orderUpdates: customerOrders,
      promos: [
        {
          id: 'promo_free_del',
          title: `Free Delivery above ৳${store.settings.freeDeliveryMinAmount || 1000}`,
          text: store.settings.announcementEn || 'Shop now and enjoy free delivery!',
          createdAt: Date.now() - 3600000,
        },
      ],
    });
  });

  app.post('/api/customer/messages', requireCustomer, async (req: Request, res: Response) => {
    const customer = (req as Request & { customer: CustomerRecord }).customer;
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (!text) {
      res.status(400).json({ ok: false, error: 'EMPTY_MESSAGE' });
      return;
    }
    ensureMessaging();
    let thread = store.chatThreads!.find((t) => t.customerId === customer.customerId);
    const now = Date.now();
    if (!thread) {
      thread = {
        threadId: `thr_${customer.customerId}`,
        customerId: customer.customerId,
        customerName: customer.name,
        customerPhone: customer.phone,
        lastMessage: text,
        lastMessageAt: now,
        unreadAdmin: 0,
        unreadCustomer: 0,
        messages: [],
      };
      store.chatThreads!.unshift(thread);
    }
    const msg: ChatMessageRecord = {
      id: `msg_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      threadId: thread.threadId,
      senderRole: 'customer',
      senderName: customer.name,
      text,
      category: 'chat',
      createdAt: now,
    };
    thread.messages.push(msg);
    thread.lastMessage = text;
    thread.lastMessageAt = now;
    thread.unreadAdmin = (thread.unreadAdmin || 0) + 1;

    // Auto-reply if enabled
    const cs = store.settings.chatSettings;
    if (cs?.autoReplyEnabled && cs.autoReplyText && thread.messages.length === 1) {
      const autoMsg: ChatMessageRecord = {
        id: `msg_auto_${now.toString(36)}`,
        threadId: thread.threadId,
        senderRole: 'admin',
        senderName: store.settings.shopName || 'Trusted Shop',
        text: cs.autoReplyText,
        category: 'chat',
        createdAt: now + 100,
      };
      thread.messages.push(autoMsg);
      thread.lastMessage = autoMsg.text;
      thread.lastMessageAt = autoMsg.createdAt;
    }

    store.adminNotifications!.unshift({
      id: `notif_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      type: 'chat',
      title: `Message from ${customer.name}`,
      message: text.slice(0, 120),
      refId: thread.threadId,
      read: false,
      createdAt: now,
    });
    await persistStore();
    res.status(201).json({ ok: true, thread, message: msg });
  });

  app.get('/api/admin/messages', requireAdmin, (_req: Request, res: Response) => {
    ensureMessaging();
    const threads = [...store.chatThreads!].sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      threads,
      notifications: store.adminNotifications!.slice(0, 100),
    });
  });

  app.post('/api/admin/messages/:threadId/reply', requireAdmin, async (req: Request, res: Response) => {
    ensureMessaging();
    const threadId = String(req.params.threadId || '').trim();
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (!text) {
      res.status(400).json({ ok: false, error: 'EMPTY_MESSAGE' });
      return;
    }
    const thread = store.chatThreads!.find((t) => t.threadId === threadId);
    if (!thread) {
      res.status(404).json({ ok: false, error: 'THREAD_NOT_FOUND' });
      return;
    }
    const now = Date.now();
    const msg: ChatMessageRecord = {
      id: `msg_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      threadId: thread.threadId,
      senderRole: 'admin',
      senderName: store.settings.shopName || 'Trusted Shop',
      text,
      category: 'chat',
      createdAt: now,
    };
    thread.messages.push(msg);
    thread.lastMessage = text;
    thread.lastMessageAt = now;
    thread.unreadAdmin = 0;
    thread.unreadCustomer = (thread.unreadCustomer || 0) + 1;
    await persistStore();
    res.status(201).json({ ok: true, thread, message: msg });
  });

  app.post('/api/admin/notifications/read-all', requireAdmin, async (_req: Request, res: Response) => {
    ensureMessaging();
    store.adminNotifications!.forEach((n) => {
      n.read = true;
    });
    await persistStore();
    res.json({ ok: true });
  });

  // Frontend middleware / static serving
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.json')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
