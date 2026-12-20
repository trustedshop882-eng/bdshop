export interface ProductVariantOption {
  label: string;
  price?: number;
  images?: string[];
}

export interface ProductVariantGroup {
  name: string;
  options: ProductVariantOption[];
}

export interface VariantPreset {
  name: string;
  options: string[];
}

export interface Product {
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

export interface PromoBannerSlide {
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

export interface CustomerAddress {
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

export interface CustomerProfile {
  customerId: string;
  name: string;
  phone?: string;
  email?: string;
  gender?: 'Male' | 'Female' | 'Other' | '';
  birthday?: string;
  quickLoginEnabled?: boolean;
  addresses?: CustomerAddress[];
  recentlyViewedIds?: number[];
  wishlistProductIds: number[];
  createdAt: number;
  updatedAt?: number;
}

export interface ProductReview {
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

export interface CartItem {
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

export type PaymentMethod = 'COD' | 'bKash' | 'Nagad' | 'bKash/Nagad';
export type DeliveryMethod = 'inside' | 'outside' | 'postoffice';

export interface Order {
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
  paymentMethod: PaymentMethod;
  senderNumber: string;
  trxId: string;
  deliveryMethod: DeliveryMethod;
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
  pathaoConsignmentId?: string;
  pathaoStatus?: string;
  pathaoSentAt?: number;
  subStatus?: 'to_pack' | 'to_arrange_shipment' | 'to_handover';
  affiliateRefCode?: string;
  affiliateCommissionAmount?: number;
  affiliateCommissionStatus?: 'pending' | 'credited' | 'returned';
}

export interface FraudBlacklistEntry {
  identifier: string;
  note: string;
  markedAt: string;
}

export interface FraudApiConfigAdminView {
  apiUrl: string;
  hasApiKey: boolean;
  updatedAt?: number;
}

export interface FraudLookupResult {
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
  pathaoMatchedCount: number;
  externalChecked: boolean;
  externalSummary?: string;
  externalError?: string;
  source: 'local_and_pathao' | 'local_pathao_external';
}

export interface DailySoldItemSummary {
  key: string;
  title: string;
  variantSummary?: string;
  qty: number;
  totalAmount: number;
}

export interface Voucher {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  description: string;
}

export interface WeightSlab {
  id: string;
  minWeightKg: number;
  maxWeightKg: number;
  insideCharge: number;
  outsideCharge: number;
}

export interface StoreSettings {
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
  chatSettings?: ChatSettings;
  updatedAt?: number;
}

export interface ChatSettings {
  workTime: string;
  agentOnline: boolean;
  quickReplies: string[];
  autoReplyEnabled: boolean;
  autoReplyText: string;
  floatingAlertEnabled: boolean;
  pushReminderEnabled: boolean;
}

export interface AffiliateAccount {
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

export interface AffiliateWithdrawalRequest {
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

export interface ChatMessage {
  id: string;
  threadId: string;
  senderRole: 'customer' | 'admin' | 'system';
  senderName: string;
  text: string;
  category?: 'chat' | 'order' | 'alert' | 'promo' | 'affiliate';
  orderId?: string;
  createdAt: number;
}

export interface ChatThread {
  threadId: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  lastMessage: string;
  lastMessageAt: number;
  unreadAdmin: number;
  unreadCustomer: number;
  messages: ChatMessage[];
}

export interface AdminNotificationItem {
  id: string;
  type: 'order' | 'affiliate_withdrawal' | 'affiliate_signup' | 'chat';
  title: string;
  message: string;
  refId?: string;
  read: boolean;
  createdAt: number;
}

export interface BusinessAdvisorProductRow {
  productId: number;
  title: string;
  image: string;
  category: string;
  price: number;
  visitors: number;
  todayViews: number;
  addToCart: number;
  unitsSold: number;
  revenue: number;
}

export interface BusinessAdvisorSummary {
  range: 'realtime' | 'yesterday' | '7d' | '30d';
  todayDate: string;
  revenue: number;
  revenueGrowth: number;
  ordersCount: number;
  ordersGrowth: number;
  visitorsCount: number;
  visitorsGrowth: number;
  hourlyToday: number[];
  hourlyYesterday: number[];
  hourlyRevenueToday: number[];
  hourlyRevenueYesterday: number[];
  productPerformance: BusinessAdvisorProductRow[];
}

export interface AdminAuth {
  hash: string;
}

export type SubCategoriesMap = Record<string, string[]>;

export type AppLanguage = 'bn' | 'en';

export interface PathaoConfigAdminView {
  environment: 'production' | 'sandbox';
  clientId: string;
  hasClientSecret: boolean;
  username: string;
  hasPassword: boolean;
  storeId: string;
  configured: boolean;
  source: 'database' | 'env' | 'none';
  updatedAt?: number;
}

export interface CustomerLead {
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

export interface ProductViewStat {
  productId: number;
  title: string;
  image: string;
  todayViews: number;
  totalViews: number;
}

export interface AnalyticsSummary {
  todayDate: string;
  todayUniqueVisitors: number;
  todayPageViews: number;
  allTimeVisitors: number;
  todayLeadsCount: number;
  productViews: ProductViewStat[];
  leads: CustomerLead[];
}

export interface PublicTrackedOrder {
  orderId: string;
  date: string;
  dateISO: string;
  timestamp: number;
  status: string;
  cancelReason?: string;
  cancelledBy?: string;
  items: {
    id: number;
    title: string;
    variantSummary?: string;
    price: number;
    qty: number;
  }[];
  paymentMethod: PaymentMethod;
  deliveryLabel: string;
  city?: string;
  zone?: string;
  area?: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  pathaoConsignmentId?: string;
  pathaoStatus?: string;
}
