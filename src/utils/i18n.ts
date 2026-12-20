import { AppLanguage } from '../types';

export interface Translations {
  back: string;
  searchPlaceholder: string;
  searchNoResults: string;
  filterCategory: string;
  allCategories: string;
  sortDefault: string;
  sortLowHigh: string;
  sortHighLow: string;
  twoColGrid: string;
  fourColGrid: string;
  lowLabel: string;
  highLabel: string;
  freeDelivery: string;
  addToCart: string;
  orderNow: string;
  buyNow: string;
  addedToCart: string;
  featuredTitle: string;
  allProductsTitle: string;
  productsCount: string;
  noProductsFound: string;
  home: string;
  checkout: string;
  shippingInfo: string;
  fullName: string;
  phoneNumber: string;
  city: string;
  zone: string;
  area: string;
  fullHomeAddress: string;
  paymentMethod: string;
  cashOnDelivery: string;
  digitalPayment: string;
  deliveryMethod: string;
  standardDelivery: string;
  orderSummary: string;
  subtotal: string;
  shippingFee: string;
  discount: string;
  total: string;
  editCart: string;
  completeOrder: string;
  freeDeliveryApplied: string;
  freeDeliveryHintPrefix: string;
  freeDeliveryHintSuffix: string;
  orderPlacedTitle: string;
  orderPlacedSubtitle: string;
  orderNumber: string;
  viewOrderDetails: string;
  continueShopping: string;
  printOrder: string;
  sendViaWhatsApp: string;
  deliveryTimeline: string;
  orderItems: string;
  deliveryAddress: string;
  verifyYourself: string;
  verifySubtitle: string;
  verifyPhoneLabel: string;
  verifyNoOrders: string;
  verifyNoOrdersHint: string;
  checkOrders: string;
  checkingOrders: string;
  trustAuthenticTitle: string;
  trustAuthenticDesc: string;
  trustPackagingTitle: string;
  trustPackagingDesc: string;
  trustDeliveryTitle: string;
  trustDeliveryDesc: string;
  shoppingCart: string;
  cartEmpty: string;
  cartEmptyHint: string;
  proceedToCheckout: string;
  quantity: string;
  description: string;
  clear: string;
  scanToVisit: string;
  adminPanel: string;
  adminLogin: string;
  offSuffix: string;
  itemsCount: string;
  allPrefix: string;
  savedNotice: string;
  offlineNotice: string;
  addedToast: string;
  close: string;
  cancel: string;
  search: string;
  cart: string;
  language: string;
  verifyModalTitle: string;
  verifyModalSubtitle: string;
  trackOrderBtn: string;
  officialWarranty: string;
  topReviewedTitle: string;
  welcomeGuest: string;
  welcomePrefix: string;
  categoriesMenu: string;
  accountSection: string;
  othersSection: string;
  profile: string;
  dashboard: string;
  myOrders: string;
  myWishlist: string;
  contactUs: string;
  loginCreateAccount: string;
  login: string;
  createAccount: string;
  logout: string;
  shareProduct: string;
  copyLink: string;
  linkCopied: string;
  shareOnWhatsApp: string;
  shareOnFacebook: string;
  shareOnMessenger: string;
  customerReviews: string;
  noReviewsYet: string;
  writeReview: string;
  submitReview: string;
  reviewSubmitted: string;
  ratingLabel: string;
  reviewCommentPlaceholder: string;
  uploadReviewPhotos: string;
  verifiedPurchase: string;
  wishlistEmpty: string;
  wishlistEmptyHint: string;
  noPastOrders: string;
  noPastOrdersHint: string;
  phoneOrEmail: string;
  password: string;
  confirmPassword: string;
  mobileOptionalNote: string;
  emailOptionalNote: string;
  saveProfile: string;
  profileUpdated: string;
  totalOrdersLabel: string;
  totalSpentLabel: string;
  wishlistCountLabel: string;
  accountBtn: string;
  menu: string;
  emailOrOtherAddress: string;
  followUs: string;
  hurryUpSalesEndsIn: string;
  leftLabel: string;
  socialFollowDiscountLabel: string;
  voucherDiscountLabel: string;
  timedDiscountTitle: string;
  notifications: string;
  noNewOrders: string;
  newOrderReceivedFrom: string;
  confirmOrder: string;
  processingPackaging: string;
  outForDelivery: string;
  delivered: string;
  cancelOrder: string;
  markAsRead: string;
  printVoucher: string;
  sendToPathao: string;
}

const BN: Translations = {
  back: 'ফিরে যান',
  searchPlaceholder: 'পণ্য বা ক্যাটাগরি খুঁজুন...',
  searchNoResults: 'কোনো পণ্য পাওয়া যায়নি',
  filterCategory: 'ক্যাটাগরি',
  allCategories: 'সকল প্রোডাক্ট',
  sortDefault: 'ডিফল্ট',
  sortLowHigh: 'দাম: কম → বেশি',
  sortHighLow: 'দাম: বেশি → কম',
  twoColGrid: '২ কলাম',
  fourColGrid: '৪ কলাম',
  lowLabel: 'কম দাম',
  highLabel: 'বেশি দাম',
  freeDelivery: 'ফ্রি ডেলিভারি',
  addToCart: 'কার্টে যোগ',
  orderNow: 'অর্ডার',
  buyNow: 'এখনই কিনুন',
  addedToCart: 'কার্টে যোগ হয়েছে',
  featuredTitle: 'বাছাইকৃত পণ্যসমূহ',
  allProductsTitle: 'সকল পণ্য',
  productsCount: 'টি পণ্য',
  noProductsFound: 'এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি।',
  home: 'হোম',
  checkout: 'চেকআউট',
  shippingInfo: 'ডেলিভারি তথ্য',
  fullName: 'পূর্ণ নাম *',
  phoneNumber: 'মোবাইল নম্বর *',
  city: 'শহর (বিভাগ) *',
  zone: 'থানা / উপজেলা *',
  area: 'এলাকা (পৌরসভা / ওয়ার্ড)',
  fullHomeAddress: 'পূর্ণ ঠিকানা *',
  paymentMethod: 'পেমেন্ট মেথড',
  cashOnDelivery: 'ক্যাশ অন ডেলিভারি',
  digitalPayment: 'ডিজিটাল পেমেন্ট (বিকাশ/নগদ)',
  deliveryMethod: 'ডেলিভারি মেথড',
  standardDelivery: 'স্ট্যান্ডার্ড (৪৮-৭২ ঘণ্টায় ডেলিভারি)',
  orderSummary: 'অর্ডার সামারি',
  subtotal: 'উপমোট',
  shippingFee: 'ডেলিভারি চার্জ',
  discount: 'ডিসকাউন্ট',
  total: 'সর্বমোট',
  editCart: 'কার্ট পরিবর্তন',
  completeOrder: 'অর্ডার সম্পন্ন করুন',
  freeDeliveryApplied: 'ফ্রি ডেলিভারি প্রযোজ্য!',
  freeDeliveryHintPrefix: 'আরো ৳ ',
  freeDeliveryHintSuffix: ' টাকার পণ্য যোগ করলেই ফ্রি ডেলিভারি!',
  orderPlacedTitle: 'অর্ডার সফলভাবে সম্পন্ন হয়েছে!',
  orderPlacedSubtitle: 'আপনার অর্ডারটি সফলভাবে গৃহীত হয়েছে।',
  orderNumber: 'অর্ডার নম্বর',
  viewOrderDetails: 'অর্ডার বিস্তারিত দেখুন',
  continueShopping: 'কেনাকাটা চালিয়ে যান',
  printOrder: 'প্রিন্ট করুন',
  sendViaWhatsApp: 'WhatsApp-এ অর্ডার পাঠান',
  deliveryTimeline: 'ডেলিভারি টাইমলাইন',
  orderItems: 'অর্ডারকৃত পণ্যসমূহ',
  deliveryAddress: 'ডেলিভারি ঠিকানা',
  verifyYourself: 'নিজেকে যাচাই করুন',
  verifySubtitle: 'আপনার মোবাইল নম্বর দিয়ে অর্ডারের বর্তমান অবস্থা জানুন',
  verifyPhoneLabel: 'আপনার মোবাইল নম্বর (বাংলাদেশ +৮৮)',
  verifyNoOrders: 'এই মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি।',
  verifyNoOrdersHint: 'অর্ডার করার সময় ব্যবহৃত ১১ ডিজিটের নম্বরটি চেক করুন।',
  checkOrders: 'অর্ডার খুঁজুন',
  checkingOrders: 'খুঁজে দেখা হচ্ছে...',
  trustAuthenticTitle: '১০০% আসল পণ্য',
  trustAuthenticDesc: 'প্রতিটি পণ্য যাচাইকৃত ও মানসম্মত।',
  trustPackagingTitle: 'নিরাপদ প্যাকেজিং',
  trustPackagingDesc: 'সুরক্ষিত প্যাকেজিংয়ে দ্রুত ডেলিভারি।',
  trustDeliveryTitle: 'সারা দেশে দ্রুত ডেলিভারি',
  trustDeliveryDesc: 'সারা বাংলাদেশে ৪৮–৭২ ঘণ্টায় হোম ডেলিভারি।',
  shoppingCart: 'শপিং কার্ট',
  cartEmpty: 'আপনার কার্ট খালি রয়েছে',
  cartEmptyHint: 'পছন্দের পণ্য বেছে নিয়ে কার্টে যোগ করুন।',
  proceedToCheckout: 'চেকআউটে যান',
  quantity: 'পরিমাণ',
  description: 'বিবরণ',
  clear: 'মুছুন',
  scanToVisit: 'স্ক্যান করে ভিজিট করুন',
  adminPanel: 'অ্যাডমিন প্যানেল',
  adminLogin: 'অ্যাডমিন লগইন',
  offSuffix: 'ছাড়',
  itemsCount: 'টি পণ্য',
  allPrefix: 'সব',
  savedNotice: 'আমাদের প্রতিনিধি শীঘ্রই আপনার সাথে যোগাযোগ করবেন।',
  offlineNotice: 'ইন্টারনেট সংযোগ দুর্বল থাকায় অর্ডারটি এই ডিভাইসে সংরক্ষণ করা হয়েছে।',
  addedToast: 'কার্টে যোগ হয়েছে!',
  close: 'বন্ধ করুন',
  cancel: 'বাতিল',
  search: 'খুঁজুন',
  cart: 'কার্ট',
  language: 'ভাষা',
  verifyModalTitle: 'নিজেকে যাচাই করুন',
  verifyModalSubtitle: 'আপনার মোবাইল নম্বর দিয়ে অর্ডারের বর্তমান অবস্থা জানুন',
  trackOrderBtn: 'অর্ডার ট্র্যাক করুন',
  officialWarranty: 'অফিশিয়াল ওয়ারেন্টি',
  topReviewedTitle: 'সর্বাধিক রিভিউকৃত পণ্য',
  welcomeGuest: 'স্বাগতম, অতিথি',
  welcomePrefix: 'স্বাগতম,',
  categoriesMenu: 'ক্যাটাগরি',
  accountSection: 'অ্যাকাউন্ট',
  othersSection: 'অন্যান্য',
  profile: 'প্রোফাইল',
  dashboard: 'ড্যাশবোর্ড',
  myOrders: 'আমার অর্ডারসমূহ',
  myWishlist: 'আমার উইশলিস্ট',
  contactUs: 'যোগাযোগ করুন',
  loginCreateAccount: 'লগইন / অ্যাকাউন্ট খুলুন',
  login: 'লগইন',
  createAccount: 'অ্যাকাউন্ট খুলুন',
  logout: 'লগআউট',
  shareProduct: 'পণ্য শেয়ার করুন',
  copyLink: 'লিংক কপি করুন',
  linkCopied: 'লিংক কপি হয়েছে!',
  shareOnWhatsApp: 'WhatsApp-এ শেয়ার',
  shareOnFacebook: 'Facebook-এ শেয়ার',
  shareOnMessenger: 'Messenger-এ শেয়ার',
  customerReviews: 'ক্রেতাদের রিভিউ',
  noReviewsYet: 'এখনো কোনো রিভিউ দেওয়া হয়নি।',
  writeReview: 'রিভিউ লিখুন',
  submitReview: 'রিভিউ জমা দিন',
  reviewSubmitted: 'আপনার রিভিউ সফলভাবে জমা হয়েছে!',
  ratingLabel: 'রেটিং দিন',
  reviewCommentPlaceholder: 'পণ্যটি কেমন লেগেছে সংক্ষেপে লিখুন...',
  uploadReviewPhotos: 'পণ্যের আসল ছবি যোগ করুন (সর্বোচ্চ ৩টি, প্রতিটি <২০০KB)',
  verifiedPurchase: 'ভেরিফায়েড ক্রেতা',
  wishlistEmpty: 'আপনার উইশলিস্ট খালি',
  wishlistEmptyHint: 'পছন্দের পণ্যের হার্ট আইকনে ট্যাপ করে সেভ করে রাখুন।',
  noPastOrders: 'আপনার এখনো কোনো অর্ডার নেই',
  noPastOrdersHint: 'অর্ডার করার পর এখানে সব অর্ডার ও রিভিউ অপশন দেখতে পাবেন।',
  phoneOrEmail: 'মোবাইল নম্বর অথবা জিমেইল',
  password: 'পাসওয়ার্ড',
  confirmPassword: 'পাসওয়ার্ড নিশ্চিত করুন',
  mobileOptionalNote: 'মোবাইল নম্বর (অথবা নিচে জিমেইল দিন)',
  emailOptionalNote: 'জিমেইল ঠিকানা (অথবা উপরে মোবাইল দিন)',
  saveProfile: 'প্রোফাইল সেভ করুন',
  profileUpdated: 'প্রোফাইল আপডেট হয়েছে!',
  totalOrdersLabel: 'মোট অর্ডার',
  totalSpentLabel: 'মোট খরচ',
  wishlistCountLabel: 'উইশলিস্ট',
  accountBtn: 'অ্যাকাউন্ট',
  menu: 'মেনু',
  emailOrOtherAddress: 'ইমেইল / অন্যান্য ঠিকানা (ঐচ্ছিক)',
  followUs: 'আমাদের ফলো করুন',
  hurryUpSalesEndsIn: 'তাড়াতাড়ি করুন! অফার শেষ হতে বাকি',
  leftLabel: '',
  socialFollowDiscountLabel: 'সোশ্যাল ফলো ডিসকাউন্ট',
  voucherDiscountLabel: 'ভাউচার ডিসকাউন্ট',
  timedDiscountTitle: 'টাইমড ডিসকাউন্ট / ফ্ল্যাশ সেল',
  notifications: 'অর্ডার নোটিফিকেশন',
  noNewOrders: 'কোনো নতুন অর্ডার নেই',
  newOrderReceivedFrom: 'নতুন অর্ডার এসেছে:',
  confirmOrder: 'অর্ডার কনফার্ম',
  processingPackaging: 'প্রসেসিং / প্যাকেজিং',
  outForDelivery: 'ডেলিভারির পথে',
  delivered: 'ডেলিভার্ড',
  cancelOrder: 'বাতিল করুন',
  markAsRead: 'পঠিত হিসেবে চিহ্নিত',
  printVoucher: 'ভাউচার প্রিন্ট',
  sendToPathao: 'পাঠাও-তে পাঠান',
};

const EN: Translations = {
  back: 'Back',
  searchPlaceholder: 'Search products or categories...',
  searchNoResults: 'No matching products found',
  filterCategory: 'Categories',
  allCategories: 'All Products',
  sortDefault: 'Featured',
  sortLowHigh: 'Price: Low to High',
  sortHighLow: 'Price: High to Low',
  twoColGrid: '2 Col',
  fourColGrid: '4 Col',
  lowLabel: 'Low',
  highLabel: 'High',
  freeDelivery: 'Free Delivery',
  addToCart: 'Add to Cart',
  orderNow: 'Order',
  buyNow: 'Buy Now',
  addedToCart: 'Added to Cart',
  featuredTitle: 'Featured Products',
  allProductsTitle: 'All Products',
  productsCount: 'products',
  noProductsFound: 'No products found in this category.',
  home: 'Home',
  checkout: 'Checkout',
  shippingInfo: 'Shipping Information',
  fullName: 'Full Name *',
  phoneNumber: 'Phone Number *',
  city: 'City (Division) *',
  zone: 'Thana *',
  area: 'Area (Paurashava / Municipality)',
  fullHomeAddress: 'Full Home Address *',
  paymentMethod: 'Payment Method',
  cashOnDelivery: 'Cash On Delivery',
  digitalPayment: 'Digital Payment (bKash/Nagad)',
  deliveryMethod: 'Delivery Method',
  standardDelivery: 'Standard (Delivery within 48-72 hours)',
  orderSummary: 'Order Summary',
  subtotal: 'Subtotal',
  shippingFee: 'Shipping Fee',
  discount: 'Discount',
  total: 'Total',
  editCart: 'Edit Cart',
  completeOrder: 'Complete Order',
  freeDeliveryApplied: 'Free Delivery Applied!',
  freeDeliveryHintPrefix: 'Add ৳ ',
  freeDeliveryHintSuffix: ' more to unlock Free Delivery!',
  orderPlacedTitle: 'Order Placed Successfully!',
  orderPlacedSubtitle: 'Thank you! Your order has been received successfully.',
  orderNumber: 'Order Number',
  viewOrderDetails: 'View Order Details',
  continueShopping: 'Continue Shopping',
  printOrder: 'Print Order',
  sendViaWhatsApp: 'Send Order via WhatsApp',
  deliveryTimeline: 'Delivery Timeline',
  orderItems: 'Order Items',
  deliveryAddress: 'Delivery Address',
  verifyYourself: 'Verify Yourself',
  verifySubtitle: 'Enter your mobile number to check your live order status',
  verifyPhoneLabel: 'Your Mobile Number (Bangladesh +88)',
  verifyNoOrders: 'No orders found for this mobile number.',
  verifyNoOrdersHint: 'Please double-check the 11-digit number used during checkout.',
  checkOrders: 'Track Order',
  checkingOrders: 'Searching...',
  trustAuthenticTitle: '100% Authentic Products',
  trustAuthenticDesc: 'Quality checked before dispatch.',
  trustPackagingTitle: 'Safe & Secure Packaging',
  trustPackagingDesc: 'Tamper-safe parcel wrapping.',
  trustDeliveryTitle: 'Fast Delivery Across BD',
  trustDeliveryDesc: 'Doorstep delivery within 48-72 hours.',
  shoppingCart: 'Shopping Cart',
  cartEmpty: 'Your cart is empty',
  cartEmptyHint: 'Browse products and add your favorites to the cart.',
  proceedToCheckout: 'Proceed to Checkout',
  quantity: 'Quantity',
  description: 'Description',
  clear: 'Clear',
  scanToVisit: 'Scan to Visit',
  adminPanel: 'Admin Panel',
  adminLogin: 'Admin Login',
  offSuffix: 'OFF',
  itemsCount: 'item(s)',
  allPrefix: 'All',
  savedNotice: 'Our representative will contact you shortly.',
  offlineNotice: 'Weak connection — your order has been saved on this device.',
  addedToast: 'added to cart!',
  close: 'Close',
  cancel: 'Cancel',
  search: 'Search',
  cart: 'Cart',
  language: 'Language',
  verifyModalTitle: 'Verify Yourself',
  verifyModalSubtitle: 'Enter your mobile number to check your live order status',
  trackOrderBtn: 'Track Order',
  officialWarranty: 'Official Warranty',
  topReviewedTitle: 'Top Reviewed',
  welcomeGuest: 'Welcome, Guest',
  welcomePrefix: 'Welcome,',
  categoriesMenu: 'Categories',
  accountSection: 'Account',
  othersSection: 'Others',
  profile: 'Profile',
  dashboard: 'Dashboard',
  myOrders: 'My Orders',
  myWishlist: 'My Wishlist',
  contactUs: 'Contact Us',
  loginCreateAccount: 'Login / Create Account',
  login: 'Login',
  createAccount: 'Create Account',
  logout: 'Logout',
  shareProduct: 'Share Product',
  copyLink: 'Copy Link',
  linkCopied: 'Link copied!',
  shareOnWhatsApp: 'Share on WhatsApp',
  shareOnFacebook: 'Share on Facebook',
  shareOnMessenger: 'Share on Messenger',
  customerReviews: 'Customer Reviews',
  noReviewsYet: 'No reviews yet.',
  writeReview: 'Write Review',
  submitReview: 'Submit Review',
  reviewSubmitted: 'Your review has been submitted!',
  ratingLabel: 'Your Rating',
  reviewCommentPlaceholder: 'Share a short review about this product...',
  uploadReviewPhotos: 'Upload product photos (max 3, under 200KB each)',
  verifiedPurchase: 'Verified Purchase',
  wishlistEmpty: 'Your wishlist is empty',
  wishlistEmptyHint: 'Tap the heart icon on any product to save it here.',
  noPastOrders: 'No orders found yet',
  noPastOrdersHint: 'Once you place an order, you can track and review purchased products here.',
  phoneOrEmail: 'Mobile Number or Gmail',
  password: 'Password',
  confirmPassword: 'Confirm Password',
  mobileOptionalNote: 'Mobile Number (or provide Gmail below)',
  emailOptionalNote: 'Gmail Address (or provide Mobile above)',
  saveProfile: 'Save Profile',
  profileUpdated: 'Profile updated!',
  totalOrdersLabel: 'Total Orders',
  totalSpentLabel: 'Total Spent',
  wishlistCountLabel: 'Wishlist',
  accountBtn: 'Account',
  menu: 'Menu',
  emailOrOtherAddress: 'Email / Other Address (Optional)',
  followUs: 'Follow Us',
  hurryUpSalesEndsIn: 'Hurry Up! Sales Ends In',
  leftLabel: 'Left',
  socialFollowDiscountLabel: 'Social Follow Discount',
  voucherDiscountLabel: 'Voucher Discount',
  timedDiscountTitle: 'Timed Discount / Flash Sale',
  notifications: 'Order Notifications',
  noNewOrders: 'No new orders yet',
  newOrderReceivedFrom: 'New order received from',
  confirmOrder: 'Confirm Order',
  processingPackaging: 'Processing / Packaging',
  outForDelivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelOrder: 'Cancel',
  markAsRead: 'Mark Read',
  printVoucher: 'Print Voucher',
  sendToPathao: 'Send to Pathao',
};

export function getTranslations(lang: AppLanguage): Translations {
  return lang === 'bn' ? BN : EN;
}
