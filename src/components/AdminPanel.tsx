import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BadgePercent,
  Ban,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronsUp,
  Clock,
  Code2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderTree,
  Home,
  ImagePlus,
  LayoutDashboard,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Package,
  Palette,
  Percent,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  User,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { GOOGLE_APPS_SCRIPT_CODE, MAX_HIGHLIGHTED_PRODUCTS } from '../constants';
import {
  FraudBlacklistEntry,
  FraudLookupResult,
  Order,
  Product,
  ProductReview,
  ProductVariantGroup,
  StoreSettings,
  SubCategoriesMap,
  VariantPreset,
  Voucher,
} from '../types';
import {
  MAX_IMAGE_BYTES,
  PathaoServerStatus,
  apiFraudLookup,
  apiGetEmailStatus,
  apiGetFraudSettings,
  apiGetPathaoStatus,
  apiSaveEmailConfig,
  apiSaveFraudSettings,
  apiSendTestEmail,
  formatCleanPaymentText,
  getProductPricing,
  isAlreadyDispatchedOrDone,
  isInitialPendingStatus,
  isOrderSoundEnabled,
  isValidHttpImageUrl,
  localISO,
  normalizeBdPhone,
  normalizeCustomerIdentifier,
  normalizeHighlightedProductIds,
  normalizeImageUrlInput,
  orderDateKey,
  parseImageUrlsInput,
  playNewOrderChime,
  readImageUnder200KB,
  sanitizeHttpUrl,
  setOrderSoundEnabled,
  summarizeSoldItems,
  toEnDigits,
  uploadProductImageUnder200KB,
} from '../utils/helpers';
import {
  printAllVouchers,
  printBatch4In1Sheet,
  printBatchThermalLabels,
  printDailySummary,
  printSingleThermalLabel,
  printSingleVoucher,
} from '../utils/print';
import {
  apiAdminGetAffiliates,
  apiPatchProductStatus,
  apiUpdateOrderSubStatus,
} from '../utils/apiExtended';
import {
  AdminDashboardMultiIcon,
  BannerMultiIcon,
  CategoryMultiIcon,
  CouponMultiIcon,
  DailyOrdersMultiIcon,
  DeliveryMultiIcon,
  FraudShieldMultiIcon,
  GmailMultiIcon,
  HighlightPriorityMultiIcon,
  ImageLinkMultiIcon,
  OrdersMultiIcon,
  PaletteMultiIcon,
  PasswordKeyMultiIcon,
  ProductMultiIcon,
  QrFooterMultiIcon,
  ScriptMultiIcon,
  SubCategoryMultiIcon,
  UserSetupMultiIcon,
  VariantMultiIcon,
} from './AdminColorIcons';
import { VariantEditor } from './VariantEditor';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';
import { AdminPathaoSettings } from './AdminPathaoSettings';
import { AdminProductForm } from './AdminProductForm';
import { AdminReviewsTab } from './AdminReviewsTab';
import { AdminPromoBannersSection } from './AdminPromoBannersSection';
import {
  AdminAffiliateManager,
  AdminCategoryIconsManager,
  AdminChatSettingsCard,
  AdminDeliveryChargesCard,
  AdminMessagesHub,
} from './AdminSellerModules';
import { PWAInstallButton } from './PWAInstallButton';

type AdminTab =
  | 'dashboard'
  | 'analytics'
  | 'orders'
  | 'pathao_settings'
  | 'announcement'
  | 'settings'
  | 'gmail_settings'
  | 'fraud_checker'
  | 'delivery'
  | 'catalog'
  | 'products'
  | 'image_link'
  | 'variants'
  | 'highlight'
  | 'promo_manage'
  | 'cat_manage'
  | 'cat_icons'
  | 'affiliates'
  | 'messages'
  | 'chat_settings'
  | 'tools'
  | 'me'
  | 'reviews'
  | 'google_trends'
  | null;

interface AdminPanelProps {
  isOpen: boolean;
  adminToken: string;
  settings: StoreSettings;
  products: Product[];
  orders: Order[];
  fraudBlacklist: FraudBlacklistEntry[];
  vouchers: Voucher[];
  categories: string[];
  subCategories: SubCategoriesMap;
  variantPresets: VariantPreset[];
  newOrderIds: Set<string>;
  showAllProducts: boolean;
  cloudConnected: boolean;
  isConnectingCloud: boolean;
  onConnectCloud: () => Promise<boolean>;
  onToggleAllProducts: () => void;
  onPreviewStore?: () => void;
  onClearNewOrders: () => void;
  onMarkOrderRead?: (orderId: string) => void;
  onLogout: () => void;
  onSaveSettings: (
    next: StoreSettings,
    options?: { promptCloud?: boolean; successToast?: string }
  ) => Promise<boolean>;
  onChangePassword: (currentPw: string, newPw: string) => Promise<boolean>;
  onRefreshOrders: (manual: boolean) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onUpdateOrderStatus: (
    orderId: string,
    status: string,
    meta?: { cancelReason?: string; cancelledBy?: string }
  ) => Promise<void>;
  onSendOrderToPathao: (
    order: Order
  ) => Promise<{ ok: boolean; consignmentId?: string; error?: string }>;
  onToggleFraudBlacklist: (
    identifier: string,
    shouldBlacklist: boolean,
    note?: string
  ) => Promise<boolean>;
  onSaveProduct: (product: Product, isEdit: boolean) => Promise<boolean>;
  onDeleteProduct: (id: number) => Promise<void>;
  onSaveVouchers: (next: Voucher[]) => Promise<void>;
  onAddCategory: (name: string) => Promise<boolean>;
  onEditCategory: (oldName: string, newName: string) => Promise<boolean>;
  onDeleteCategory: (name: string) => Promise<void>;
  onSaveSubCategories: (next: SubCategoriesMap) => Promise<void>;
  onSaveVariantPresets: (next: VariantPreset[]) => Promise<void>;
  reviews: ProductReview[];
  onReviewsChanged: (nextReviews: ProductReview[], updatedProduct?: Product) => void;
  onToast: (msg: string) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  adminToken,
  settings,
  products,
  orders,
  fraudBlacklist,
  vouchers,
  categories,
  subCategories,
  variantPresets,
  newOrderIds,
  showAllProducts,
  cloudConnected,
  isConnectingCloud,
  onConnectCloud,
  onToggleAllProducts,
  onPreviewStore,
  onClearNewOrders,
  onMarkOrderRead,
  onLogout,
  onSaveSettings,
  onChangePassword,
  onRefreshOrders,
  onDeleteOrder,
  onUpdateOrderStatus,
  onSendOrderToPathao,
  onToggleFraudBlacklist,
  onSaveProduct,
  onDeleteProduct,
  onSaveVouchers,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onSaveSubCategories,
  onSaveVariantPresets,
  reviews,
  onReviewsChanged,
  onToast,
}) => {
  // Collapsible Order & Daily Order states — default view is Dashboard with sidebar drawer
  const [isCustomerOrdersOpen, setIsCustomerOrdersOpen] = useState(true);
  const [isDailyOrdersOpen, setIsDailyOrdersOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [tabHistory, setTabHistory] = useState<Exclude<AdminTab, null>[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [productFormMode, setProductFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingProductRecord, setEditingProductRecord] = useState<Product | null>(null);
  const [discountModalProduct, setDiscountModalProduct] = useState<Product | null>(null);
  const [discountModalPercent, setDiscountModalPercent] = useState('');
  const [discountModalDays, setDiscountModalDays] = useState('2');
  const [discountModalHours, setDiscountModalHours] = useState('0');
  const [discountModalEndDateTime, setDiscountModalEndDateTime] = useState('');
  const [isSavingDiscountModal, setIsSavingDiscountModal] = useState(false);
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);
  const [isSavingHeroBanner, setIsSavingHeroBanner] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isOrderSoundEnabled());
  const [selectedOrderForModal, setSelectedOrderForModal] = useState<Order | null>(null);
  const [adminProductCategory, setAdminProductCategory] = useState<string>('all');
  const [adminProductSearch, setAdminProductSearch] = useState<string>('');
  const [isSavingSocialSettings, setIsSavingSocialSettings] = useState(false);
  const [openSettingsCard, setOpenSettingsCard] = useState<string | null>(null);
  const [isSavingShopInfo, setIsSavingShopInfo] = useState(false);
  const [isSavingScriptUrl, setIsSavingScriptUrl] = useState(false);
  const [isSavingGmailRecipient, setIsSavingGmailRecipient] = useState(false);

  const [dateFilter, setDateFilter] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [salesTrendMode, setSalesTrendMode] = useState<'daily' | 'monthly'>('daily');
  const [orderSubStatusFilter, setOrderSubStatusFilter] = useState<'all' | 'to_pack' | 'to_arrange_shipment' | 'to_handover'>('all');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [productStatusTab, setProductStatusTab] = useState<'active' | 'inactive' | 'oos' | 'free_delivery' | 'deleted'>('active');
  const [homeFilterTab, setHomeFilterTab] = useState<'all' | 'home_only'>('all');
  const [trendsQuery, setTrendsQuery] = useState('');
  const [actionSheetProduct, setActionSheetProduct] = useState<Product | null>(null);
  const [pendingWithdrawalsCount, setPendingWithdrawalsCount] = useState(0);

  // Pathao Courier booking UI state per order
  const [sendingPathaoOrderId, setSendingPathaoOrderId] = useState<string | null>(null);
  const [pathaoOrderErrors, setPathaoOrderErrors] = useState<Record<string, string>>({});

  // Permanent delete confirmation modal state
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);

  // Settings & Gmail Form State
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [isSavingGmailOnly, setIsSavingGmailOnly] = useState(false);
  const [testEmailFeedback, setTestEmailFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [isSavingStoreSettings, setIsSavingStoreSettings] = useState(false);
  const [pathaoServerStatus, setPathaoServerStatus] = useState<PathaoServerStatus | null>(null);
  const [gmailSenderInput, setGmailSenderInput] = useState('');
  const [gmailAppPasswordInput, setGmailAppPasswordInput] = useState('');
  const [emailServerStatus, setEmailServerStatus] = useState<{
    configured: boolean;
    gmailUser?: string;
    gmailUserMasked: string;
    hasGmailUser?: boolean;
    invalidGmailUser?: boolean;
    recipientEmail: string;
    hasAppPassword: boolean;
    source?: 'database' | 'env' | 'none';
  } | null>(null);

  // Customer Fraud Checker State
  const [fraudQuery, setFraudQuery] = useState('');
  const [fraudBlacklistNote, setFraudBlacklistNote] = useState('');
  const [isTogglingBlacklist, setIsTogglingBlacklist] = useState(false);
  const [fraudApiUrl, setFraudApiUrl] = useState('');
  const [fraudApiKeyInput, setFraudApiKeyInput] = useState('');
  const [fraudHasApiKey, setFraudHasApiKey] = useState(false);
  const [savingFraudApi, setSavingFraudApi] = useState(false);
  const [fraudAutoCheck, setFraudAutoCheck] = useState(settings.fraudAutoCheckEnabled !== false);
  const [fraudBlockBl, setFraudBlockBl] = useState(Boolean(settings.fraudBlockBlacklisted));
  const [fraudLookupLoading, setFraudLookupLoading] = useState(false);
  const [fraudLookupResult, setFraudLookupResult] = useState<FraudLookupResult | null>(null);
  const [fraudLookupError, setFraudLookupError] = useState('');

  // Order Cancellation Reason Modal State
  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [cancelReasonText, setCancelReasonText] = useState('');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

  useEffect(() => {
    setFraudAutoCheck(settings.fraudAutoCheckEnabled !== false);
    setFraudBlockBl(Boolean(settings.fraudBlockBlacklisted));
  }, [settings.fraudAutoCheckEnabled, settings.fraudBlockBlacklisted]);

  useEffect(() => {
    if (activeTab === 'fraud_checker' && adminToken) {
      void apiGetFraudSettings(adminToken).then((res) => {
        if (res.ok) {
          setFraudApiUrl(res.apiUrl || '');
          setFraudHasApiKey(Boolean(res.hasApiKey));
        }
      });
    }
  }, [activeTab, adminToken]);

  // Password Change State (strictly masked, no show option)
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');

  // Catalog (Header/Banner/Footer) Form State
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [footerFile, setFooterFile] = useState<File | null>(null);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [logoUrlInput, setLogoUrlInput] = useState(
    /^https?:\/\//i.test(settings.shopLogo || '') ? settings.shopLogo : ''
  );
  const [bannerUrlInput, setBannerUrlInput] = useState(
    /^https?:\/\//i.test(settings.bannerImage || '') ? settings.bannerImage : ''
  );
  const [footerUrlInput, setFooterUrlInput] = useState(
    /^https?:\/\//i.test(settings.footerImage || '') ? settings.footerImage : ''
  );
  const [qrUrlInput, setQrUrlInput] = useState(
    /^https?:\/\//i.test(settings.qrImage || '') ? settings.qrImage : ''
  );
  const [rmLogo, setRmLogo] = useState(false);
  const [rmBanner, setRmBanner] = useState(false);
  const [rmFooter, setRmFooter] = useState(false);
  const [rmQr, setRmQr] = useState(false);

  // Product Form State
  const [editProdId, setEditProdId] = useState<number>(0);
  const [prodTitle, setProdTitle] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState(categories[0] || '');
  const [prodSubCategory, setProdSubCategory] = useState('');
  const [prodEmoji, setProdEmoji] = useState('🎁');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodImageUrlInput, setProdImageUrlInput] = useState('');
  const [prodVariants, setProdVariants] = useState<ProductVariantGroup[]>([]);
  const [photoUploadError, setPhotoUploadError] = useState('');
  const [productSuccessMsg, setProductSuccessMsg] = useState('');
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [showAdminProdList, setShowAdminProdList] = useState(false);

  // Variant Settings Tab State
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetOptions, setNewPresetOptions] = useState('');
  const [selectedVariantProductId, setSelectedVariantProductId] = useState<number>(
    products[0]?.id || 0
  );
  const [quickProdVariants, setQuickProdVariants] = useState<ProductVariantGroup[]>([]);
  const [isSavingQuickVariants, setIsSavingQuickVariants] = useState(false);

  // Highlight Product Setting State
  const [highlightDraftIds, setHighlightDraftIds] = useState<number[]>(() =>
    normalizeHighlightedProductIds(settings.highlightedProductIds)
  );
  const [highlightSearch, setHighlightSearch] = useState('');
  const [isSavingHighlight, setIsSavingHighlight] = useState(false);
  const [highlightSuccessMsg, setHighlightSuccessMsg] = useState('');
  const highlightSyncPendingRef = useRef(0);

  // Quick Image Upload Link Tab State
  const [imageLinkProdId, setImageLinkProdId] = useState<number>(products[0]?.id || 0);
  const [imageLinkDraftUrls, setImageLinkDraftUrls] = useState<string[]>(products[0]?.images || []);
  const [imageLinkUrlInput, setImageLinkUrlInput] = useState('');
  const [imageLinkError, setImageLinkError] = useState('');
  const [imageLinkSuccessMsg, setImageLinkSuccessMsg] = useState('');
  const [isUploadingQuickImage, setIsUploadingQuickImage] = useState(false);
  const [isSavingImageLink, setIsSavingImageLink] = useState(false);

  // Coupon Form State
  const [newVoucherCode, setNewVoucherCode] = useState('');
  const [newVoucherType, setNewVoucherType] = useState<'percentage' | 'fixed'>('percentage');
  const [newVoucherValue, setNewVoucherValue] = useState('');
  const [newVoucherDesc, setNewVoucherDesc] = useState('');

  // Category & Subcategory Management State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(null);
  const [editingCategoryDraft, setEditingCategoryDraft] = useState('');
  const [selectedMainCat, setSelectedMainCat] = useState(categories[0] || '');
  const [newSubCatName, setNewSubCatName] = useState('');

  const settingsHighlightKey = normalizeHighlightedProductIds(
    settings.highlightedProductIds
  ).join(',');

  useEffect(() => {
    setSettingsDraft(settings);
    setLogoUrlInput(/^https?:\/\//i.test(settings.shopLogo || '') ? settings.shopLogo : '');
    setBannerUrlInput(/^https?:\/\//i.test(settings.bannerImage || '') ? settings.bannerImage : '');
    setFooterUrlInput(/^https?:\/\//i.test(settings.footerImage || '') ? settings.footerImage : '');
    setQrUrlInput(/^https?:\/\//i.test(settings.qrImage || '') ? settings.qrImage : '');
  }, [settings]);

  useEffect(() => {
    if (highlightSyncPendingRef.current > 0 || isSavingHighlight) return;
    setHighlightDraftIds(normalizeHighlightedProductIds(settings.highlightedProductIds));
  }, [settingsHighlightKey, isSavingHighlight]);

  // Reset collapsible states whenever AdminPanel is closed/logged out
  useEffect(() => {
    if (!isOpen) {
      setIsCustomerOrdersOpen(true);
      setIsDailyOrdersOpen(false);
      setActiveTab('dashboard');
      setIsSidebarOpen(false);
      setProductFormMode(null);
      setEditingProductRecord(null);
      setShowAdminProdList(false);
      setOrderToDelete(null);
      setProductToDelete(null);
      setCategoryToDelete(null);
    }
  }, [isOpen]);

  // Automatically detect server-side Gmail SMTP & Pathao Courier environment readiness
  useEffect(() => {
    if (!isOpen || !adminToken) return;
    let active = true;
    void apiGetEmailStatus(adminToken).then((st) => {
      if (active && st && st.ok) {
        setEmailServerStatus(st);
        if (st.gmailUser) setGmailSenderInput((prev) => prev || st.gmailUser || '');
      }
    });
    void apiGetPathaoStatus(adminToken).then((pst) => {
      if (active && pst && pst.ok) setPathaoServerStatus(pst);
    });
    void apiAdminGetAffiliates(adminToken).then((affRes) => {
      if (active && affRes?.ok) {
        const pending = (affRes.withdrawals || []).filter((w) => w.status === 'Pending').length;
        setPendingWithdrawalsCount(pending);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, adminToken]);

  // Keep selectedMainCat, prodCategory, and selectedVariantProductId valid
  useEffect(() => {
    if (categories.length > 0 && !categories.includes(selectedMainCat)) {
      setSelectedMainCat(categories[0]);
    }
    if (!editProdId && categories.length > 0 && !prodCategory) {
      setProdCategory(categories[0]);
    }
    if (products.length > 0 && !products.some((p) => p.id === selectedVariantProductId)) {
      setSelectedVariantProductId(products[0].id);
      setQuickProdVariants(
        products[0].variants
          ? products[0].variants.map((g) => ({
              name: g.name,
              options: g.options.map((o) => ({
                ...o,
                ...(o.images ? { images: [...o.images] } : {}),
              })),
            }))
          : []
      );
    }
    if (products.length > 0 && !products.some((p) => p.id === imageLinkProdId)) {
      setImageLinkProdId(products[0].id);
      setImageLinkDraftUrls([...(products[0].images || [])]);
    }
  }, [
    categories,
    selectedMainCat,
    editProdId,
    prodCategory,
    products,
    selectedVariantProductId,
    imageLinkProdId,
  ]);

  if (!isOpen) return null;

  const isOrderCancelledOrReturned = (statusRaw?: string) => {
    const s = String(statusRaw || '').trim().toLowerCase();
    return [
      'cancelled',
      'canceled',
      'cancellation',
      'returned',
      'failed delivery',
      'রিটার্ন / ক্যানসেল্ড',
      'বাতিল',
    ].includes(s);
  };

  const isOrderDelivered = (statusRaw?: string) => {
    const s = String(statusRaw || '').trim().toLowerCase();
    return ['delivered', 'ডেলিভার্ড', 'সম্পন্ন'].includes(s);
  };

  const isOrderInShipment = (statusRaw?: string, consignmentId?: string) => {
    if (isOrderDelivered(statusRaw) || isOrderCancelledOrReturned(statusRaw)) return false;
    if (consignmentId) return true;
    const s = String(statusRaw || '').trim().toLowerCase();
    return ['shipment', 'shipping', 'shipped', 'in transit', 'out for delivery', 'sent to pathao'].includes(s);
  };

  const isOrderConfirmedStage = (statusRaw?: string, consignmentId?: string) => {
    if (isOrderDelivered(statusRaw) || isOrderCancelledOrReturned(statusRaw) || isOrderInShipment(statusRaw, consignmentId)) {
      return false;
    }
    const s = String(statusRaw || '').trim().toLowerCase();
    return s !== 'unpaid';
  };

  const validSalesOrders = orders.filter((o) => !isOrderCancelledOrReturned(o.status));
  const totalSales = validSalesOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const nowDate = new Date();
  const todayISO = localISO(nowDate);
  const todayOrders = orders.filter((o) => orderDateKey(o) === todayISO);
  const todaySales = validSalesOrders
    .filter((o) => orderDateKey(o) === todayISO)
    .reduce((s, o) => s + (Number(o.total) || 0), 0);

  const currentMonthKey = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`;
  const prevMonthDate = new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, 1);
  const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

  const thisMonthSales = validSalesOrders
    .filter((o) => orderDateKey(o).slice(0, 7) === currentMonthKey)
    .reduce((s, o) => s + (Number(o.total) || 0), 0);
  const lastMonthSales = validSalesOrders
    .filter((o) => orderDateKey(o).slice(0, 7) === prevMonthKey)
    .reduce((s, o) => s + (Number(o.total) || 0), 0);
  const monthGrowthPct =
    lastMonthSales > 0
      ? Math.round(((thisMonthSales - lastMonthSales) / lastMonthSales) * 100)
      : thisMonthSales > 0
        ? 100
        : 0;

  const dailyTrendPoints = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - (6 - i));
    const key = localISO(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const value = validSalesOrders
      .filter((o) => orderDateKey(o) === key)
      .reduce((s, o) => s + (Number(o.total) || 0), 0);
    return { key, label, value };
  });

  const monthlyTrendPoints = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - (5 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    const value = validSalesOrders
      .filter((o) => orderDateKey(o).slice(0, 7) === key)
      .reduce((s, o) => s + (Number(o.total) || 0), 0);
    return { key, label, value };
  });

  const activeTrendPoints = salesTrendMode === 'daily' ? dailyTrendPoints : monthlyTrendPoints;
  const maxTrendValue = Math.max(1, ...activeTrendPoints.map((pt) => pt.value));

  const filteredByDate = dateFilter ? orders.filter((o) => orderDateKey(o) === dateFilter) : orders;
  const searchLower = orderSearch.trim().toLowerCase();
  const filteredCustomerOrders = filteredByDate.filter((o) => {
    const s = String(o.status || '').toLowerCase();
    if (orderStatusFilter !== 'all') {
      if (orderStatusFilter === 'unpaid' && s !== 'unpaid') return false;
      if (
        orderStatusFilter === 'order confirmed' &&
        !isOrderConfirmedStage(o.status, o.pathaoConsignmentId)
      ) {
        return false;
      }
      if (
        orderStatusFilter === 'shipment' &&
        !isOrderInShipment(o.status, o.pathaoConsignmentId)
      ) {
        return false;
      }
      if (orderStatusFilter === 'delivered' && !isOrderDelivered(o.status)) {
        return false;
      }
      if (
        orderStatusFilter === 'cancelled' &&
        !isOrderCancelledOrReturned(o.status)
      ) {
        return false;
      }
      if (
        orderStatusFilter === 'order confirmed' &&
        orderSubStatusFilter !== 'all' &&
        (o.subStatus || 'to_pack') !== orderSubStatusFilter
      ) {
        return false;
      }
    }
    if (!searchLower) return true;
    return (
      (o.orderId || '').toLowerCase().includes(searchLower) ||
      (o.customerName || '').toLowerCase().includes(searchLower) ||
      (o.phone || '').toLowerCase().includes(searchLower) ||
      (o.address || '').toLowerCase().includes(searchLower)
    );
  });

  const dailySummaryOrders = filteredByDate;
  const dailySummaryTotal = dailySummaryOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const dailySoldSummary = summarizeSoldItems(dailySummaryOrders);

  const handleToggleCustomerOrders = () => {
    const next = !isCustomerOrdersOpen;
    setIsCustomerOrdersOpen(next);
    if (next) {
      onClearNewOrders();
    }
  };

  const handleToggleDailyOrders = () => {
    setIsDailyOrdersOpen((prev) => !prev);
  };

  const handleTabSwitch = (tab: Exclude<AdminTab, null>, pushHistory = true) => {
    if (tab === 'image_link' && activeTab !== 'image_link') {
      const targetId =
        products.some((p) => p.id === imageLinkProdId)
          ? imageLinkProdId
          : products[0]?.id || 0;
      handleSelectProductForImageLink(targetId);
    }
    if (tab === 'gmail_settings' && activeTab !== 'gmail_settings' && adminToken) {
      void apiGetEmailStatus(adminToken).then((st) => {
        if (st && st.ok) {
          setEmailServerStatus(st);
          if (st.gmailUser) setGmailSenderInput((prev) => prev || st.gmailUser || '');
        }
      });
    }
    if (tab === 'pathao_settings' && adminToken) {
      void apiGetPathaoStatus(adminToken).then((pst) => {
        if (pst && pst.ok) setPathaoServerStatus(pst);
      });
    }
    if (tab === 'orders') {
      setIsCustomerOrdersOpen(true);
      onClearNewOrders();
    }
    if (tab !== 'products') {
      setProductFormMode(null);
      setEditingProductRecord(null);
    }
    if (pushHistory && activeTab && activeTab !== tab) {
      setTabHistory((prev) => [...prev.slice(-15), activeTab]);
    }
    setActiveTab(tab);
    setIsSidebarOpen(false);
  };

  const handleGoBack = () => {
    if (activeTab === 'products' && productFormMode) {
      setProductFormMode(null);
      setEditingProductRecord(null);
      return;
    }
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      handleTabSwitch(prevTab, false);
      return;
    }
    handleTabSwitch('dashboard', false);
  };

  const toLocalDateTimeInput = (ms: number): string => {
    const d = new Date(ms);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const syncModalFromDaysHours = (daysVal: string, hoursVal: string) => {
    setDiscountModalDays(daysVal);
    setDiscountModalHours(hoursVal);
    const d = Math.max(0, Math.floor(Number(daysVal) || 0));
    const h = Math.max(0, Math.floor(Number(hoursVal) || 0));
    const totalMs = (d * 24 + h) * 3600000;
    setDiscountModalEndDateTime(totalMs > 0 ? toLocalDateTimeInput(Date.now() + totalMs) : '');
  };

  const syncModalFromDateTime = (nextVal: string) => {
    setDiscountModalEndDateTime(nextVal);
    if (!nextVal) return;
    const ms = new Date(nextVal).getTime();
    if (!Number.isFinite(ms)) return;
    const diffHours = Math.max(0, Math.ceil((ms - Date.now()) / 3600000));
    setDiscountModalDays(String(Math.floor(diffHours / 24)));
    setDiscountModalHours(String(diffHours % 24));
  };

  const openDiscountModal = (p: Product) => {
    setDiscountModalProduct(p);
    setDiscountModalPercent(
      typeof p.discountPercent === 'number' && p.discountPercent > 0
        ? String(p.discountPercent)
        : ''
    );
    const d =
      typeof p.discountDurationDays === 'number' && p.discountDurationDays >= 0
        ? p.discountDurationDays
        : 2;
    const h =
      typeof p.discountDurationHours === 'number' && p.discountDurationHours >= 0
        ? p.discountDurationHours
        : 0;
    setDiscountModalDays(String(d));
    setDiscountModalHours(String(h));
    if (typeof p.discountExpiresAt === 'number' && p.discountExpiresAt > Date.now()) {
      setDiscountModalEndDateTime(toLocalDateTimeInput(p.discountExpiresAt));
    } else {
      const totalMs = (d * 24 + h) * 3600000;
      setDiscountModalEndDateTime(totalMs > 0 ? toLocalDateTimeInput(Date.now() + totalMs) : '');
    }
  };

  const handleSaveDiscountModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountModalProduct || isSavingDiscountModal) return;
    const pct = Math.min(99, Math.max(0, Number(discountModalPercent) || 0));
    const days = Math.max(0, Math.floor(Number(discountModalDays) || 0));
    const hours = Math.max(0, Math.floor(Number(discountModalHours) || 0));
    const nowMs = Date.now();
    const pickedEndMs = discountModalEndDateTime
      ? new Date(discountModalEndDateTime).getTime()
      : NaN;
    const expiresAt =
      Number.isFinite(pickedEndMs) && pickedEndMs > nowMs
        ? pickedEndMs
        : nowMs + (days * 24 + hours) * 3600000;
    if (pct <= 0 || expiresAt <= nowMs) {
      onToast('Please enter a valid discount % (1–99) and future end date/duration.');
      return;
    }
    const totalHoursLeft = Math.max(1, Math.ceil((expiresAt - nowMs) / 3600000));
    const base = Number(discountModalProduct.price) || 0;
    const salePrice = base > 0 ? Math.max(1, Math.round(base * (1 - pct / 100))) : undefined;
    setIsSavingDiscountModal(true);
    try {
      const updated: Product = {
        ...discountModalProduct,
        timedDiscountEnabled: true,
        ...(salePrice !== undefined ? { salePrice } : {}),
        discountPercent: pct,
        discountDurationDays: Math.floor(totalHoursLeft / 24),
        discountDurationHours: totalHoursLeft % 24,
        discountStartedAt: nowMs,
        discountExpiresAt: expiresAt,
      };
      const ok = await onSaveProduct(updated, true);
      if (ok) {
        onToast(`Discount (${pct}% OFF) applied until ${new Date(expiresAt).toLocaleDateString()}!`);
        setDiscountModalProduct(null);
      }
    } finally {
      setIsSavingDiscountModal(false);
    }
  };

  const handleRemoveDiscountModal = async () => {
    if (!discountModalProduct || isSavingDiscountModal) return;
    setIsSavingDiscountModal(true);
    try {
      const updated: Product = {
        ...discountModalProduct,
        timedDiscountEnabled: false,
        salePrice: undefined,
        discountPercent: undefined,
        discountDurationDays: undefined,
        discountDurationHours: undefined,
        discountStartedAt: undefined,
        discountExpiresAt: undefined,
      };
      const ok = await onSaveProduct(updated, true);
      if (ok) {
        onToast('Product discount removed.');
        setDiscountModalProduct(null);
      }
    } finally {
      setIsSavingDiscountModal(false);
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingAnnouncement) return;
    setIsSavingAnnouncement(true);
    try {
      await onSaveSettings(
        {
          ...settings,
          announcementEnabled: settingsDraft.announcementEnabled !== false,
          announcementEn: String(settingsDraft.announcementEn || '').trim(),
          announcementBn: String(settingsDraft.announcementBn || '').trim(),
        },
        { successToast: 'Top Announcement Bar updated!' }
      );
    } finally {
      setIsSavingAnnouncement(false);
    }
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete || isDeletingOrder) return;
    setIsDeletingOrder(true);
    try {
      await onDeleteOrder(orderToDelete.orderId);
      setOrderToDelete(null);
    } finally {
      setIsDeletingOrder(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete) return;
    await onDeleteProduct(productToDelete.id);
    if (editProdId === productToDelete.id) {
      resetProductForm();
    }
    setProductToDelete(null);
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    await onDeleteCategory(categoryToDelete);
    setCategoryToDelete(null);
  };

  const handleStoreSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingStoreSettings) return;
    const rawOrderEmail = String(settingsDraft.orderEmail || '').trim();
    if (rawOrderEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawOrderEmail)) {
      onToast('সঠিক Gmail ঠিকানা লিখুন।');
      return;
    }
    const rawScriptUrl = String(settingsDraft.googleScriptUrl || '').trim();
    if (rawScriptUrl && !/^https?:\/\/.+/i.test(rawScriptUrl)) {
      onToast('Google Apps Script URL অবশ্যই https:// দিয়ে শুরু হতে হবে।');
      return;
    }
    setIsSavingStoreSettings(true);
    try {
      const clampedSocialPct = Math.min(
        50,
        Math.max(0, Number(settingsDraft.socialFollowDiscountPercent ?? 5) || 0)
      );
      const next: StoreSettings = {
        ...settings,
        shopName: settingsDraft.shopName.trim() || 'Trusted Shop',
        waNumber: toEnDigits(settingsDraft.waNumber).replace(/\D/g, ''),
        merchantNumber: toEnDigits(settingsDraft.merchantNumber).replace(/\D/g, ''),
        shopAddress: settingsDraft.shopAddress.trim(),
        shopAddressEn: (settingsDraft.shopAddressEn || '').trim() || undefined,
        shopAddressBn: (settingsDraft.shopAddressBn || '').trim() || undefined,
        siteUrl: settingsDraft.siteUrl.trim(),
        googleScriptUrl: rawScriptUrl,
        orderEmail: rawOrderEmail || 'trustedstore882@gmail.com',
        fontScale: Number(settingsDraft.fontScale) || 100,
        facebookUrl: sanitizeHttpUrl(settingsDraft.facebookUrl),
        youtubeUrl: sanitizeHttpUrl(settingsDraft.youtubeUrl),
        socialFollowDiscountEnabled: Boolean(settingsDraft.socialFollowDiscountEnabled),
        socialFollowDiscountPercent: clampedSocialPct,
        showBanner: settingsDraft.showBanner === 'no' ? 'no' : 'yes',
        announcementEnabled: settingsDraft.announcementEnabled !== false,
        announcementEn: String(settingsDraft.announcementEn || '').trim(),
        announcementBn: String(settingsDraft.announcementBn || '').trim(),
        ...(Array.isArray(settingsDraft.promoBanners)
          ? { promoBanners: settingsDraft.promoBanners }
          : {}),
      };
      await onSaveSettings(next, {
        successToast: 'সেটিংস ও Google Apps Script URL সফলভাবে সেভ ও লাইভ আপডেট হয়েছে!',
      });
    } finally {
      setIsSavingStoreSettings(false);
    }
  };

  const handleSaveSocialSettings = async () => {
    if (isSavingSocialSettings) return;
    const rawFb = String(settingsDraft.facebookUrl || '').trim();
    const rawYt = String(settingsDraft.youtubeUrl || '').trim();
    const cleanFb = rawFb ? sanitizeHttpUrl(rawFb) : '';
    const cleanYt = rawYt ? sanitizeHttpUrl(rawYt) : '';
    if (rawFb && !cleanFb) {
      onToast('Please enter a valid Facebook URL (https://facebook.com/...).');
      return;
    }
    if (rawYt && !cleanYt) {
      onToast('Please enter a valid YouTube URL (https://youtube.com/...).');
      return;
    }
    const clampedPct = Math.min(
      50,
      Math.max(0, Number(settingsDraft.socialFollowDiscountPercent ?? 5) || 0)
    );
    setIsSavingSocialSettings(true);
    try {
      const ok = await onSaveSettings(
        {
          ...settings,
          facebookUrl: cleanFb,
          youtubeUrl: cleanYt,
          socialFollowDiscountEnabled: Boolean(settingsDraft.socialFollowDiscountEnabled),
          socialFollowDiscountPercent: clampedPct,
        },
        { successToast: 'Social links & Follow Discount settings saved!' }
      );
      if (ok) {
        setSettingsDraft((prev) => ({
          ...prev,
          facebookUrl: cleanFb,
          youtubeUrl: cleanYt,
          socialFollowDiscountPercent: clampedPct,
        }));
      }
    } finally {
      setIsSavingSocialSettings(false);
    }
  };

  const handleSaveHeroBannerSettings = async () => {
    if (isSavingHeroBanner) return;
    setIsSavingHeroBanner(true);
    try {
      await onSaveSettings(
        {
          ...settings,
          showBanner: settingsDraft.showBanner === 'no' ? 'no' : 'yes',
          announcementEnabled: settingsDraft.announcementEnabled !== false,
          announcementEn: String(settingsDraft.announcementEn || '').trim(),
          announcementBn: String(settingsDraft.announcementBn || '').trim(),
          ...(Array.isArray(settingsDraft.promoBanners)
            ? { promoBanners: settingsDraft.promoBanners }
            : {}),
        },
        { successToast: 'Hero Banner & Announcement Bar updated live!' }
      );
    } finally {
      setIsSavingHeroBanner(false);
    }
  };

  const handleSaveShopInfoOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingShopInfo) return;
    setIsSavingShopInfo(true);
    try {
      await onSaveSettings(
        {
          ...settings,
          shopName: settingsDraft.shopName.trim() || 'Trusted Shop',
          waNumber: toEnDigits(settingsDraft.waNumber).replace(/\D/g, ''),
          merchantNumber: toEnDigits(settingsDraft.merchantNumber).replace(/\D/g, ''),
          shopAddress: settingsDraft.shopAddress.trim(),
          shopAddressEn: (settingsDraft.shopAddressEn || '').trim() || undefined,
          shopAddressBn: (settingsDraft.shopAddressBn || '').trim() || undefined,
          siteUrl: settingsDraft.siteUrl.trim(),
          fontScale: Number(settingsDraft.fontScale) || 100,
        },
        { successToast: 'Shop Info & Payment Numbers saved!' }
      );
    } finally {
      setIsSavingShopInfo(false);
    }
  };

  const handleSaveGmailRecipientOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingGmailRecipient) return;
    const rawOrderEmail = String(settingsDraft.orderEmail || '').trim();
    if (rawOrderEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawOrderEmail)) {
      onToast('সঠিক Gmail ঠিকানা লিখুন।');
      return;
    }
    setIsSavingGmailRecipient(true);
    try {
      await onSaveSettings(
        {
          ...settings,
          orderEmail: rawOrderEmail || 'trustedstore882@gmail.com',
        },
        { successToast: 'Gmail notification settings saved!' }
      );
    } finally {
      setIsSavingGmailRecipient(false);
    }
  };

  const handleSaveScriptUrlOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingScriptUrl) return;
    const rawScriptUrl = String(settingsDraft.googleScriptUrl || '').trim();
    if (rawScriptUrl && !/^https?:\/\/.+/i.test(rawScriptUrl)) {
      onToast('Google Apps Script URL অবশ্যই https:// দিয়ে শুরু হতে হবে।');
      return;
    }
    setIsSavingScriptUrl(true);
    try {
      await onSaveSettings(
        {
          ...settings,
          googleScriptUrl: rawScriptUrl,
        },
        { successToast: 'Google Apps Script URL saved!' }
      );
    } finally {
      setIsSavingScriptUrl(false);
    }
  };

  const handleSaveGmailOrderEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingGmailOnly) return;
    const rawOrderEmail = String(settingsDraft.orderEmail || '').trim();
    const rawSenderGmail = gmailSenderInput.trim();
    const rawAppPass = gmailAppPasswordInput.replace(/\s+/g, '');

    if (!rawOrderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawOrderEmail)) {
      onToast('সঠিক Receiver Gmail ঠিকানা লিখুন।');
      return;
    }
    if (rawSenderGmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawSenderGmail)) {
      onToast('সঠিক Sender Gmail ঠিকানা লিখুন।');
      return;
    }
    if (rawAppPass && rawAppPass.length < 8) {
      onToast('১৬-ডিজিটের সঠিক Google App Password দিন (স্পেস স্বয়ংক্রিয়ভাবে বাদ যাবে)।');
      return;
    }

    setIsSavingGmailOnly(true);
    setTestEmailFeedback(null);
    try {
      await onSaveSettings(
        {
          ...settings,
          orderEmail: rawOrderEmail,
        },
        { successToast: '' }
      );
      if (adminToken) {
        const saved = await apiSaveEmailConfig(adminToken, {
          gmailUser: rawSenderGmail || undefined,
          gmailAppPassword: rawAppPass || undefined,
          orderEmail: rawOrderEmail,
        });
        if (!saved.ok) {
          const msg =
            saved.error === 'INVALID_APP_PASSWORD'
              ? 'সঠিক ১৬-ডিজিটের Google App Password দিন।'
              : saved.error === 'INVALID_GMAIL_USER'
                ? 'সঠিক Sender Gmail ঠিকানা দিন।'
                : 'Gmail SMTP কনফিগারেশন সেভ করা যায়নি।';
          setTestEmailFeedback({ text: msg, ok: false });
          onToast(msg);
          return;
        }
        if (saved.status) {
          setEmailServerStatus(saved.status);
          if (saved.status.gmailUser) setGmailSenderInput(saved.status.gmailUser);
        }
        setGmailAppPasswordInput('');
        const msg = 'Gmail SMTP ও App Password সফলভাবে সেভ হয়েছে!';
        setTestEmailFeedback({ text: msg, ok: true });
        onToast(msg);
      }
    } finally {
      setIsSavingGmailOnly(false);
    }
  };

  const handleSendTestOrderEmail = async () => {
    if (isSendingTestEmail) return;
    const rawEmail = String(settingsDraft.orderEmail || '').trim();
    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail)) {
      onToast('আগে সঠিক Gmail ঠিকানা লিখুন।');
      return;
    }
    setIsSendingTestEmail(true);
    setTestEmailFeedback(null);
    try {
      const res = await apiSendTestEmail(adminToken, rawEmail);
      if (res.ok) {
        const msg = `${res.sentTo || rawEmail || 'Gmail'}-এ টেস্ট অর্ডার ইমেইল পাঠানো হয়েছে!`;
        setTestEmailFeedback({ text: msg, ok: true });
        onToast(msg);
      } else if (res.error === 'SMTP_NOT_CONFIGURED') {
        const msg =
          'সার্ভার এনভায়রনমেন্টে GMAIL_USER এবং GMAIL_APP_PASSWORD সেট করা নেই। Settings -> Secrets-এ সেট করে নিন।';
        setTestEmailFeedback({ text: msg, ok: false });
        onToast(msg);
      } else {
        const detail = res.error && res.error !== 'NETWORK_ERROR' ? ` (${res.error})` : '';
        const msg = `টেস্ট ইমেইল পাঠানো যায়নি${detail}। GMAIL_USER ও 16-ডিজিটের App Password যাচাই করুন।`;
        setTestEmailFeedback({ text: msg, ok: false });
        onToast(msg);
      }
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  const handleTriggerPathaoForOrder = async (order: Order) => {
    if (sendingPathaoOrderId || order.pathaoConsignmentId) return;
    setSendingPathaoOrderId(order.orderId);
    setPathaoOrderErrors((prev) => {
      const next = { ...prev };
      delete next[order.orderId];
      return next;
    });
    try {
      const res = await onSendOrderToPathao(order);
      if (res.ok) {
        if (!isOrderDelivered(order.status) && !isOrderCancelledOrReturned(order.status)) {
          void onUpdateOrderStatus(order.orderId, 'Shipment');
        }
      } else if (res.error) {
        setPathaoOrderErrors((prev) => ({ ...prev, [order.orderId]: res.error! }));
      }
    } finally {
      setSendingPathaoOrderId(null);
    }
  };

  const handleDeliverySettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const minFree = Math.max(0, Number(settingsDraft.freeDeliveryMinAmount ?? 1000) || 0);
    const next: StoreSettings = {
      ...settings,
      postofficeCharge: Number(settingsDraft.postofficeCharge) || 0,
      insideLabel: settingsDraft.insideLabel.trim() || 'ঢাকার ভেতরে',
      insideCharge: Number(settingsDraft.insideCharge) || 0,
      outsideLabel: settingsDraft.outsideLabel.trim() || 'সারা বাংলাদেশ',
      outsideCharge: Number(settingsDraft.outsideCharge) || 0,
      freeDeliveryMinAmount: minFree,
    };
    await onSaveSettings(next, {
      successToast: 'ডেলিভারি ও ফ্রি ডেলিভারি অফার সেটিংস সেভ হয়েছে!',
    });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwNew.length < 4) {
      onToast('নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।');
      return;
    }
    if (pwNew !== pwConfirm) {
      onToast('দুইবার লেখা নতুন পাসওয়ার্ড মেলেনি।');
      return;
    }
    const ok = await onChangePassword(pwCurrent, pwNew);
    if (ok) {
      setPwCurrent('');
      setPwNew('');
      setPwConfirm('');
    }
  };

  const handleCatalogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: StoreSettings = {
      ...settings,
      headerTagline: settingsDraft.headerTagline.trim(),
      headerTaglineEn: (settingsDraft.headerTaglineEn || '').trim() || undefined,
      headerTaglineBn: (settingsDraft.headerTaglineBn || '').trim() || undefined,
      showBanner: settingsDraft.showBanner === 'no' ? 'no' : 'yes',
      bannerText: settingsDraft.bannerText.trim(),
      bannerTextEn: (settingsDraft.bannerTextEn || '').trim() || undefined,
      bannerTextBn: (settingsDraft.bannerTextBn || '').trim() || undefined,
      allCatLabel: settingsDraft.allCatLabel.trim() || 'সকল প্রোডাক্ট',
      footerText: settingsDraft.footerText.trim(),
      footerTextEn: (settingsDraft.footerTextEn || '').trim() || undefined,
      footerTextBn: (settingsDraft.footerTextBn || '').trim() || undefined,
    };

    const candidates = [
      { label: 'লোগো', file: logoFile },
      { label: 'ব্যানার', file: bannerFile },
      { label: 'ফুটার', file: footerFile },
      { label: 'QR কোড', file: qrFile },
    ];
    for (const item of candidates) {
      if (item.file && item.file.size > MAX_IMAGE_BYTES) {
        onToast(
          `${item.label} ছবিটি ${Math.ceil(item.file.size / 1024)} KB — ২০০ KB-এর বেশি হওয়ায় আপলোড হয়নি।`
        );
        return;
      }
    }

    try {
      if (rmLogo) next.shopLogo = '';
      else if (logoFile) next.shopLogo = (await readImageUnder200KB(logoFile)).dataUrl;
      else if (logoUrlInput.trim()) {
        if (!isValidHttpImageUrl(logoUrlInput)) {
          onToast('লোগোর জন্য সঠিক ইমেজ URL দিন (https://...)।');
          return;
        }
        next.shopLogo = normalizeImageUrlInput(logoUrlInput);
      }

      if (rmBanner) next.bannerImage = '';
      else if (bannerFile) next.bannerImage = (await readImageUnder200KB(bannerFile)).dataUrl;
      else if (bannerUrlInput.trim()) {
        if (!isValidHttpImageUrl(bannerUrlInput)) {
          onToast('ব্যানারের জন্য সঠিক ইমেজ URL দিন (https://...)।');
          return;
        }
        next.bannerImage = normalizeImageUrlInput(bannerUrlInput);
      }

      if (rmFooter) next.footerImage = '';
      else if (footerFile) next.footerImage = (await readImageUnder200KB(footerFile)).dataUrl;
      else if (footerUrlInput.trim()) {
        if (!isValidHttpImageUrl(footerUrlInput)) {
          onToast('ফুটারের জন্য সঠিক ইমেজ URL দিন (https://...)।');
          return;
        }
        next.footerImage = normalizeImageUrlInput(footerUrlInput);
      }

      if (rmQr) next.qrImage = '';
      else if (qrFile) next.qrImage = (await readImageUnder200KB(qrFile)).dataUrl;
      else if (qrUrlInput.trim()) {
        if (!isValidHttpImageUrl(qrUrlInput)) {
          onToast('QR কোডের জন্য সঠিক ইমেজ URL দিন (https://...)।');
          return;
        }
        next.qrImage = normalizeImageUrlInput(qrUrlInput);
      }
    } catch {
      onToast('ছবি পড়া যায়নি, ২০০ KB-এর নিচের সঠিক ছবি দিন।');
      return;
    }

    setLogoFile(null);
    setBannerFile(null);
    setFooterFile(null);
    setQrFile(null);
    setRmLogo(false);
    setRmBanner(false);
    setRmFooter(false);
    setRmQr(false);

    await onSaveSettings(next);
  };

  const resetProductForm = () => {
    setEditProdId(0);
    setProdTitle('');
    setProdPrice('');
    setProdCategory(categories[0] || '');
    setProdSubCategory('');
    setProdEmoji('🎁');
    setProdDesc('');
    setProdImages([]);
    setProdImageUrlInput('');
    setProdVariants([]);
    setPhotoUploadError('');
  };

  const handleEditProduct = (p: Product) => {
    setEditProdId(p.id);
    setProdTitle(p.title || '');
    setProdPrice(String(p.price ?? ''));
    setProdCategory(p.category || categories[0] || '');
    setProdSubCategory(p.subCategory || '');
    setProdEmoji(p.emoji || '🎁');
    setProdDesc(p.description || '');
    setProdImages([...(p.images || [])]);
    setProdImageUrlInput('');
    setProdVariants(
      (p.variants || []).map((g) => ({
        name: g.name,
        options: g.options.map((o) => ({
          ...o,
          ...(o.images ? { images: [...o.images] } : {}),
        })),
      }))
    );
    setPhotoUploadError('');
  };

  const handleAddProductImageUrl = () => {
    const raw = prodImageUrlInput.trim();
    if (!raw) {
      setPhotoUploadError('প্রথমে Cloudinary বা যেকোনো ইমেজ লিংক (URL) পেস্ট করুন।');
      return;
    }
    const { valid, invalid } = parseImageUrlsInput(raw);
    if (valid.length === 0) {
      const msg = 'সঠিক ইমেজ URL দিন (যেমন: https://res.cloudinary.com/.../image.jpg)।';
      setPhotoUploadError(msg);
      onToast(msg);
      return;
    }

    setProdImages((prev) => {
      const merged = [...prev];
      for (const url of valid) {
        if (!merged.includes(url)) merged.push(url);
      }
      return merged;
    });
    setProdImageUrlInput('');
    if (invalid.length > 0) {
      setPhotoUploadError('কিছু অবৈধ লিংক বাদ দিয়ে বৈধ ইমেজ লিংক যুক্ত করা হয়েছে।');
    } else {
      setPhotoUploadError('');
    }
    onToast(`${valid.length} টি ইমেজ লিংক যুক্ত হয়েছে!`);
  };

  const handleProductImagesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setPhotoUploadError('');
    setIsUploadingImages(true);
    const uploadedUrls: string[] = [];
    const uploadedSizes: number[] = [];
    const errorMessages: string[] = [];

    for (const file of Array.from(files)) {
      try {
        const { url, sizeKB } = await uploadProductImageUnder200KB(file, adminToken);
        uploadedUrls.push(url);
        uploadedSizes.push(sizeKB);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.startsWith('ORIGINAL_TOO_LARGE:')) {
          const kb = msg.split(':')[1];
          errorMessages.push(
            `"${file.name}" ছবিটির সাইজ ${kb} KB — ২০০ KB-এর বেশি হওয়ায় আপলোড হয়নি। দয়া করে ২০০ KB-এর নিচের ছবি দিন।`
          );
        } else if (msg === 'INVALID_IMAGE_TYPE') {
          errorMessages.push(`"${file.name}" সঠিক ইমেজ ফাইল নয়।`);
        } else {
          errorMessages.push(`"${file.name}" আপলোড করা যায়নি, আবার চেষ্টা করুন।`);
        }
      }
    }

    if (uploadedUrls.length > 0) {
      setProdImages((prev) => [...prev, ...uploadedUrls]);
      const sizeSummary =
        uploadedSizes.length === 1
          ? ` (${uploadedSizes[0]} KB)`
          : ` (${uploadedSizes.map((s) => `${s}KB`).join(', ')})`;
      onToast(`${uploadedUrls.length} টি ছবি${sizeSummary} দ্রুত আপলোড সম্পন্ন হয়েছে!`);
    }

    if (errorMessages.length > 0) {
      const combinedError = errorMessages.join(' ');
      setPhotoUploadError(combinedError);
      onToast(errorMessages[0]);
    }

    setIsUploadingImages(false);
    e.target.value = '';
  };

  const handleProductFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingImages || isSavingProduct) {
      onToast('অনুগ্রহ করে অপেক্ষা করুন।');
      return;
    }
    const title = prodTitle.trim();
    const category = prodCategory.trim();
    if (!title || !category) {
      onToast('নাম ও ক্যাটাগরি দিন।');
      return;
    }
    const nextId =
      editProdId || products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 100) + 1;

    let mergedImages = [...prodImages];
    if (prodImageUrlInput.trim()) {
      const { valid, invalid } = parseImageUrlsInput(prodImageUrlInput);
      if (valid.length === 0 && invalid.length > 0) {
        const msg = 'Image URL বক্সে সঠিক ইমেজ লিংক দিন (https://...)।';
        setPhotoUploadError(msg);
        onToast(msg);
        return;
      }
      for (const url of valid) {
        if (!mergedImages.includes(url)) mergedImages.push(url);
      }
      setProdImageUrlInput('');
    }

    const cleanImageUrls = mergedImages.filter(
      (u) =>
        typeof u === 'string' &&
        (u.startsWith('fbimg://') ||
          u.startsWith('/uploads/') ||
          /^https?:\/\//i.test(u) ||
          (/^data:image\//i.test(u) && u.length <= 400 * 1024))
    );

    const isEditing = editProdId > 0;
    setIsSavingProduct(true);
    setProductSuccessMsg('');
    try {
      const saved = await onSaveProduct(
        {
          id: nextId,
          title,
          price: Number(prodPrice) || 0,
          category,
          subCategory: prodSubCategory,
          emoji: prodEmoji.trim() || '🎁',
          description: prodDesc.trim(),
          images: cleanImageUrls,
          variants: prodVariants,
        },
        isEditing
      );
      if (saved) {
        resetProductForm();
        setShowAdminProdList(true);
        setProductSuccessMsg(
          isEditing ? 'প্রোডাক্টটি সফলভাবে আপডেট হয়েছে!' : 'প্রোডাক্টটি সফলভাবে অ্যাড হয়েছে!'
        );
      }
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleAddVariantPreset = async () => {
    const name = newPresetName.trim();
    const options = Array.from(
      new Set(
        newPresetOptions
          .split(/[,|\n]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    if (!name || options.length === 0) {
      onToast('ভেরিয়েন্টের নাম এবং কমপক্ষে ১টি অপশন লিখুন।');
      return;
    }
    const next = [
      ...variantPresets.filter((vp) => vp.name.toLowerCase() !== name.toLowerCase()),
      { name, options },
    ];
    setNewPresetName('');
    setNewPresetOptions('');
    await onSaveVariantPresets(next);
  };

  const handleDeleteVariantPreset = async (name: string) => {
    const next = variantPresets.filter((vp) => vp.name !== name);
    await onSaveVariantPresets(next);
  };

  const handleSelectProductForVariants = (prodId: number) => {
    setSelectedVariantProductId(prodId);
    const found = products.find((p) => p.id === prodId);
    setQuickProdVariants(
      found?.variants
        ? found.variants.map((g) => ({
            name: g.name,
            options: g.options.map((o) => ({
              ...o,
              ...(o.images ? { images: [...o.images] } : {}),
            })),
          }))
        : []
    );
  };

  const handleSaveQuickProductVariants = async () => {
    const target = products.find((p) => p.id === selectedVariantProductId);
    if (!target) {
      onToast('অনুগ্রহ করে একটি প্রোডাক্ট বাছাই করুন।');
      return;
    }
    setIsSavingQuickVariants(true);
    try {
      await onSaveProduct({ ...target, variants: quickProdVariants }, true);
    } finally {
      setIsSavingQuickVariants(false);
    }
  };

  const persistHighlightIds = async (
    nextIds: number[],
    options?: { promptCloud?: boolean; successToast?: string }
  ): Promise<boolean> => {
    const validIds = new Set(products.map((p) => Math.trunc(Number(p.id))));
    const cleaned = normalizeHighlightedProductIds(nextIds, MAX_HIGHLIGHTED_PRODUCTS).filter(
      (id) => validIds.has(id)
    );
    setHighlightDraftIds(cleaned);
    highlightSyncPendingRef.current += 1;
    try {
      const ok = await onSaveSettings(
        {
          ...settings,
          highlightedProductIds: cleaned,
        },
        options
      );
      return ok;
    } finally {
      highlightSyncPendingRef.current = Math.max(0, highlightSyncPendingRef.current - 1);
    }
  };

  const handleToggleHighlightProduct = (productId: number) => {
    const cleanId = Math.trunc(Number(productId));
    setHighlightSuccessMsg('');
    const alreadySelected = highlightDraftIds.includes(cleanId);

    if (alreadySelected) {
      const nextIds = highlightDraftIds.filter((id) => id !== cleanId);
      void persistHighlightIds(nextIds, {
        promptCloud: true,
        successToast: 'প্রোডাক্ট হাইলাইট থেকে স্থায়ীভাবে সরানো হয়েছে!',
      });
      return;
    }

    if (highlightDraftIds.length >= MAX_HIGHLIGHTED_PRODUCTS) {
      onToast(`সর্বোচ্চ ${MAX_HIGHLIGHTED_PRODUCTS}টি প্রোডাক্ট হাইলাইট করা যাবে।`);
      return;
    }

    const nextIds = [...highlightDraftIds, cleanId];
    void persistHighlightIds(nextIds, {
      promptCloud: false,
      successToast: '',
    });
    onToast(`সিরিয়াল #${nextIds.length} হিসেবে যোগ হয়েছে — সেভ বাটনে ক্লিক করে লাইভ নিশ্চিত করুন।`);
  };

  const handleRemoveHighlightProduct = (productId: number) => {
    const cleanId = Math.trunc(Number(productId));
    setHighlightSuccessMsg('');
    const nextIds = highlightDraftIds.filter((id) => id !== cleanId);
    void persistHighlightIds(nextIds, {
      promptCloud: true,
      successToast: 'হাইলাইট থেকে সরানো ও ডাটাবেসে সেভ হয়েছে!',
    });
  };

  const handleClearAllHighlights = () => {
    setHighlightSuccessMsg('');
    void persistHighlightIds([], {
      promptCloud: true,
      successToast: 'সব হাইলাইট প্রোডাক্ট ডাটাবেস থেকে সরানো হয়েছে!',
    });
  };

  const handleMoveHighlightProduct = (productId: number, direction: -1 | 1) => {
    const idx = highlightDraftIds.indexOf(productId);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= highlightDraftIds.length) return;
    const next = [...highlightDraftIds];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    setHighlightSuccessMsg('');
    void persistHighlightIds(next, { promptCloud: false, successToast: '' });
  };

  const handleSetHighlightPosition = (productId: number, targetPositionOneBased: number) => {
    const idx = highlightDraftIds.indexOf(productId);
    if (idx === -1) return;
    const clampedIndex = Math.max(
      0,
      Math.min(highlightDraftIds.length - 1, Math.trunc(targetPositionOneBased) - 1)
    );
    if (clampedIndex === idx) return;
    const next = [...highlightDraftIds];
    const [item] = next.splice(idx, 1);
    next.splice(clampedIndex, 0, item);
    setHighlightSuccessMsg('');
    void persistHighlightIds(next, { promptCloud: false, successToast: '' });
  };

  const handleSaveHighlightProducts = async () => {
    setIsSavingHighlight(true);
    setHighlightSuccessMsg('');
    try {
      const ok = await persistHighlightIds(highlightDraftIds, {
        promptCloud: true,
        successToast: 'হাইলাইট প্রোডাক্ট তালিকা ডাটাবেসে সেভ ও লাইভ আপডেট হয়েছে!',
      });
      if (ok) {
        setHighlightSuccessMsg(
          `মোট ${highlightDraftIds.length} টি হাইলাইট প্রোডাক্ট আপনার নির্বাচিত সিরিয়াল অনুযায়ী সেভ হয়েছে!`
        );
      }
    } finally {
      setIsSavingHighlight(false);
    }
  };

  const handleSelectProductForImageLink = (prodId: number) => {
    setImageLinkProdId(prodId);
    const found = products.find((p) => p.id === prodId);
    setImageLinkDraftUrls([...(found?.images || [])]);
    setImageLinkUrlInput('');
    setImageLinkError('');
    setImageLinkSuccessMsg('');
  };

  const handleQuickImageLinkFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setImageLinkError('');
    setImageLinkSuccessMsg('');
    setIsUploadingQuickImage(true);
    const uploaded: string[] = [];
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      try {
        const { url } = await uploadProductImageUnder200KB(file, adminToken);
        uploaded.push(url);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.startsWith('ORIGINAL_TOO_LARGE:')) {
          const kb = msg.split(':')[1];
          errors.push(`"${file.name}" (${kb} KB) — ২০০ KB-এর নিচের ছবি দিন।`);
        } else {
          errors.push(`"${file.name}" আপলোড করা যায়নি।`);
        }
      }
    }
    if (uploaded.length > 0) {
      setImageLinkDraftUrls((prev) => [...prev, ...uploaded]);
      onToast(`${uploaded.length} টি ছবি যোগ হয়েছে — সেভ বাটনে ক্লিক করে লাইভ করুন।`);
    }
    if (errors.length > 0) {
      setImageLinkError(errors.join(' '));
      onToast(errors[0]);
    }
    setIsUploadingQuickImage(false);
    e.target.value = '';
  };

  const handleAddQuickImageUrl = () => {
    setImageLinkSuccessMsg('');
    const raw = imageLinkUrlInput.trim();
    if (!raw) {
      setImageLinkError('প্রথমে Cloudinary বা ইমেজের URL লিংক পেস্ট করুন।');
      return;
    }
    const { valid, invalid } = parseImageUrlsInput(raw);
    if (valid.length === 0) {
      const msg = 'সঠিক ইমেজ URL দিন (যেমন: https://res.cloudinary.com/.../image.jpg)।';
      setImageLinkError(msg);
      onToast(msg);
      return;
    }
    setImageLinkDraftUrls((prev) => {
      const merged = [...prev];
      for (const u of valid) {
        if (!merged.includes(u)) merged.push(u);
      }
      return merged;
    });
    setImageLinkUrlInput('');
    setImageLinkError(invalid.length > 0 ? 'কিছু অবৈধ লিংক বাদ দেওয়া হয়েছে।' : '');
    onToast(`${valid.length} টি ইমেজ লিংক তালিকায় যোগ হয়েছে!`);
  };

  const handleSaveQuickImageLink = async () => {
    const target = products.find((p) => p.id === imageLinkProdId);
    if (!target) {
      onToast('অনুগ্রহ করে একটি প্রোডাক্ট বাছাই করুন।');
      return;
    }
    let nextUrls = [...imageLinkDraftUrls];
    if (imageLinkUrlInput.trim()) {
      const { valid, invalid } = parseImageUrlsInput(imageLinkUrlInput);
      if (valid.length === 0 && invalid.length > 0) {
        const msg = 'সঠিক ইমেজ URL দিন (https://...)।';
        setImageLinkError(msg);
        onToast(msg);
        return;
      }
      for (const u of valid) {
        if (!nextUrls.includes(u)) nextUrls.push(u);
      }
      setImageLinkUrlInput('');
      setImageLinkDraftUrls(nextUrls);
    }

    setIsSavingImageLink(true);
    setImageLinkSuccessMsg('');
    try {
      const ok = await onSaveProduct({ ...target, images: nextUrls }, true);
      if (ok) {
        setImageLinkSuccessMsg(
          `"${target.title}"-এর ছবি ও লিংক (${nextUrls.length}টি) আপডেট হয়েছে!`
        );
      }
    } finally {
      setIsSavingImageLink(false);
    }
  };

  const handleAddVoucher = async () => {
    const code = newVoucherCode.trim().toUpperCase();
    const val = Number(newVoucherValue);
    if (!code || !val || val <= 0) {
      onToast('সঠিক কুপন কোড এবং পরিমাণ দিন।');
      return;
    }
    const desc =
      newVoucherDesc.trim() || `${val}${newVoucherType === 'percentage' ? '%' : ' টাকা'} ডিসকাউন্ট!`;
    const next = [
      ...vouchers.filter((v) => String(v.code).toUpperCase() !== code),
      { code, type: newVoucherType, value: val, description: desc },
    ];
    setNewVoucherCode('');
    setNewVoucherValue('');
    setNewVoucherDesc('');
    await onSaveVouchers(next);
  };

  const handleDeleteVoucher = async (idx: number) => {
    const next = vouchers.filter((_, i) => i !== idx);
    await onSaveVouchers(next);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onAddCategory(newCategoryName);
    if (ok) {
      setNewCategoryName('');
    }
  };

  const handleSaveCategoryEdit = async (oldName: string) => {
    const ok = await onEditCategory(oldName, editingCategoryDraft);
    if (ok) {
      setEditingCategoryName(null);
      setEditingCategoryDraft('');
    }
  };

  const handleAddSubCategory = async () => {
    const sub = newSubCatName.trim();
    if (!selectedMainCat) {
      onToast('মূল ক্যাটাগরি নির্বাচন করুন।');
      return;
    }
    if (!sub) {
      onToast('সাব-ক্যাটাগরির নাম লিখুন।');
      return;
    }
    const existing = subCategories[selectedMainCat] || [];
    if (existing.includes(sub)) {
      onToast('এই সাব-ক্যাটাগরি আগেই আছে।');
      return;
    }
    const next: SubCategoriesMap = {
      ...subCategories,
      [selectedMainCat]: [...existing, sub],
    };
    setNewSubCatName('');
    await onSaveSubCategories(next);
  };

  const handleDeleteSubCategory = async (main: string, sub: string) => {
    const remaining = (subCategories[main] || []).filter((x) => x !== sub);
    const next = { ...subCategories };
    if (remaining.length > 0) next[main] = remaining;
    else delete next[main];
    await onSaveSubCategories(next);
  };

  const copyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      onToast('Google Apps Script কোড কপি হয়েছে!');
    } catch {
      onToast('কপি করা যায়নি, ম্যানুয়ালি সিলেক্ট করে কপি করুন।');
    }
  };

  const availableSubsForProd = subCategories[prodCategory.trim()] || [];
  const categoryOptions =
    prodCategory && !categories.includes(prodCategory)
      ? [prodCategory, ...categories]
      : categories;

  const tabs: {
    id: Exclude<AdminTab, null>;
    label: string;
    icon: React.ReactNode;
    inactiveClass: string;
    activeClass: string;
    iconBgClass: string;
  }[] = [
    {
      id: 'settings',
      label: 'User & Shop Settings',
      icon: <UserSetupMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-blue-700 bg-blue-600 text-white shadow-sm hover:bg-blue-700',
      activeClass:
        'border-slate-950 bg-blue-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-blue-200',
    },
    {
      id: 'gmail_settings',
      label: 'Gmail & Order Email Settings',
      icon: <GmailMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-red-700 bg-red-600 text-white shadow-sm hover:bg-red-700',
      activeClass:
        'border-slate-950 bg-red-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-red-200',
    },
    {
      id: 'fraud_checker',
      label: 'Customer Fraud Checker',
      icon: <FraudShieldMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-amber-600 bg-amber-500 text-slate-950 shadow-sm hover:bg-amber-600 hover:text-white',
      activeClass:
        'border-slate-950 bg-amber-600 text-white shadow-lg ring-3 ring-amber-300 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-amber-200',
    },
    {
      id: 'delivery',
      label: 'Delivery Management',
      icon: <DeliveryMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-emerald-700 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
      activeClass:
        'border-slate-950 bg-emerald-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-emerald-200',
    },
    {
      id: 'catalog',
      label: 'Header, Banner & Footer',
      icon: <PaletteMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-violet-700 bg-violet-600 text-white shadow-sm hover:bg-violet-700',
      activeClass:
        'border-slate-950 bg-violet-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-violet-200',
    },
    {
      id: 'announcement',
      label: 'Announcement Bar',
      icon: <Megaphone className="h-5 w-5 text-[#F97316]" />,
      inactiveClass:
        'border-orange-500 bg-[#0B1E38] text-white shadow-sm hover:bg-[#10294b]',
      activeClass:
        'border-slate-950 bg-[#0B1E38] text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-orange-200',
    },
    {
      id: 'products',
      label: 'Product Management',
      icon: <ProductMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-orange-600 bg-orange-500 text-white shadow-sm hover:bg-orange-600',
      activeClass:
        'border-slate-950 bg-orange-600 text-white shadow-lg ring-3 ring-amber-300 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-orange-200',
    },
    {
      id: 'image_link',
      label: 'Product Photo Upload Link',
      icon: <ImageLinkMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-sky-700 bg-sky-600 text-white shadow-sm hover:bg-sky-700',
      activeClass:
        'border-slate-950 bg-sky-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-sky-200',
    },
    {
      id: 'variants',
      label: 'Variant Setup',
      icon: <VariantMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-indigo-700 bg-indigo-600 text-white shadow-sm hover:bg-indigo-700',
      activeClass:
        'border-slate-950 bg-indigo-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-indigo-200',
    },
    {
      id: 'highlight',
      label: 'Highlight Product Setting',
      icon: <HighlightPriorityMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-fuchsia-700 bg-fuchsia-600 text-white shadow-sm hover:bg-fuchsia-700',
      activeClass:
        'border-slate-950 bg-fuchsia-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-fuchsia-200',
    },
    {
      id: 'cat_manage',
      label: 'Category Setup',
      icon: <CategoryMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-cyan-700 bg-cyan-600 text-white shadow-sm hover:bg-cyan-700',
      activeClass:
        'border-slate-950 bg-cyan-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-cyan-200',
    },
    {
      id: 'promo_manage',
      label: 'Coupon & Discount',
      icon: <CouponMultiIcon className="h-6 w-6" />,
      inactiveClass:
        'border-rose-700 bg-rose-600 text-white shadow-sm hover:bg-rose-700',
      activeClass:
        'border-slate-950 bg-rose-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-rose-200',
    },
    {
      id: 'reviews',
      label: 'Customer Reviews Management',
      icon: <Star className="h-5 w-5 fill-amber-400 text-amber-400" />,
      inactiveClass:
        'border-teal-700 bg-teal-600 text-white shadow-sm hover:bg-teal-700',
      activeClass:
        'border-slate-950 bg-teal-700 text-white shadow-lg ring-3 ring-amber-400 ring-offset-1',
      iconBgClass: 'bg-white shadow-sm ring-1 ring-teal-200',
    },
  ];

  const handleSaveModernProductForm = async (
    payload: Omit<Product, 'id'> & { id?: number },
    isEdit: boolean
  ) => {
    const nextId =
      isEdit && payload.id
        ? payload.id
        : products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 100) + 1;
    const fullProduct: Product = {
      ...payload,
      id: nextId,
    };
    const ok = await onSaveProduct(fullProduct, isEdit);
    if (ok) {
      setProductFormMode(null);
      setEditingProductRecord(null);
    }
  };

  const handlePrintSingleOrderVoucher = (o: Order) => {
    printSingleVoucher(o, settings);
    if (!isOrderDelivered(o.status) && !isOrderCancelledOrReturned(o.status) && !isOrderInShipment(o.status, o.pathaoConsignmentId)) {
      void onUpdateOrderStatus(o.orderId, 'Shipment');
    }
  };

  const handlePrintAllDailyVouchers = () => {
    if (!dailySummaryOrders.length) {
      onToast('No orders available to print.');
      return;
    }
    printAllVouchers(dailySummaryOrders, settings);
    dailySummaryOrders.forEach((o) => {
      if (!isOrderDelivered(o.status) && !isOrderCancelledOrReturned(o.status) && !isOrderInShipment(o.status, o.pathaoConsignmentId)) {
        void onUpdateOrderStatus(o.orderId, 'Shipment');
      }
    });
  };

  const handlePrintSingleThermalLabel = (o: Order) => {
    printSingleThermalLabel(o, settings);
    if (!isOrderDelivered(o.status) && !isOrderCancelledOrReturned(o.status) && !isOrderInShipment(o.status, o.pathaoConsignmentId)) {
      void onUpdateOrderStatus(o.orderId, 'Shipment');
    }
  };

  const handlePrintBatchThermalLabels = () => {
    if (!dailySummaryOrders.length) {
      onToast('No orders available to print.');
      return;
    }
    printBatchThermalLabels(dailySummaryOrders, settings);
    dailySummaryOrders.forEach((o) => {
      if (!isOrderDelivered(o.status) && !isOrderCancelledOrReturned(o.status) && !isOrderInShipment(o.status, o.pathaoConsignmentId)) {
        void onUpdateOrderStatus(o.orderId, 'Shipment');
      }
    });
  };

  const sidebarGroups: {
    heading: string;
    items: {
      id: Exclude<AdminTab, null> | '__logout__';
      label: string;
      icon: React.ReactNode;
      badge?: number;
    }[];
  }[] = [
    {
      heading: 'MAIN',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
      ],
    },
    {
      heading: 'SALES OPERATIONS',
      items: [
        {
          id: 'orders',
          label: 'Orders',
          icon: <ShoppingBag className="h-4 w-4" />,
          badge: newOrderIds.size > 0 ? newOrderIds.size : undefined,
        },
        { id: 'products', label: 'Products', icon: <Package className="h-4 w-4" /> },
        { id: 'cat_manage', label: 'Categories', icon: <FolderTree className="h-4 w-4" /> },
      ],
    },
    {
      heading: 'SETTINGS & SYSTEM',
      items: [
        { id: 'affiliates', label: 'Affiliate & Payouts', icon: <BadgePercent className="h-4 w-4" />, badge: pendingWithdrawalsCount || undefined },
        { id: 'cat_icons', label: 'Category 3D Icons', icon: <Sparkles className="h-4 w-4" /> },
        { id: 'messages', label: 'Messages & Alerts', icon: <MessageSquare className="h-4 w-4" /> },
        { id: 'chat_settings', label: 'Chat Settings', icon: <Settings className="h-4 w-4" /> },
        {
          id: 'delivery',
          label: 'Delivery Charges',
          icon: <Truck className="h-4 w-4" />,
        },
        {
          id: 'reviews',
          label: 'Customer Reviews',
          icon: <Star className="h-4 w-4" />,
        },
        {
          id: 'pathao_settings',
          label: 'Pathao Courier API',
          icon: <Settings className="h-5 w-5" />,
        },
        {
          id: 'google_trends',
          label: 'Google Trends BD',
          icon: <TrendingUp className="h-5 w-5" />,
        },
        { id: '__logout__', label: 'Logout', icon: <LogOut className="h-5 w-5" /> },
      ],
    },
  ];

  const activeNavId: Exclude<AdminTab, null> = activeTab || 'dashboard';

  return (
    <section className="flex min-h-[100dvh] flex-col justify-between bg-[#F8FAFC]">
      {/* Top Admin Header Bar */}
      <div className="sticky top-0 z-30 flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-[#0B1E38] px-2.5 py-2 text-white sm:gap-3 sm:px-5 sm:py-3">
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((v) => !v)}
            aria-label="Open admin menu"
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 lg:hidden"
          >
            {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F97316] sm:inline-flex">
            <AdminDashboardMultiIcon className="h-4 w-4" />
          </span>
          <h2 className="whitespace-nowrap text-base font-bold tracking-tight text-white">
            Admin
          </h2>
        </div>

        <div className="ml-auto flex items-center gap-1.5 pl-3 sm:gap-2">
          {/* New Order Sound Alert Mute/Unmute Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              setOrderSoundEnabled(next);
              if (next) {
                playNewOrderChime(true);
                onToast('Order sound alerts ON');
              } else {
                onToast('Order sound alerts MUTED');
              }
            }}
            aria-label={soundEnabled ? 'Mute order sound alerts' : 'Unmute order sound alerts'}
            title={soundEnabled ? 'Order Sound: ON (click to mute)' : 'Order Sound: MUTED (click to unmute)'}
            className={`inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors sm:h-8 sm:w-8 ${
              soundEnabled
                ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                : 'bg-white/10 text-slate-400 hover:bg-white/20 hover:text-white'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          {/* Order Notification / Message Icon & Dropdown */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsNotifOpen((v) => !v)}
              aria-label="Order notifications"
              title="Order Notifications"
              className="relative inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 sm:h-8 sm:w-8"
            >
              {newOrderIds.size > 0 ? (
                <Bell className="h-3.5 w-3.5 text-[#F97316]" />
              ) : (
                <MessageSquare className="h-3.5 w-3.5" />
              )}
              {newOrderIds.size > 0 ? (
                <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[9px] font-black text-white shadow-sm ring-1 ring-[#0B1E38]">
                  {newOrderIds.size > 99 ? '99+' : newOrderIds.size}
                </span>
              ) : null}
            </button>

            {isNotifOpen ? (
              <>
                <button
                  type="button"
                  aria-label="Close notifications"
                  onClick={() => setIsNotifOpen(false)}
                  className="fixed inset-0 z-40 cursor-default bg-transparent"
                />
                <div className="fixed top-14 right-3 left-3 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl sm:absolute sm:top-11 sm:right-0 sm:left-auto sm:w-96">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#0B1E38] px-4 py-3 text-white">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-[#F97316]" />
                      <h3 className="text-xs font-black tracking-wide uppercase">
                        Order Notifications
                      </h3>
                      {newOrderIds.size > 0 ? (
                        <span className="rounded-full bg-[#F97316] px-2 py-0.5 text-[10px] font-black text-white">
                          {newOrderIds.size} new
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playNewOrderChime(true);
                          onToast('New order alert sound unlocked!');
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200 transition hover:bg-white/25 hover:text-white"
                      >
                        <Volume2 className="h-3 w-3" />
                        Test Sound
                      </button>
                      {newOrderIds.size > 0 ? (
                        <button
                          type="button"
                          onClick={() => onClearNewOrders()}
                          className="cursor-pointer text-[11px] font-bold text-orange-300 underline-offset-2 hover:text-white hover:underline"
                        >
                          Mark all read
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {orders.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <MessageSquare className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                        <p className="text-xs font-semibold text-slate-500">
                          No orders yet. New orders will appear here.
                        </p>
                      </div>
                    ) : (
                      [...orders]
                        .sort((a, b) => {
                          const aNew = newOrderIds.has(a.orderId) ? 1 : 0;
                          const bNew = newOrderIds.has(b.orderId) ? 1 : 0;
                          if (aNew !== bNew) return bNew - aNew;
                          return (b.timestamp || 0) - (a.timestamp || 0);
                        })
                        .slice(0, 15)
                        .map((o) => {
                          const isUnread = newOrderIds.has(o.orderId);
                          return (
                            <button
                              key={o.orderId}
                              type="button"
                              onClick={() => {
                                onMarkOrderRead?.(o.orderId);
                                if (
                                  isInitialPendingStatus(o.status) &&
                                  !isAlreadyDispatchedOrDone(o.status, o.pathaoConsignmentId) &&
                                  !isOrderCancelledOrReturned(o.status)
                                ) {
                                  void onUpdateOrderStatus(o.orderId, 'Order Confirmed');
                                }
                                setSelectedOrderForModal(o);
                                setIsNotifOpen(false);
                              }}
                              className={`flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-orange-50/70 ${
                                isUnread ? 'bg-orange-50/40' : 'bg-white'
                              }`}
                            >
                              <div className="flex min-w-0 items-start gap-2.5">
                                <span
                                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                    isUnread ? 'bg-[#F97316]' : 'bg-slate-200'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-[#0B1E38]">
                                    New order received from{' '}
                                    <span className="text-[#F97316]">{o.customerName}</span>
                                  </p>
                                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                    #{o.orderId} · {o.items.reduce((s, i) => s + (i.qty || 1), 0)}{' '}
                                    item(s) · {o.status || 'New'}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-slate-400">{o.date}</p>
                                </div>
                              </div>
                              <div className="shrink-0 text-right">
                                <div className="text-xs font-black text-[#0B1E38] tabular-nums">
                                  ৳ {o.total}
                                </div>
                                <span className="mt-0.5 inline-block text-[10px] font-bold text-[#F97316]">
                                  Open →
                                </span>
                              </div>
                            </button>
                          );
                        })
                    )}
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        handleTabSwitch('orders');
                      }}
                      className="cursor-pointer text-xs font-bold text-[#0B1E38] hover:text-[#F97316]"
                    >
                      View all orders ({orders.length})
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <PWAInstallButton variant="admin" />
          {onPreviewStore && (
            <button
              type="button"
              onClick={onPreviewStore}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-sky-500 px-2 py-1 text-[11px] font-bold text-white transition-colors hover:bg-sky-600 sm:px-2.5 sm:py-1.5 sm:text-xs"
            >
              <Eye className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Preview Customer Store</span>
              <span className="sm:hidden">Preview</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAllProducts}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-bold transition-colors sm:px-2.5 sm:py-1.5 sm:text-xs ${
              showAllProducts
                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                : 'bg-[#F97316] text-white hover:bg-orange-600'
            }`}
          >
            {showAllProducts ? <EyeOff className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" /> : <Eye className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />}
            <span className="hidden sm:inline">All Products ({products.length})</span>
            <span className="sm:hidden">{products.length}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Logout"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-white transition-colors hover:bg-red-600 sm:px-2.5 sm:py-1.5 sm:text-xs"
          >
            <LogOut className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Admin Shell: Sidebar Drawer + Content */}
      <div className="relative flex min-h-0 flex-1">
        {/* Mobile Backdrop */}
        {isSidebarOpen ? (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-[1px] lg:hidden"
          />
        ) : null}

        {/* Left Sidebar Drawer */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 transform overflow-y-auto border-r border-slate-200 bg-white p-4 shadow-2xl transition-transform duration-200 lg:static lg:z-0 lg:block lg:translate-x-0 lg:rounded-bl-2xl lg:shadow-none ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 lg:hidden">
            <span className="text-base font-black text-[#0B1E38]">
              Trusted <span className="text-[#F97316]">Shop</span> Admin
            </span>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-5" aria-label="Admin navigation">
            {sidebarGroups.map((group) => (
              <div key={group.heading}>
                <div className="mb-2 px-2 text-xs font-black tracking-widest text-slate-500">
                  {group.heading}
                </div>
                <div className="space-y-1.5">
                  {group.items.map((item) => {
                    const isLogout = item.id === '__logout__';
                    const isActive = !isLogout && activeNavId === item.id;
                    const pastelMap: Record<string, string> = {
                      analytics: 'bg-sky-50 text-sky-900 border-sky-100 hover:bg-sky-100',
                      orders: 'bg-amber-50 text-amber-900 border-amber-100 hover:bg-amber-100',
                      products: 'bg-emerald-50 text-emerald-900 border-emerald-100 hover:bg-emerald-100',
                      cat_manage: 'bg-violet-50 text-violet-900 border-violet-100 hover:bg-violet-100',
                      affiliates: 'bg-orange-50 text-orange-900 border-orange-100 hover:bg-orange-100',
                      cat_icons: 'bg-pink-50 text-pink-900 border-pink-100 hover:bg-pink-100',
                      messages: 'bg-teal-50 text-teal-900 border-teal-100 hover:bg-teal-100',
                      chat_settings: 'bg-indigo-50 text-indigo-900 border-indigo-100 hover:bg-indigo-100',
                      delivery: 'bg-cyan-50 text-cyan-900 border-cyan-100 hover:bg-cyan-100',
                      reviews: 'bg-yellow-50 text-yellow-900 border-yellow-100 hover:bg-yellow-100',
                      pathao_settings: 'bg-lime-50 text-lime-900 border-lime-100 hover:bg-lime-100',
                      google_trends: 'bg-fuchsia-50 text-fuchsia-900 border-fuchsia-100 hover:bg-fuchsia-100',
                    };
                    const iconAccentMap: Record<string, string> = {
                      analytics: 'text-sky-600',
                      orders: 'text-amber-600',
                      products: 'text-emerald-600',
                      cat_manage: 'text-violet-600',
                      affiliates: 'text-orange-600',
                      cat_icons: 'text-pink-600',
                      messages: 'text-teal-600',
                      chat_settings: 'text-indigo-600',
                      delivery: 'text-cyan-600',
                      reviews: 'text-yellow-600',
                      pathao_settings: 'text-lime-700',
                      google_trends: 'text-fuchsia-600',
                    };
                    const inactiveStyle =
                      pastelMap[item.id] || 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100';

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.id === '__logout__') {
                            setIsSidebarOpen(false);
                            onLogout();
                          } else {
                            handleTabSwitch(item.id);
                          }
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left text-base font-medium transition-colors ${
                          isLogout
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : isActive
                            ? 'border-[#0B1E38] bg-[#0B1E38] text-white shadow-sm'
                            : inactiveStyle
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`shrink-0 ${
                              isLogout
                                ? 'text-rose-600'
                                : isActive
                                ? 'text-[#F97316]'
                                : iconAccentMap[item.id] || 'text-slate-600'
                            }`}
                          >
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge ? (
                          <span className="shrink-0 rounded-full bg-[#F97316] px-2 py-0.5 text-[11px] font-black text-white tabular-nums">
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Admin Content Area */}
        <div className="min-w-0 flex-1 overflow-y-auto px-3.5 pb-6 pt-4 sm:px-5 sm:pt-5">
          {!cloudConnected ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5">
              <div className="text-xs font-semibold text-amber-950">
                ছবি ও ডাটা স্থায়ীভাবে ক্লাউড ডাটাবেসে সেভ রাখতে Google অ্যাকাউন্ট দিয়ে একবার কানেক্ট করুন।
              </div>
              <button
                type="button"
                disabled={isConnectingCloud}
                onClick={onConnectCloud}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-3 py-1.5 text-xs font-bold text-[#F97316] shadow-xs hover:bg-slate-800 disabled:opacity-60"
              >
                {isConnectingCloud ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>{isConnectingCloud ? 'কানেক্ট হচ্ছে...' : 'ক্লাউড সেভ চালু করুন'}</span>
              </button>
            </div>
          ) : null}

      {/* Sales Overview & Growth Card (Admin Dashboard Home) */}
      {activeTab === 'dashboard' ? (
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#0B1E38]">Sales Overview &amp; Growth</h2>
              <p className="text-[11px] font-medium text-slate-500">
                Live revenue excluding cancelled orders
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSalesTrendMode('daily')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                  salesTrendMode === 'daily'
                    ? 'bg-[#0B1E38] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1E38]'
                }`}
              >
                Daily (7 Days)
              </button>
              <button
                type="button"
                onClick={() => setSalesTrendMode('monthly')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                  salesTrendMode === 'monthly'
                    ? 'bg-[#0B1E38] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1E38]'
                }`}
              >
                Monthly (6 Months)
              </button>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-orange-200/80 bg-orange-50/50 p-3">
              <span className="block text-[11px] font-bold text-orange-800">Today&apos;s Sales (৳)</span>
              <strong className="mt-1 block text-xl font-black text-[#0B1E38] tabular-nums">
                ৳ {todaySales.toLocaleString('en-US')}
              </strong>
            </div>
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-emerald-800">This Month&apos;s Sales (৳)</span>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums ${
                    monthGrowthPct >= 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {monthGrowthPct >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {monthGrowthPct >= 0 ? `+${monthGrowthPct}%` : `${monthGrowthPct}%`}
                </span>
              </div>
              <strong className="mt-1 block text-xl font-black text-emerald-800 tabular-nums">
                ৳ {thisMonthSales.toLocaleString('en-US')}
              </strong>
              <span className="mt-0.5 block text-[10px] font-semibold text-slate-500">
                vs. last month: ৳ {lastMonthSales.toLocaleString('en-US')}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3">
            <div className="flex h-32 items-end justify-between gap-2">
              {activeTrendPoints.map((pt) => {
                const pct = pt.value > 0 ? Math.max(8, Math.round((pt.value / maxTrendValue) * 100)) : 2;
                return (
                  <div key={pt.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[9px] font-bold text-slate-500 tabular-nums">
                      {pt.value > 0 ? `৳${Math.round(pt.value)}` : '0'}
                    </span>
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className={`w-full max-w-[34px] rounded-t-md transition-all ${
                          pt.value > 0
                            ? 'bg-gradient-to-t from-[#0B1E38] to-[#F85606]'
                            : 'bg-slate-200'
                        }`}
                        style={{ height: `${pct}%` }}
                        title={`${pt.label}: ৳${pt.value}`}
                      />
                    </div>
                    <span className="text-[10px] font-extrabold text-slate-600">{pt.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Dashboard Stats (shown on Dashboard & Orders views) */}
      {activeTab === 'dashboard' || activeTab === 'orders' ? (
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <span className="block text-[11px] font-bold text-slate-500">Total Orders</span>
            <strong className="mt-1 block text-xl font-black text-[#0B1E38] tabular-nums sm:text-2xl">
              {orders.length}
            </strong>
          </div>
          <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-3.5 shadow-xs">
            <span className="block text-[11px] font-bold text-orange-700">Today&apos;s Orders</span>
            <strong className="mt-1 block text-xl font-black text-[#F97316] tabular-nums sm:text-2xl">
              {todayOrders.length}
            </strong>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-xs">
            <span className="block text-[11px] font-bold text-emerald-700">Total Sales</span>
            <strong className="mt-1 block text-xl font-black text-emerald-700 tabular-nums sm:text-2xl">
              ৳ {totalSales}
            </strong>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <span className="block text-[11px] font-bold text-slate-500">Products</span>
            <strong className="mt-1 block text-xl font-black text-[#0B1E38] tabular-nums sm:text-2xl">
              {products.length}
            </strong>
          </div>
        </div>
      ) : null}

      {/* Universal Top-Left Back Button across Nested Admin Sub-Pages Only */}
      {activeTab &&
      activeTab !== 'dashboard' &&
      activeTab !== 'tools' &&
      activeTab !== 'messages' &&
      activeTab !== 'me' &&
      activeTab !== 'analytics' &&
      activeTab !== 'pathao_settings' &&
      !(activeTab === 'products' && productFormMode) ? (
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] shadow-xs transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
        </div>
      ) : null}

      {/* Analytics Tab */}
      {activeTab === 'analytics' ? (
        <AdminAnalyticsTab adminToken={adminToken} onBack={handleGoBack} />
      ) : null}

      {/* Standalone Pathao Courier Merchant API Settings (NO Store Integrations mixed in) */}
      {activeTab === 'pathao_settings' ? (
        <AdminPathaoSettings
          adminToken={adminToken}
          onBack={handleGoBack}
          onSaved={() => {
            void apiGetPathaoStatus(adminToken).then((pst) => {
              if (pst && pst.ok) setPathaoServerStatus(pst);
            });
          }}
          showNotice={(msg) => onToast(msg)}
        />
      ) : null}

      {/* Standalone Customer Reviews Moderation Tab */}
      {activeTab === 'reviews' ? (
        <AdminReviewsTab
          reviews={reviews}
          adminToken={adminToken}
          onReviewsChanged={onReviewsChanged}
          onToast={onToast}
        />
      ) : null}

      {/* Standalone Google Trends BD Market Research Tool */}
      {activeTab === 'google_trends' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-fuchsia-200 bg-gradient-to-r from-fuchsia-50 via-white to-sky-50 p-5 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-600 text-white shadow-sm">
                <TrendingUp className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-black text-[#0B1E38]">
                  Bangladesh Product Trends Research (Google Trends BD)
                </h3>
                <p className="text-xs text-slate-600">
                  Discover high-demand trending products in Bangladesh and add winning items straight to your store.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProductRecord(null);
                setProductFormMode('create');
                handleTabSwitch('products');
                setProductFormMode('create');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-[#ea580c]"
            >
              <Plus className="h-4 w-4" />
              <span>+ Add Trending Product to Store</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a
              href="https://trends.google.com/trends/explore?geo=BD&gprop=froogle"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-fuchsia-400 hover:bg-fuchsia-50/40"
            >
              <div>
                <p className="text-sm font-black text-[#0B1E38]">
                  Open Google Trends (Bangladesh Shopping)
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Explore trending e-commerce shopping searches across Bangladesh
                </p>
              </div>
              <ExternalLink className="h-5 w-5 shrink-0 text-fuchsia-600" />
            </a>

            <a
              href="https://trends.google.com/trending?geo=BD"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-sky-400 hover:bg-sky-50/40"
            >
              <div>
                <p className="text-sm font-black text-[#0B1E38]">
                  Open Trending Now in Bangladesh
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Real-time breakout topics and viral searches in BD right now
                </p>
              </div>
              <ExternalLink className="h-5 w-5 shrink-0 text-sky-600" />
            </a>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h4 className="mb-1 text-sm font-black text-[#0B1E38]">
              Search Specific Product Demand in Bangladesh
            </h4>
            <p className="mb-3 text-xs text-slate-500">
              Type any product keyword (e.g. Smartwatch, Airpods, Hoodie, Blender) to view its Bangladesh interest curve.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={trendsQuery}
                onChange={(e) => setTrendsQuery(e.target.value)}
                placeholder="Enter product name to check demand in BD..."
                className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1E38] outline-none focus:border-fuchsia-500 focus:bg-white"
              />
              <a
                href={`https://trends.google.com/trends/explore?geo=BD&q=${encodeURIComponent(
                  trendsQuery.trim() || 'Smartwatch'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1E38] px-5 py-2.5 text-xs font-black text-white transition hover:bg-fuchsia-700"
              >
                <Search className="h-4 w-4" />
                <span>Check Demand on Google Trends</span>
              </a>
            </div>
          </div>
        </div>
      ) : null}

      {/* Standalone Top Scrolling Announcement Bar Settings */}
      {activeTab === 'announcement' ? (
        <form
          onSubmit={handleSaveAnnouncement}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1E38] text-[#F97316]">
                <Megaphone className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-black text-[#0B1E38]">
                  Top Scrolling Announcement Bar
                </h3>
                <p className="text-[11px] text-slate-500">
                  Continuous right-to-left scrolling highlights displayed above the store header.
                </p>
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold text-[#0B1E38]">
              <input
                type="checkbox"
                checked={settingsDraft.announcementEnabled !== false}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, announcementEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#F97316]"
              />
              <span>{settingsDraft.announcementEnabled !== false ? 'Enabled (ON)' : 'Hidden (OFF)'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                Announcement Text (English)
              </label>
              <textarea
                rows={3}
                value={settingsDraft.announcementEn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, announcementEn: e.target.value })
                }
                placeholder="Free delivery on orders over ৳1000! • Cash on Delivery nationwide"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                Announcement Text (বাংলা)
              </label>
              <textarea
                rows={3}
                value={settingsDraft.announcementBn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, announcementBn: e.target.value })
                }
                placeholder="১০০০ টাকার বেশি অর্ডারে সারা বাংলাদেশে ফ্রি ডেলিভারি!"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
          </div>

          {/* Live Ticker Preview */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#0B1E38] py-2 text-white">
            <div className="px-3 text-[10px] font-bold tracking-wider text-orange-300 uppercase">
              Live Preview
            </div>
            <div className="mt-1 truncate px-3 text-xs font-semibold">
              {settingsDraft.announcementEn ||
                'Welcome to Trusted Shop — Fast Nationwide Delivery!'}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingAnnouncement}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0B1E38] px-5 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-[#F97316] disabled:opacity-60"
          >
            {isSavingAnnouncement ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            <span>{isSavingAnnouncement ? 'Saving...' : 'Save Announcement Bar'}</span>
          </button>
        </form>
      ) : null}

      {/* Collapsible Dropdown 1: Customer Order & Dropdown 2: Daily Order (shown on Orders tab) */}
      <div className={activeTab === 'orders' ? 'mb-4 space-y-2.5' : 'hidden'}>
        {/* Customer Order Collapsible Button */}
        <div className="overflow-hidden rounded-xl border border-blue-700 bg-white shadow-xs">
          <button
            type="button"
            onClick={handleToggleCustomerOrders}
            aria-expanded={isCustomerOrdersOpen}
            className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-bold text-white transition-colors ${
              isCustomerOrdersOpen
                ? 'bg-blue-800'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-blue-200">
                <OrdersMultiIcon className="h-6 w-6" />
              </span>
              <span>কাস্টমার অর্ডার (Customer Order)</span>
              <span className="rounded bg-white/25 px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                {orders.length}
              </span>
              {newOrderIds.size > 0 ? (
                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-slate-950 tabular-nums">
                  +{newOrderIds.size} নতুন
                </span>
              ) : null}
            </div>
            {isCustomerOrdersOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </button>

          {isCustomerOrdersOpen ? (
            <div className="space-y-4 border-t border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="অর্ডার আইডি, নাম বা মোবাইল খুঁজুন..."
                  className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setDateFilter(todayISO)}
                  className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  আজ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter('');
                    setOrderSearch('');
                    setOrderStatusFilter('all');
                    setOrderSubStatusFilter('all');
                  }}
                  className="cursor-pointer rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-300"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => onRefreshOrders(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              {/* Scrollable Status Filter Tabs */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'unpaid', label: 'Unpaid' },
                  { id: 'order confirmed', label: 'Order Confirmed' },
                  { id: 'shipment', label: 'Shipment' },
                  { id: 'delivered', label: 'Delivered' },
                  { id: 'cancelled', label: 'Cancelled' },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setOrderStatusFilter(st.id);
                      if (st.id !== 'order confirmed') setOrderSubStatusFilter('all');
                    }}
                    className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-black transition ${
                      orderStatusFilter === st.id
                        ? 'bg-[#F85606] text-white'
                        : 'border border-slate-200 bg-slate-50 text-[#0B1E38] hover:bg-slate-100'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Order Confirmed Sub-Pills */}
              {orderStatusFilter === 'order confirmed' && (
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all' as const, label: 'All To Ship' },
                    { id: 'to_pack' as const, label: 'To Pack' },
                    { id: 'to_arrange_shipment' as const, label: 'To Arrange Shipment' },
                    { id: 'to_handover' as const, label: 'To Handover' },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setOrderSubStatusFilter(sub.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                        orderSubStatusFilter === sub.id
                          ? 'bg-[#0B1E38] text-white'
                          : 'bg-orange-50 text-[#F85606]'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Batch Process Dual-Mode Print Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50/60 px-3 py-2">
                <span className="text-[11px] font-black text-[#0B1E38]">
                  Batch Print ({selectedOrderIds.length > 0 ? `${selectedOrderIds.length} selected` : `all ${filteredCustomerOrders.length}`})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedOrderIds.length > 0
                        ? filteredCustomerOrders.filter((o) => selectedOrderIds.includes(o.orderId))
                        : filteredCustomerOrders;
                      if (!target.length) { onToast('No orders available to print.'); return; }
                      printBatchThermalLabels(target, settings);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0B1E38] px-2.5 py-1 text-[10px] font-black text-white"
                  >
                    <Printer className="h-3 w-3" /> 4×6 Thermal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedOrderIds.length > 0
                        ? filteredCustomerOrders.filter((o) => selectedOrderIds.includes(o.orderId))
                        : filteredCustomerOrders;
                      if (!target.length) { onToast('No orders available to print.'); return; }
                      printBatch4In1Sheet(target, settings, 'a4');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#F85606] px-2.5 py-1 text-[10px] font-black text-white"
                  >
                    <Printer className="h-3 w-3" /> 4-in-1 A4 Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedOrderIds.length > 0
                        ? filteredCustomerOrders.filter((o) => selectedOrderIds.includes(o.orderId))
                        : filteredCustomerOrders;
                      if (!target.length) { onToast('No orders available to print.'); return; }
                      printBatch4In1Sheet(target, settings, 'legal');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-black text-white"
                  >
                    <Printer className="h-3 w-3" /> 4-in-1 Legal
                  </button>
                </div>
              </div>

              {pathaoServerStatus ? (
                <div
                  className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    pathaoServerStatus.configured
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-amber-300 bg-amber-50 text-amber-950'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 shrink-0" />
                    {pathaoServerStatus.configured ? (
                      <span>
                        Pathao Courier API connected (Store ID: <strong>{pathaoServerStatus.storeId}</strong>) — send parcels in one click.
                      </span>
                    ) : (
                      <span>
                        Pathao Courier Secrets missing: {pathaoServerStatus.missingVars.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              ) : null}

              {filteredCustomerOrders.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">No orders found.</p>
              ) : (
                <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
                  {filteredCustomerOrders.map((o, idx) => {
                    const itemsText = (o.items || [])
                      .map((i) =>
                        i.variantSummary
                          ? `${i.title} [${i.variantSummary}] × ${i.qty}`
                          : `${i.title} × ${i.qty}`
                      )
                      .join(', ');
                    const isNew = newOrderIds.has(o.orderId);
                    const normalizedPhone = normalizeCustomerIdentifier(o.phone);
                    const blacklistEntry = fraudBlacklist.find(
                      (b) => normalizeCustomerIdentifier(b.identifier) === normalizedPhone
                    );
                    const isSendingThisPathao = sendingPathaoOrderId === o.orderId;
                    const isSentToPathao = Boolean(o.pathaoConsignmentId);
                    const pathaoError = pathaoOrderErrors[o.orderId];

                    return (
                      <div
                        key={o.orderId}
                        className={`rounded-lg border p-4 ${
                          blacklistEntry
                            ? 'border-red-400 bg-red-50/40'
                            : isNew
                            ? 'border-emerald-600 bg-emerald-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-slate-200 pb-2.5">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="checkbox"
                                checked={selectedOrderIds.includes(o.orderId)}
                                onChange={(e) =>
                                  setSelectedOrderIds((prev) =>
                                    e.target.checked
                                      ? [...prev, o.orderId]
                                      : prev.filter((id) => id !== o.orderId)
                                  )
                                }
                                className="h-4 w-4 cursor-pointer accent-[#F85606]"
                                aria-label={`Select order ${o.orderId}`}
                              />
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-700 tabular-nums">
                                #{idx + 1}
                              </span>
                              <strong className="font-mono-num text-sm text-slate-900">
                                {o.orderId}
                              </strong>
                              {isNew ? (
                                <span className="text-xs font-bold text-emerald-700">
                                  · New Order
                                </span>
                              ) : null}
                              {blacklistEntry || o.riskBlacklisted ? (
                                <span className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                                  <ShieldAlert className="h-3 w-3" />
                                  <span>High Risk – Blacklisted</span>
                                </span>
                              ) : o.riskLevel === 'high' ? (
                                <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800 ring-1 ring-red-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>{o.riskLabel || 'High Risk / Frequent Canceller'}</span>
                                </span>
                              ) : o.riskLevel === 'medium' ? (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>{o.riskLabel || 'Medium Risk'}</span>
                                </span>
                              ) : o.riskLevel === 'low' && o.riskLabel ? (
                                <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-300">
                                  <ShieldCheck className="h-3 w-3" />
                                  <span>{o.riskLabel}</span>
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">{o.date}</div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-[#0B1E38]">
                              {isOrderDelivered(o.status)
                                ? 'Delivered'
                                : isOrderCancelledOrReturned(o.status)
                                  ? 'Cancelled'
                                  : isOrderInShipment(o.status, o.pathaoConsignmentId)
                                    ? 'Shipment'
                                    : 'Order Confirmed'}
                            </span>
                            <div className="text-lg font-bold text-slate-900 tabular-nums">
                              ৳ {o.total}
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5 space-y-1 text-xs leading-relaxed text-slate-700">
                          <div>
                            <strong>Customer:</strong> {o.customerName} · <strong>Mobile:</strong>{' '}
                            <span className="tabular-nums">{o.phone}</span>
                          </div>
                          <div>
                            <strong>Address:</strong> {o.address}
                          </div>
                          <div>
                            <strong>Payment:</strong> {formatCleanPaymentText(o, 'en')} · <strong>Delivery:</strong>{' '}
                            {o.deliveryLabel || o.deliveryMethod}
                          </div>
                          <div className="pt-1 font-medium text-slate-900">Items: {itemsText}</div>
                          {o.affiliateRefCode ? (
                            <div className="pt-0.5 text-[11px] font-bold text-indigo-700">
                              Affiliate Ref: {o.affiliateRefCode} (Comm: ৳{o.affiliateCommissionAmount || 0} • {o.affiliateCommissionStatus || 'pending'})
                            </div>
                          ) : null}
                          {/* 3-Stage Order Lifecycle Buttons */}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(o.orderId, 'Order Confirmed')}
                              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold transition ${
                                isOrderConfirmedStage(o.status, o.pathaoConsignmentId)
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-600 hover:text-white'
                              }`}
                            >
                              Order Confirmed
                            </button>
                            <span className="text-slate-400">→</span>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(o.orderId, 'Shipment')}
                              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold transition ${
                                isOrderInShipment(o.status, o.pathaoConsignmentId)
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-600 hover:text-white'
                              }`}
                            >
                              Shipment
                            </button>
                            <span className="text-slate-400">→</span>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(o.orderId, 'Delivered')}
                              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold transition ${
                                isOrderDelivered(o.status)
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white'
                              }`}
                            >
                              Delivered
                            </button>
                          </div>
                        </div>

                        {/* Pathao Status / Consignment ID Badge */}
                        {isSentToPathao ? (
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                            <div className="flex flex-wrap items-center gap-2">
                              <Truck className="h-4 w-4 shrink-0 text-emerald-700" />
                              <span className="rounded bg-emerald-700 px-2 py-0.5 text-[11px] font-bold text-white">
                                Sent - ID: {o.pathaoConsignmentId}
                              </span>
                              <span className="rounded bg-emerald-200/70 px-1.5 py-0.5 text-[11px] font-bold text-emerald-900">
                                {o.pathaoStatus || 'Pending'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(o.pathaoConsignmentId || '');
                                  onToast('Pathao Consignment ID copied!');
                                } catch {
                                  onToast('Could not copy.');
                                }
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </button>
                          </div>
                        ) : (
                          <div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold text-slate-600">
                            <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-100 px-2 py-0.5">
                              <Truck className="h-3 w-3 text-slate-500" />
                              <span>
                                Pathao Status:{' '}
                                {pathaoError ? (
                                  <strong className="text-red-700">Failed</strong>
                                ) : (
                                  <strong className="text-slate-700">Pending</strong>
                                )}
                              </span>
                            </span>
                          </div>
                        )}

                        {pathaoError ? (
                          <div className="mt-2 flex items-start justify-between gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                            <span>{pathaoError}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setPathaoOrderErrors((prev) => {
                                  const next = { ...prev };
                                  delete next[o.orderId];
                                  return next;
                                })
                              }
                              className="shrink-0 cursor-pointer text-red-700 hover:text-red-900"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : null}

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrintSingleThermalLabel(o)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#0B1E38] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#F97316]"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Print 4×6 Label</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintSingleOrderVoucher(o)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Print Voucher</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSentToPathao || isSendingThisPathao}
                            onClick={() => handleTriggerPathaoForOrder(o)}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                              isSentToPathao
                                ? 'cursor-not-allowed border border-emerald-400 bg-emerald-100 text-emerald-900'
                                : 'cursor-pointer bg-orange-600 text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60'
                            }`}
                          >
                            {isSendingThisPathao ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : isSentToPathao ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Truck className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {isSendingThisPathao
                                ? 'Sending to Pathao...'
                                : isSentToPathao
                                ? 'Sent to Pathao'
                                : 'Send to Pathao'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFraudQuery(o.phone);
                              setActiveTab('fraud_checker');
                              onToast(`${o.phone} — Opened Fraud Checker.`);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            <span>Fraud Check</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setOrderToDelete(o)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Daily Order Collapsible Button */}
        <div className="overflow-hidden rounded-xl border border-teal-700 bg-white shadow-xs">
          <button
            type="button"
            onClick={handleToggleDailyOrders}
            aria-expanded={isDailyOrdersOpen}
            className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-bold text-white transition-colors ${
              isDailyOrdersOpen
                ? 'bg-teal-800'
                : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-teal-200">
                <DailyOrdersMultiIcon className="h-6 w-6" />
              </span>
              <span>ডেইলি অর্ডার (Daily Order)</span>
              <span className="rounded bg-white/25 px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                আজ: {todayOrders.length} টি
              </span>
            </div>
            {isDailyOrdersOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </button>

          {isDailyOrdersOpen ? (
            <div className="space-y-4 border-t border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="daily-order-date-filter" className="text-xs font-bold text-slate-700">
                  তারিখ বাছাই:
                </label>
                <input
                  id="daily-order-date-filter"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setDateFilter(todayISO)}
                  className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  আজ
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="cursor-pointer rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-300"
                >
                  সব তারিখ
                </button>
                <button
                  type="button"
                  onClick={() => onRefreshOrders(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>রিফ্রেশ</span>
                </button>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-950 tabular-nums">
                {dateFilter ? `তারিখ: ${dateFilter}` : 'সকল তারিখ'} — মোট অর্ডার: {dailySummaryOrders.length} টি
                {' | '}বিক্রিত পণ্য: {dailySoldSummary.totalQty} পিস
                {' | '}মোট টাকা: ৳ {dailySummaryTotal}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!dailySummaryOrders.length) {
                      onToast('প্রিন্ট করার মতো কোনো অর্ডার নেই।');
                      return;
                    }
                    printDailySummary(dailySummaryOrders, dateFilter, settings);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <FileText className="h-4 w-4" />
                  <span>ডেইলি সামারি প্রিন্ট</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintBatchThermalLabels}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B1E38] px-4 py-2 text-xs font-black text-white shadow-xs hover:bg-[#132c4f]"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print 4×6 Labels (1/sticker)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!dailySummaryOrders.length) { onToast('প্রিন্ট করার মতো কোনো অর্ডার নেই।'); return; }
                    printBatch4In1Sheet(dailySummaryOrders, settings, 'a4');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#F85606] px-4 py-2 text-xs font-black text-white shadow-xs hover:bg-[#e14b04]"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print 4-in-1 A4 Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!dailySummaryOrders.length) { onToast('প্রিন্ট করার মতো কোনো অর্ডার নেই।'); return; }
                    printBatch4In1Sheet(dailySummaryOrders, settings, 'legal');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-black text-white shadow-xs hover:bg-emerald-800"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print 4-in-1 Legal Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintAllDailyVouchers}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4" />
                  <span>এই তারিখের সব ভাউচার প্রিন্ট</span>
                </button>
              </div>

              {dailySummaryOrders.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">এই তারিখে কোনো অর্ডার নেই।</p>
              ) : (
                <div className="space-y-4">
                  {/* Sold Items Breakdown List */}
                  <div className="overflow-hidden rounded-lg border border-teal-200 bg-teal-50/40">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 bg-teal-100/70 px-3.5 py-2">
                      <h5 className="text-xs font-bold text-teal-950">
                        বিক্রিত পণ্যের তালিকা (Product Breakdown)
                      </h5>
                      <span className="rounded bg-teal-700 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                        মোট {dailySoldSummary.totalQty} পিস
                      </span>
                    </div>
                    <div className="overflow-x-auto bg-white">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700">
                          <tr>
                            <th className="border-b border-slate-200 px-3 py-2 font-bold">ক্রমিক</th>
                            <th className="border-b border-slate-200 px-3 py-2 font-bold">পণ্যের নাম</th>
                            <th className="border-b border-slate-200 px-3 py-2 text-right font-bold">
                              পরিমাণ (Quantity)
                            </th>
                            <th className="border-b border-slate-200 px-3 py-2 text-right font-bold">
                              মোট মূল্য
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {dailySoldSummary.items.map((item, idx) => (
                            <tr key={item.key} className="hover:bg-slate-50">
                              <td className="px-3 py-2 font-bold tabular-nums">{idx + 1}</td>
                              <td className="px-3 py-2">
                                <span className="font-semibold text-slate-900">{item.title}</span>
                                {item.variantSummary ? (
                                  <span className="ml-1.5 inline-block rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                                    {item.variantSummary}
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-teal-800 tabular-nums">
                                {item.qty} পিস
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-slate-900 tabular-nums">
                                ৳ {item.totalAmount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50 font-bold text-slate-900">
                          <tr className="border-t border-slate-300">
                            <td colSpan={2} className="px-3 py-2">
                              সর্বমোট বিক্রিত পণ্য
                            </td>
                            <td className="px-3 py-2 text-right text-teal-800 tabular-nums">
                              {dailySoldSummary.totalQty} পিস
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              ৳ {dailySoldSummary.totalAmount}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* Order-by-Order Table */}
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="border-b border-slate-200 px-3 py-2 font-bold">সিরিয়াল</th>
                          <th className="border-b border-slate-200 px-3 py-2 font-bold">অর্ডার আইডি</th>
                          <th className="border-b border-slate-200 px-3 py-2 font-bold">নাম ও মোবাইল</th>
                          <th className="border-b border-slate-200 px-3 py-2 font-bold">ঠিকানা</th>
                          <th className="border-b border-slate-200 px-3 py-2 text-right font-bold">মোট টাকা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {dailySummaryOrders.map((o, idx) => (
                          <tr key={o.orderId} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-bold tabular-nums">{idx + 1}</td>
                            <td className="px-3 py-2">
                              <div className="font-mono-num font-semibold text-slate-900">{o.orderId}</div>
                              <div className="text-[11px] text-slate-500">{o.date}</div>
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-semibold text-slate-900">{o.customerName}</div>
                              <div className="text-slate-600 tabular-nums">{o.phone}</div>
                            </td>
                            <td className="px-3 py-2 text-slate-700">{o.address}</td>
                            <td className="px-3 py-2 text-right font-bold text-slate-900 tabular-nums">
                              ৳ {o.total}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Admin Dashboard Quick Shortcuts Grid (visible on Dashboard tab) */}
      {activeTab === 'dashboard' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => handleTabSwitch('orders')}
              className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition-colors hover:border-[#F97316]"
            >
              <div>
                <div className="text-xs font-black text-[#0B1E38]">Manage Orders</div>
                <div className="text-[11px] text-slate-500">Print &amp; Send to Pathao</div>
              </div>
              <ShoppingBag className="h-5 w-5 text-[#F97316]" />
            </button>
            <button
              type="button"
              onClick={() => {
                setProductFormMode('create');
                setEditingProductRecord(null);
                handleTabSwitch('products');
                setProductFormMode('create');
              }}
              className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition-colors hover:border-[#F97316]"
            >
              <div>
                <div className="text-xs font-black text-[#0B1E38]">Add Product</div>
                <div className="text-[11px] text-slate-500">Sale price &amp; free delivery</div>
              </div>
              <Plus className="h-5 w-5 text-[#F97316]" />
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('analytics')}
              className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition-colors hover:border-[#F97316]"
            >
              <div>
                <div className="text-xs font-black text-[#0B1E38]">Live Analytics</div>
                <div className="text-[11px] text-slate-500">Visitors, views &amp; leads</div>
              </div>
              <BarChart3 className="h-5 w-5 text-[#F97316]" />
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('google_trends')}
              className="flex cursor-pointer items-center justify-between rounded-2xl border border-fuchsia-200 bg-fuchsia-50/70 p-3.5 text-left shadow-xs transition-colors hover:border-fuchsia-400 sm:col-span-3"
            >
              <div>
                <div className="text-xs font-black text-fuchsia-900">Check Google Trends BD</div>
                <div className="text-[11px] text-fuchsia-700">Research trending products in Bangladesh</div>
              </div>
              <TrendingUp className="h-5 w-5 text-fuchsia-600" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Tab: Gmail & Order Email Settings */}
      {activeTab === 'gmail_settings' ? (
        <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-xs ring-1 ring-red-200">
                <GmailMultiIcon className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Gmail &amp; Order Email Settings</h4>
                <p className="text-xs text-slate-600">
                  কাস্টমার অর্ডার করলেই এই Gmail-এ অটোমেটিক অর্ডার কনফার্মেশন ও ইনভয়েস ইমেইল যাবে।
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSendTestOrderEmail}
              disabled={isSendingTestEmail}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSendingTestEmail ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{isSendingTestEmail ? 'পাঠানো হচ্ছে...' : 'টেস্ট ইমেইল পাঠান (Test Email)'}</span>
            </button>
          </div>

          {emailServerStatus ? (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                emailServerStatus.configured
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-amber-300 bg-amber-50 text-amber-950'
              }`}
            >
              {emailServerStatus.configured ? (
                <span>
                  Gmail SMTP সংযুক্ত আছে ({emailServerStatus.gmailUserMasked})
                  {emailServerStatus.source === 'database' ? ' [Admin Saved]' : ' [Env Secret]'} → অর্ডার যাবে:{' '}
                  <strong>{emailServerStatus.recipientEmail}</strong>
                </span>
              ) : emailServerStatus.invalidGmailUser ? (
                <span>
                  Sender Gmail (<code className="rounded bg-white px-1 py-0.5 font-mono text-[11px]">GMAIL_USER</code>)-এর ইমেইল ফরম্যাট সঠিক নয় ({emailServerStatus.gmailUserMasked})। সঠিক Gmail ঠিকানা দিন (যেমন: trustedstore882@gmail.com)।
                </span>
              ) : (
                <span>
                  নিচের ফর্মে আপনার <strong>Sender Gmail</strong> ও ১৬-ডিজিটের <strong>Google App Password</strong> দিয়ে সেভ করুন। (অটোমেটিক স্পেস বাদ হয়ে যাবে এবং 535 BadCredentials সমস্যা দূর হবে।)
                </span>
              )}
            </div>
          ) : null}

          <form onSubmit={handleSaveGmailOrderEmail} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-800">
                  Sender Gmail (GMAIL_USER)
                </label>
                <input
                  type="email"
                  value={gmailSenderInput}
                  onChange={(e) => setGmailSenderInput(e.target.value)}
                  placeholder="trustedstore882@gmail.com"
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-800">
                  16-Digit Google App Password (GMAIL_PASS)
                </label>
                <input
                  type="password"
                  value={gmailAppPasswordInput}
                  onChange={(e) => setGmailAppPasswordInput(e.target.value)}
                  placeholder={
                    emailServerStatus?.hasAppPassword
                      ? '•••••••••••••• (Saved — enter new to replace)'
                      : 'abcd efgh ijkl mnop'
                  }
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
                />
                <p className="mt-1 text-[10px] font-medium text-slate-500">
                  স্পেস দিলেও স্বয়ংক্রিয়ভাবে মুছে সেভ হবে। সাধারণ Gmail পাসওয়ার্ড নয়, Google App Password ব্যবহার করুন।
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                Receiver Notification Email (অর্ডার কনফার্মেশন যেই Gmail-এ যাবে)
              </label>
              <input
                type="email"
                required
                value={settingsDraft.orderEmail ?? 'trustedstore882@gmail.com'}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, orderEmail: e.target.value })
                }
                placeholder="trustedstore882@gmail.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={isSavingGmailOnly}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                <span>{isSavingGmailOnly ? 'সেভ হচ্ছে...' : 'Gmail SMTP ও App Password সেভ করুন'}</span>
              </button>
              <button
                type="button"
                onClick={handleSendTestOrderEmail}
                disabled={isSendingTestEmail}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {isSendingTestEmail ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                <span>টেস্ট ইমেইল পাঠান</span>
              </button>
            </div>

            {testEmailFeedback ? (
              <p
                className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                  testEmailFeedback.ok
                    ? 'border-emerald-300 bg-white text-emerald-800'
                    : 'border-amber-300 bg-amber-50 text-amber-900'
                }`}
              >
                {testEmailFeedback.text}
              </p>
            ) : null}

            <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-900">Google App Password তৈরি ও 535 ত্রুটি সমাধানের নিয়ম:</strong>
              <div className="mt-1">
                ১. আপনার Google Account → Security → <strong>2-Step Verification</strong> চালু করুন।
              </div>
              <div>
                ২. নিচে <strong>App passwords</strong>-এ গিয়ে একটি নতুন ১৬-ডিজিটের পাসওয়ার্ড তৈরি করে উপরের বক্সে পেস্ট ও সেভ করুন।
              </div>
            </div>
          </form>
        </div>
      ) : null}

      {/* Tab: Customer Fraud Checker */}
      {activeTab === 'fraud_checker' ? (() => {
        const trimmedQ = fraudQuery.trim();
        const normalizedId = normalizeCustomerIdentifier(trimmedQ);
        const normalizedPhone = normalizeBdPhone(trimmedQ);
        const matchingOrders = trimmedQ
          ? orders.filter((o) => {
              const oPhone = normalizeBdPhone(o.phone);
              const oSender = normalizeBdPhone(o.senderNumber);
              const lowerQ = trimmedQ.toLowerCase();
              const phoneMatch =
                normalizedPhone.length >= 6 &&
                (oPhone.includes(normalizedPhone) || oSender.includes(normalizedPhone));
              const textMatch =
                (o.phone || '').toLowerCase().includes(lowerQ) ||
                (o.customerName || '').toLowerCase().includes(lowerQ) ||
                (o.address || '').toLowerCase().includes(lowerQ) ||
                (o.orderId || '').toLowerCase().includes(lowerQ);
              return phoneMatch || textMatch;
            })
          : [];

        const deliveredCount = matchingOrders.filter((o) =>
          /ডেলিভার্ড|delivered/i.test(o.status || '')
        ).length;
        const returnedCount = matchingOrders.filter((o) =>
          /রিটার্ন|ক্যানসেল|return|cancel|fraud/i.test(o.status || '')
        ).length;
        const totalSpent = matchingOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
        const activeBlacklistMatch = normalizedId
          ? fraudBlacklist.find(
              (b) => normalizeCustomerIdentifier(b.identifier) === normalizedId
            )
          : undefined;
        const canBlacklistIdentifier = normalizedId.length >= 4;

        return (
          <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-xs ring-1 ring-amber-200">
                  <FraudShieldMultiIcon className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Customer Fraud Checker</h4>
                  <p className="text-xs text-slate-700">
                    ফোন নম্বর বা ইমেইল দিয়ে নিজস্ব অর্ডার রেকর্ড ও ব্ল্যাকলিস্ট যাচাই করুন।
                  </p>
                </div>
              </div>
              <span className="rounded bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-300 tabular-nums">
                ব্ল্যাকলিস্ট: {fraudBlacklist.length} জন
              </span>
            </div>

            {/* Fraud Checker Settings Card (Pathao + Local + Optional External API) */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h5 className="text-xs font-black uppercase tracking-wide text-[#0B1E38]">
                    Fraud Checker &amp; Checkout Risk Settings
                  </h5>
                  <p className="text-[11px] text-slate-500">
                    Synced with your Pathao Merchant orders &amp; store history. External API keys are stored server-side only.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-800 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  Pathao + Local Active
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0B1E38]">
                  <span>Auto-Check Customer Risk at Checkout</span>
                  <input
                    type="checkbox"
                    checked={fraudAutoCheck}
                    onChange={async (e) => {
                      const val = e.target.checked;
                      setFraudAutoCheck(val);
                      await onSaveSettings(
                        { ...settings, fraudAutoCheckEnabled: val },
                        { promptCloud: false, successToast: 'Fraud auto-check updated.' }
                      );
                    }}
                    className="h-4 w-4 accent-[#0B1E38]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0B1E38]">
                  <span>Block Blacklisted Numbers at Checkout</span>
                  <input
                    type="checkbox"
                    checked={fraudBlockBl}
                    onChange={async (e) => {
                      const val = e.target.checked;
                      setFraudBlockBl(val);
                      await onSaveSettings(
                        { ...settings, fraudBlockBlacklisted: val },
                        { promptCloud: false, successToast: val ? 'Blacklisted numbers will be blocked.' : 'Blacklisted numbers will be flagged only.' }
                      );
                    }}
                    className="h-4 w-4 accent-red-600"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    External Fraud Checker API URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={fraudApiUrl}
                    onChange={(e) => setFraudApiUrl(e.target.value)}
                    placeholder="https://api.example.com/fraud-check"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#0B1E38]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    External API Key {fraudHasApiKey ? '(Saved securely)' : '(Optional)'}
                  </label>
                  <input
                    type="password"
                    value={fraudApiKeyInput}
                    onChange={(e) => setFraudApiKeyInput(e.target.value)}
                    placeholder={fraudHasApiKey ? '•••••••• (leave blank to keep)' : 'Enter API Key'}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#0B1E38]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingFraudApi}
                  onClick={async () => {
                    setSavingFraudApi(true);
                    try {
                      const res = await apiSaveFraudSettings(
                        {
                          apiUrl: fraudApiUrl.trim(),
                          apiKey: fraudApiKeyInput.trim() || undefined,
                        },
                        adminToken
                      );
                      if (res.ok) {
                        setFraudApiUrl(res.apiUrl || '');
                        setFraudHasApiKey(Boolean(res.hasApiKey));
                        setFraudApiKeyInput('');
                        onToast('Fraud API Settings saved securely.');
                      } else {
                        onToast(`Could not save URL: ${res.error || 'INVALID_URL'}`);
                      }
                    } finally {
                      setSavingFraudApi(false);
                    }
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B1E38] px-4 py-2 text-xs font-bold text-white hover:bg-[#143056] disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{savingFraudApi ? 'Saving...' : 'Save Fraud API Settings'}</span>
                </button>
              </div>
            </div>

            {/* Search Box + Live Check Button */}
            <div className="flex flex-wrap gap-2">
              <div className="flex min-w-[220px] flex-1 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 focus-within:border-slate-900">
                <Search className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={fraudQuery}
                  onChange={(e) => {
                    setFraudQuery(e.target.value);
                    setFraudLookupError('');
                  }}
                  placeholder="কাস্টমারের মোবাইল নম্বর (01XXXXXXXXX) বা ইমেইল লিখুন..."
                  className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
                {fraudQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFraudQuery('');
                      setFraudLookupResult(null);
                      setFraudLookupError('');
                    }}
                    className="ml-1 cursor-pointer text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                disabled={fraudLookupLoading || !fraudQuery.trim()}
                onClick={async () => {
                  const target = normalizeBdPhone(fraudQuery);
                  if (!/^01\d{9}$/.test(target)) {
                    setFraudLookupError('Please enter a valid 11-digit BD phone number (01XXXXXXXXX).');
                    return;
                  }
                  setFraudLookupLoading(true);
                  setFraudLookupError('');
                  try {
                    const res = await apiFraudLookup(target, adminToken);
                    if (res.ok && res.result) {
                      setFraudLookupResult(res.result);
                    } else {
                      setFraudLookupError(res.error || 'Could not complete fraud check.');
                    }
                  } finally {
                    setFraudLookupLoading(false);
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-black text-white shadow-xs hover:bg-orange-600 disabled:opacity-60"
              >
                {fraudLookupLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                <span>{fraudLookupLoading ? 'Checking...' : 'Check'}</span>
              </button>
            </div>

            {fraudLookupError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {fraudLookupError}
              </div>
            ) : null}

            {fraudLookupResult ? (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-[#0B1E38]">
                      Risk Report for <span className="font-mono">{fraudLookupResult.phone}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Pathao Matched: {fraudLookupResult.pathaoMatchedCount}
                      {fraudLookupResult.externalSummary ? ` · ${fraudLookupResult.externalSummary}` : ''}
                      {fraudLookupResult.externalError ? ` · ${fraudLookupResult.externalError}` : ''}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-black ${
                      fraudLookupResult.riskLevel === 'high'
                        ? 'bg-red-600 text-white'
                        : fraudLookupResult.riskLevel === 'medium'
                          ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                          : 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                    }`}
                  >
                    {fraudLookupResult.riskLabel}
                  </span>
                </div>
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span>Success Rate</span>
                  <span className="tabular-nums">{fraudLookupResult.successRate}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      fraudLookupResult.successRate >= 85
                        ? 'bg-emerald-500'
                        : fraudLookupResult.successRate >= 50
                          ? 'bg-amber-500'
                          : 'bg-red-600'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, fraudLookupResult.successRate))}%` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <span className="block text-[10px] font-bold text-slate-500">Total</span>
                    <strong className="text-base font-black text-[#0B1E38]">{fraudLookupResult.totalOrders}</strong>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-2">
                    <span className="block text-[10px] font-bold text-emerald-700">Delivered</span>
                    <strong className="text-base font-black text-emerald-800">{fraudLookupResult.deliveredCount}</strong>
                  </div>
                  <div className="rounded-lg bg-red-50 p-2">
                    <span className="block text-[10px] font-bold text-red-700">Cancelled / Return</span>
                    <strong className="text-base font-black text-red-800">{fraudLookupResult.cancelledCount}</strong>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="space-y-4">
                {trimmedQ ? (
                  <>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-center">
                        <span className="block text-[11px] font-bold text-blue-800">মোট অর্ডার</span>
                        <strong className="mt-0.5 block text-xl font-extrabold text-blue-950 tabular-nums">
                          {matchingOrders.length}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-center">
                        <span className="block text-[11px] font-bold text-emerald-800">ডেলিভার্ড</span>
                        <strong className="mt-0.5 block text-xl font-extrabold text-emerald-950 tabular-nums">
                          {deliveredCount}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center">
                        <span className="block text-[11px] font-bold text-red-800">
                          রিটার্ন / ক্যানসেল্ড
                        </span>
                        <strong className="mt-0.5 block text-xl font-extrabold text-red-950 tabular-nums">
                          {returnedCount}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-100 p-3 text-center">
                        <span className="block text-[11px] font-bold text-slate-700">মোট বিল</span>
                        <strong className="mt-0.5 block text-xl font-extrabold text-slate-900 tabular-nums">
                          ৳ {totalSpent}
                        </strong>
                      </div>
                    </div>

                    {canBlacklistIdentifier ? (
                      <div
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                          activeBlacklistMatch
                            ? 'border-red-400 bg-red-50'
                            : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="min-w-[200px] flex-1">
                          <div className="text-xs font-bold text-slate-900">
                            {activeBlacklistMatch ? (
                              <span className="text-red-700">
                                সতর্কতা: {normalizedId} ইতিমধ্যেই ব্ল্যাকলিস্টেড (কারণ:{' '}
                                {activeBlacklistMatch.note})
                              </span>
                            ) : (
                              <span>
                                আইডি: <strong>{normalizedId}</strong>
                              </span>
                            )}
                          </div>
                          {!activeBlacklistMatch ? (
                            <input
                              type="text"
                              value={fraudBlacklistNote}
                              onChange={(e) => setFraudBlacklistNote(e.target.value)}
                              placeholder="কারণ লিখুন (ঐচ্ছিক, যেমন: পার্সেল রিসিভ করেনি)..."
                              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                          ) : null}
                        </div>

                        <button
                          type="button"
                          disabled={isTogglingBlacklist}
                          onClick={async () => {
                            setIsTogglingBlacklist(true);
                            try {
                              await onToggleFraudBlacklist(
                                normalizedId,
                                !activeBlacklistMatch,
                                fraudBlacklistNote
                              );
                              if (!activeBlacklistMatch) setFraudBlacklistNote('');
                            } finally {
                              setIsTogglingBlacklist(false);
                            }
                          }}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${
                            activeBlacklistMatch
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-red-600 hover:bg-red-700'
                          }`}
                        >
                          <ShieldAlert className="h-4 w-4" />
                          <span>
                            {activeBlacklistMatch
                              ? 'Remove from Blacklist (Unblock)'
                              : 'Mark as Fraud / Blacklist'}
                          </span>
                        </button>
                      </div>
                    ) : null}

                    {matchingOrders.length > 0 ? (
                      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {matchingOrders.map((o) => (
                          <div
                            key={o.orderId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs"
                          >
                            <div>
                              <div className="font-bold text-slate-900">
                                {o.orderId} — {o.customerName} ({o.phone})
                              </div>
                              <div className="text-slate-600">
                                {o.date} · {o.address}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-800">
                                {o.status || 'নতুন'}
                              </span>
                              <strong className="text-slate-900 tabular-nums">৳ {o.total}</strong>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-5 text-center text-xs text-slate-500">
                        এই নম্বর বা ইমেইলের সাথে মিলে এমন কোনো পুরনো অর্ডার পাওয়া যায়নি।
                      </p>
                    )}
                  </>
                ) : (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-5 text-center text-xs text-slate-600">
                    কাস্টমারের অর্ডার ইতিহাস ও ফ্রড স্ট্যাটাস দেখতে উপরের সার্চ বক্সে মোবাইল নম্বর বা ইমেইল লিখুন।
                  </p>
                )}

                {/* Blacklist Directory */}
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <h5 className="text-xs font-bold text-slate-900">
                    ব্ল্যাকলিস্টেড কাস্টমার তালিকা ({fraudBlacklist.length} জন)
                  </h5>
                  {fraudBlacklist.length === 0 ? (
                    <p className="text-xs text-slate-500">এখনো কোনো কাস্টমার ব্ল্যাকলিস্ট করা হয়নি।</p>
                  ) : (
                    <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                      {fraudBlacklist.map((entry) => (
                        <div
                          key={entry.identifier}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <strong className="font-mono-num text-red-700">{entry.identifier}</strong>
                            <span className="ml-2 text-slate-600">— {entry.note}</span>
                            {entry.markedAt ? (
                              <span className="ml-2 text-[11px] text-slate-400">
                                ({entry.markedAt})
                              </span>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleFraudBlacklist(entry.identifier, false)}
                            className="cursor-pointer rounded bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-emerald-600 hover:text-white"
                          >
                            সরান (Unblock)
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
          </div>
        );
      })() : null}

      {/* Tab: Delivery Charges (Inside Chattogram ৳60 / Outside ৳120 / Free Min) */}
      {activeTab === 'delivery' ? (
        <div>
          <AdminDeliveryChargesCard
            settings={settings}
            onSave={async (partial) => {
              await onSaveSettings({ ...settings, ...partial });
            }}
          />
        </div>
      ) : null}

      {/* New Seller Center Sub-Views (Strictly NO Daraz University) */}
      {activeTab === 'affiliates' ? (
        <div>
          <AdminAffiliateManager
            adminToken={adminToken}
            settings={settings}
            onSaveSettings={async (partial) => {
              await onSaveSettings({ ...settings, ...partial });
            }}
          />
        </div>
      ) : null}

      {activeTab === 'cat_icons' ? (
        <div>
          <AdminCategoryIconsManager
            categories={categories}
            settings={settings}
            onSave={async (partial) => {
              await onSaveSettings({ ...settings, ...partial });
            }}
          />
        </div>
      ) : null}

      {activeTab === 'messages' ? (
        <div>
          <AdminMessagesHub adminToken={adminToken} />
        </div>
      ) : null}

      {activeTab === 'chat_settings' ? (
        <div>
          <AdminChatSettingsCard
            settings={settings}
            onSave={async (partial) => {
              await onSaveSettings({ ...settings, ...partial });
            }}
          />
        </div>
      ) : null}

      {activeTab === 'tools' ? (
        <div className="space-y-4">
          <h3 className="text-lg font-black text-[#0B1E38]">Seller Tools</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[
              { id: 'products' as const, label: 'Add / Manage Products', desc: '4-col grid & status tabs', color: 'bg-orange-50 text-[#F85606]', icon: Package },
              { id: 'cat_manage' as const, label: 'Categories & Subs', desc: 'Manage catalog structure', color: 'bg-blue-50 text-blue-600', icon: FolderTree },
              { id: 'cat_icons' as const, label: 'Category 3D Icons', desc: 'Photos or auto 3D icons', color: 'bg-indigo-50 text-indigo-600', icon: Star },
              { id: 'delivery' as const, label: 'Delivery Charges', desc: 'Chattogram ৳60 / Out ৳120', color: 'bg-emerald-50 text-emerald-600', icon: Truck },
              { id: 'affiliates' as const, label: 'Affiliate & Payouts', desc: 'Commissions & bKash/Nagad', color: 'bg-amber-50 text-amber-600', icon: BadgePercent },
              { id: 'announcement' as const, label: 'Banner & Offer Bar', desc: 'Hero slides & ticker', color: 'bg-rose-50 text-rose-600', icon: Megaphone },
              { id: 'analytics' as const, label: 'Business Advisor', desc: 'Hourly trend & ranking', color: 'bg-sky-50 text-sky-600', icon: BarChart3 },
              { id: 'pathao_settings' as const, label: 'Pathao Courier API', desc: 'Credentials & Store ID', color: 'bg-slate-100 text-[#0B1E38]', icon: Truck },
              { id: 'gmail_settings' as const, label: 'Gmail SMTP', desc: 'Order invoice emails', color: 'bg-red-50 text-red-600', icon: Mail },
              { id: 'fraud_checker' as const, label: 'Fraud Checker', desc: 'Risk list & returns', color: 'bg-purple-50 text-purple-600', icon: ShieldAlert },
              { id: 'promo_manage' as const, label: 'Vouchers & Coupons', desc: 'Discount codes', color: 'bg-teal-50 text-teal-600', icon: Percent },
              { id: 'image_link' as const, label: 'Product Photo Upload Link', desc: 'Image links & upload helper', color: 'bg-cyan-50 text-cyan-600', icon: ImagePlus },
              { id: 'variants' as const, label: 'Variant Setup', desc: 'Colors, sizes & options', color: 'bg-violet-50 text-violet-600', icon: Palette },
              { id: 'highlight' as const, label: 'Highlight Product Setting', desc: 'Top featured product order', color: 'bg-amber-50 text-amber-600', icon: Sparkles },
              { id: 'reviews' as const, label: 'Customer Reviews Management', desc: 'Approve & manage reviews', color: 'bg-yellow-50 text-yellow-600', icon: Star },
              { id: 'settings' as const, label: 'Store Settings', desc: 'Shop info & password', color: 'bg-slate-100 text-slate-700', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabSwitch(item.id)}
                  className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:border-[#F85606]"
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-xs font-black text-[#0B1E38]">{item.label}</div>
                    <div className="text-[10px] font-medium text-slate-500">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {activeTab === 'me' ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-2xl bg-gradient-to-r from-[#0B1E38] to-[#16335b] p-5 text-white">
            <p className="text-xs font-bold text-orange-300">SELLER CENTER</p>
            <h3 className="mt-0.5 text-lg font-black">{settings.shopName || 'Trusted Shop'}</h3>
            <p className="text-xs text-slate-300">{settings.shopAddress || 'Trusted Shop, Oxygen, Chattogram'}</p>
          </div>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {[
              { label: 'Store Settings & Password', tab: 'settings' as const, icon: Settings },
              { label: 'Chat Settings & Quick Replies', tab: 'chat_settings' as const, icon: MessageSquare },
              { label: 'Delivery Charges (৳60 / ৳120)', tab: 'delivery' as const, icon: Truck },
              { label: 'Pathao Courier API', tab: 'pathao_settings' as const, icon: Send },
              { label: 'Gmail & Order Email SMTP', tab: 'gmail_settings' as const, icon: Mail },
              { label: 'Affiliate Program & Payouts', tab: 'affiliates' as const, icon: BadgePercent },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => handleTabSwitch(row.tab)}
                  className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left text-xs font-black text-[#0B1E38] hover:bg-slate-50"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-[#F85606]" />
                    {row.label}
                  </span>
                  <ChevronDown className="h-4 w-4 -rotate-90 text-slate-400" />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3 text-xs font-black text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" /> Logout Admin Panel
          </button>
        </div>
      ) : null}

      {/* Tab: Store Settings — 6 Collapsible Clickable Cards (collapsed by default) */}
      {activeTab === 'settings' ? (
        <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
          <div className="mb-1">
            <h3 className="text-base font-black text-[#0B1E38]">Store Settings</h3>
            <p className="text-xs text-slate-500">
              Click any card below to expand and update that section independently.
            </p>
          </div>

          {/* Card 1: Shop Info & Payment Numbers */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setOpenSettingsCard((prev) => (prev === 'shop' ? null : 'shop'))}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 ring-1 ring-blue-200">
                  <UserSetupMultiIcon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-black text-[#0B1E38]">Shop Info & Payment Numbers</h4>
                  <p className="truncate text-[11px] text-slate-500">
                    Shop name, WhatsApp, bKash/Nagad number, address, site URL & font size
                  </p>
                </div>
              </div>
              {openSettingsCard === 'shop' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#F97316]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>
            {openSettingsCard === 'shop' && (
              <form onSubmit={handleSaveShopInfoOnly} className="space-y-3 border-t border-slate-100 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      দোকানের নাম (হেডার টাইটেল)
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsDraft.shopName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, shopName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      WhatsApp নম্বর (অটো অর্ডার নোটিফিকেশন ও হেল্প - 880 সহ)
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsDraft.waNumber}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, waNumber: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      বিকাশ / নগদ পেমেন্ট নম্বর
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsDraft.merchantNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, merchantNumber: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      দোকানের সম্পূর্ণ ঠিকানা (ইনভয়েসের জন্য)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.shopAddress}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, shopAddress: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Shop Address (English — Optional)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.shopAddressEn || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, shopAddressEn: e.target.value })
                      }
                      placeholder="e.g. Mirpur-10, Dhaka, Bangladesh"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Shop Address (বাংলা — Optional)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.shopAddressBn || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, shopAddressBn: e.target.value })
                      }
                      placeholder="যেমন: মিরপুর-১০, ঢাকা, বাংলাদেশ"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      ওয়েবসাইট URL (QR কোড / বারকোড স্ক্যানের জন্য)
                    </label>
                    <input
                      type="url"
                      value={settingsDraft.siteUrl === 'https://workers.dev' ? '' : settingsDraft.siteUrl}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, siteUrl: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      শপের ফন্ট সাইজ
                    </label>
                    <select
                      value={String(settingsDraft.fontScale || 100)}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, fontScale: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="92">ছোট</option>
                      <option value="100">মাঝারি (ডিফল্ট)</option>
                      <option value="110">বড়</option>
                      <option value="120">আরও বড়</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSavingShopInfo}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isSavingShopInfo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>{isSavingShopInfo ? 'Saving...' : 'Save Shop Info'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Card 2: Gmail Order Notification */}
          <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setOpenSettingsCard((prev) => (prev === 'gmail' ? null : 'gmail'))}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-emerald-50/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200">
                  <Mail className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-black text-[#0B1E38]">Gmail Order Notification</h4>
                  <p className="truncate text-[11px] text-slate-500">
                    Order confirmation email recipient & test email check
                  </p>
                </div>
              </div>
              {openSettingsCard === 'gmail' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>
            {openSettingsCard === 'gmail' && (
              <form onSubmit={handleSaveGmailRecipientOnly} className="space-y-3 border-t border-emerald-100 bg-emerald-50/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    অর্ডার কনফার্মেশন যেই Gmail-এ যাবে
                  </label>
                  <button
                    type="button"
                    onClick={handleSendTestOrderEmail}
                    disabled={isSendingTestEmail}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-600 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSendingTestEmail ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" />
                    )}
                    <span>{isSendingTestEmail ? 'Sending...' : 'Test Email'}</span>
                  </button>
                </div>
                <input
                  type="email"
                  value={settingsDraft.orderEmail ?? 'trustedstore882@gmail.com'}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, orderEmail: e.target.value })
                  }
                  placeholder="trustedstore882@gmail.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                {emailServerStatus?.configured ? (
                  <p className="text-xs font-semibold text-emerald-800">
                    Gmail SMTP সংযুক্ত আছে ({emailServerStatus.gmailUserMasked}) → অর্ডার ইমেইল যাবে:{' '}
                    <strong>{emailServerStatus.recipientEmail}</strong>
                  </p>
                ) : emailServerStatus?.invalidGmailUser ? (
                  <p className="text-xs font-semibold text-red-700">
                    Sender Gmail-এর ইমেইল ফরম্যাট সঠিক নয় ({emailServerStatus.gmailUserMasked}) — Gmail &amp; Order Email Settings থেকে আপডেট করুন।
                  </p>
                ) : emailServerStatus ? (
                  <p className="text-xs text-slate-600">
                    Gmail ও ১৬-ডিজিটের App Password সেট করতে{' '}
                    <button
                      type="button"
                      onClick={() => handleTabSwitch('gmail_settings')}
                      className="cursor-pointer font-bold text-emerald-700 underline"
                    >
                      Gmail &amp; Order Email Settings
                    </button>{' '}
                    ট্যাবে যান।
                  </p>
                ) : null}
                {testEmailFeedback ? (
                  <p
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold ${
                      testEmailFeedback.ok
                        ? 'border-emerald-300 bg-white text-emerald-800'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {testEmailFeedback.text}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={isSavingGmailRecipient}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isSavingGmailRecipient ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>{isSavingGmailRecipient ? 'Saving...' : 'Save Gmail Settings'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Card 3: Social Links & Follow Discount */}
          <div className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setOpenSettingsCard((prev) => (prev === 'social' ? null : 'social'))}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-orange-50/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1E38] text-[#F97316]">
                  <ExternalLink className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-black text-[#0B1E38]">Social Links & Follow Discount</h4>
                  <p className="truncate text-[11px] text-slate-500">
                    Facebook, YouTube URLs & checkout follow discount %
                  </p>
                </div>
              </div>
              {openSettingsCard === 'social' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#F97316]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>
            {openSettingsCard === 'social' && (
              <div className="space-y-3 border-t border-orange-100 bg-orange-50/30 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#0B1E38]">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#1877F2] text-white">
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-white" aria-hidden="true">
                          <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
                        </svg>
                      </span>
                      <span>Facebook Page URL</span>
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.facebookUrl || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, facebookUrl: e.target.value })
                      }
                      placeholder="https://facebook.com/yourpage"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#0B1E38]">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FF0000] text-white">
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-white" aria-hidden="true">
                          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                        </svg>
                      </span>
                      <span>YouTube Channel URL</span>
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.youtubeUrl || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, youtubeUrl: e.target.value })
                      }
                      placeholder="https://youtube.com/@yourchannel"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-orange-200 bg-white px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(settingsDraft.socialFollowDiscountEnabled)}
                      onClick={() =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          socialFollowDiscountEnabled: !prev.socialFollowDiscountEnabled,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        settingsDraft.socialFollowDiscountEnabled ? 'bg-[#F97316]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                          settingsDraft.socialFollowDiscountEnabled
                            ? 'translate-x-5.5'
                            : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                    <div>
                      <p className="text-xs font-black text-[#0B1E38]">
                        Enable Social Follow Discount at Checkout
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {settingsDraft.socialFollowDiscountEnabled
                          ? 'Active — customers get the discount after clicking both links at checkout.'
                          : 'Disabled — Follow Discount box is hidden at checkout.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-[#0B1E38]">Discount (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      step={1}
                      value={String(settingsDraft.socialFollowDiscountPercent ?? 5)}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          socialFollowDiscountPercent: Math.min(
                            50,
                            Math.max(0, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-black text-[#F97316] outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSaveSocialSettings}
                  disabled={isSavingSocialSettings}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-5 py-2.5 text-xs font-black text-white transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSavingSocialSettings ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>{isSavingSocialSettings ? 'Saving...' : 'Save Social Settings'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Card 4: Hero Banner & Announcement Bar */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setOpenSettingsCard((prev) => (prev === 'banner' ? null : 'banner'))}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 ring-1 ring-amber-200">
                  <Megaphone className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-black text-[#0B1E38]">Hero Banner & Announcement Bar</h4>
                  <p className="truncate text-[11px] text-slate-500">
                    Top scrolling announcement bar & Slide 1, Slide 2, Slide 3 promo banners
                  </p>
                </div>
              </div>
              {openSettingsCard === 'banner' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#F97316]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>
            {openSettingsCard === 'banner' && (
              <div className="border-t border-slate-100 p-4">
                <AdminPromoBannersSection
                  settingsDraft={settingsDraft}
                  onChangeDraft={setSettingsDraft}
                  onToast={onToast}
                  onSave={handleSaveHeroBannerSettings}
                  isSaving={isSavingHeroBanner}
                />
              </div>
            )}
          </div>

          {/* Card 5: Google Apps Script Setup */}
          <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setOpenSettingsCard((prev) => (prev === 'script' ? null : 'script'))}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-indigo-50/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 ring-1 ring-indigo-200">
                  <ScriptMultiIcon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-black text-[#0B1E38]">Google Apps Script Setup</h4>
                  <p className="truncate text-[11px] text-slate-500">
                    Google Sheet & auto WhatsApp Web App URL and Code.gs viewer
                  </p>
                </div>
              </div>
              {openSettingsCard === 'script' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-indigo-600" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>
            {openSettingsCard === 'script' && (
              <form onSubmit={handleSaveScriptUrlOnly} className="space-y-3 border-t border-indigo-100 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Google Apps Script Web App URL (অর্ডার Google Sheet ও অটো WhatsApp-এর জন্য)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowScriptCode((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>{showScriptCode ? 'সার্ভার কোড লুকান' : 'Code.gs কোড দেখুন'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={settingsDraft.googleScriptUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, googleScriptUrl: e.target.value })
                  }
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <p className="text-xs text-slate-500">
                  কাস্টমার অর্ডার কনফার্ম করলেই সার্ভার প্রক্সির মাধ্যমে Google Sheet-এ অর্ডার জমা হবে এবং আপনার WhatsApp-এ নোটিফিকেশন যাবে।
                </p>
                {showScriptCode ? (
                  <div className="rounded-lg border border-slate-300 bg-slate-900 p-3 text-slate-100">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">
                        Google Apps Script (Code.gs)
                      </span>
                      <button
                        type="button"
                        onClick={copyAppsScript}
                        className="inline-flex cursor-pointer items-center gap-1 rounded bg-slate-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-600"
                      >
                        {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedCode ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                      </button>
                    </div>
                    <pre className="max-h-56 overflow-auto font-mono text-[11px] leading-relaxed text-slate-200">
                      {GOOGLE_APPS_SCRIPT_CODE}
                    </pre>
                  </div>
                ) : null}
                <button
                  type="submit"
                  disabled={isSavingScriptUrl}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {isSavingScriptUrl ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>{isSavingScriptUrl ? 'Saving...' : 'Save Script URL'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Card 6: Change Admin Password */}
          <div className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setOpenSettingsCard((prev) => (prev === 'password' ? null : 'password'))}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-amber-50/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 ring-1 ring-amber-200">
                  <PasswordKeyMultiIcon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-black text-[#0B1E38]">Change Admin Password</h4>
                  <p className="truncate text-[11px] text-slate-500">
                    Update your Admin Panel login password
                  </p>
                </div>
              </div>
              {openSettingsCard === 'password' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>
            {openSettingsCard === 'password' && (
              <form
                onSubmit={handlePasswordSubmit}
                autoComplete="off"
                className="space-y-3 border-t border-amber-100 bg-amber-50/20 p-4"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      বর্তমান পাসওয়ার্ড
                    </label>
                    <input
                      type="password"
                      value={pwCurrent}
                      onChange={(e) => setPwCurrent(e.target.value)}
                      autoComplete="off"
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      নতুন পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর)
                    </label>
                    <input
                      type="password"
                      value={pwNew}
                      onChange={(e) => setPwNew(e.target.value)}
                      autoComplete="new-password"
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      নতুন পাসওয়ার্ড আবার লিখুন
                    </label>
                    <input
                      type="password"
                      value={pwConfirm}
                      onChange={(e) => setPwConfirm(e.target.value)}
                      autoComplete="new-password"
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-slate-800"
                >
                  Change Password
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}

      {/* Tab: Header, Banner & Footer */}
      {activeTab === 'catalog' ? (
        <form onSubmit={handleCatalogSubmit} className="mt-5 space-y-4 border-t border-slate-200 pt-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100">
              <PaletteMultiIcon className="h-4 w-4" />
            </span>
            <h4 className="text-sm font-bold text-slate-900">লোগো ও হেডার সেটআপ</h4>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                দোকানের লোগো আপলোড (ইমেজ)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setLogoFile(file);
                  if (file) {
                    setLogoUrlInput('');
                    setRmLogo(false);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={logoUrlInput}
                onChange={(e) => {
                  setLogoUrlInput(e.target.value);
                  if (e.target.value.trim()) setRmLogo(false);
                }}
                placeholder="অথবা লোগোর Image URL (Cloudinary লিংক)..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={rmLogo}
                  onChange={(e) => {
                    setRmLogo(e.target.checked);
                    if (e.target.checked) {
                      setLogoFile(null);
                      setLogoUrlInput('');
                    }
                  }}
                />
                বর্তমান লোগো মুছে ফেলুন
              </label>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                হেডার ট্যাগলাইন লেখা (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={settingsDraft.headerTagline}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, headerTagline: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Header Tagline (English — Optional)
              </label>
              <input
                type="text"
                value={settingsDraft.headerTaglineEn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, headerTaglineEn: e.target.value })
                }
                placeholder="Fast & Trusted Online Shopping"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Header Tagline (বাংলা — Optional)
              </label>
              <input
                type="text"
                value={settingsDraft.headerTaglineBn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, headerTaglineBn: e.target.value })
                }
                placeholder="দ্রুত ও বিশ্বস্ত অনলাইন শপিং"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-slate-200 pt-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 ring-1 ring-violet-200">
              <BannerMultiIcon className="h-4 w-4" />
            </span>
            <h4 className="text-sm font-bold text-slate-900">ব্যানার ও ক্যাটাগরি সেটআপ</h4>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ব্যানার দেখাবেন কি না?
              </label>
              <select
                value={settingsDraft.showBanner}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    showBanner: e.target.value === 'no' ? 'no' : 'yes',
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="yes">হ্যাঁ, দেখান</option>
                <option value="no">না, লুকিয়ে রাখুন</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ব্যানার পিকচার আপলোড (1000x200)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setBannerFile(file);
                  if (file) {
                    setBannerUrlInput('');
                    setRmBanner(false);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={bannerUrlInput}
                onChange={(e) => {
                  setBannerUrlInput(e.target.value);
                  if (e.target.value.trim()) setRmBanner(false);
                }}
                placeholder="অথবা ব্যানারের Image URL (Cloudinary লিংক)..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={rmBanner}
                  onChange={(e) => {
                    setRmBanner(e.target.checked);
                    if (e.target.checked) {
                      setBannerFile(null);
                      setBannerUrlInput('');
                    }
                  }}
                />
                বর্তমান ব্যানার ছবি মুছে ফেলুন
              </label>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">ব্যানারের লেখা</label>
              <input
                type="text"
                value={settingsDraft.bannerText}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, bannerText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Banner Text (English — Optional)
              </label>
              <input
                type="text"
                value={settingsDraft.bannerTextEn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, bannerTextEn: e.target.value })
                }
                placeholder="Flash Sale — Up to 40% Off!"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Banner Text (বাংলা — Optional)
              </label>
              <input
                type="text"
                value={settingsDraft.bannerTextBn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, bannerTextBn: e.target.value })
                }
                placeholder="বিশেষ ছাড় — ৪০% পর্যন্ত ডিসকাউন্ট!"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                &apos;সকল প্রোডাক্ট&apos; বাটনের নাম
              </label>
              <input
                type="text"
                value={settingsDraft.allCatLabel}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, allCatLabel: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <AdminPromoBannersSection
            settingsDraft={settingsDraft}
            onChangeDraft={setSettingsDraft}
            onToast={onToast}
            onSave={handleSaveHeroBannerSettings}
            isSaving={isSavingHeroBanner}
          />

          <div className="flex items-center gap-2 border-t border-slate-200 pt-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 ring-1 ring-rose-200">
              <QrFooterMultiIcon className="h-4 w-4" />
            </span>
            <h4 className="text-sm font-bold text-slate-900">ফুটার ও QR কোড সেটআপ</h4>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ফুটার পিকচার/ব্যানার (ঐচ্ছিক)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setFooterFile(file);
                  if (file) {
                    setFooterUrlInput('');
                    setRmFooter(false);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={footerUrlInput}
                onChange={(e) => {
                  setFooterUrlInput(e.target.value);
                  if (e.target.value.trim()) setRmFooter(false);
                }}
                placeholder="অথবা ফুটারের Image URL (Cloudinary লিংক)..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={rmFooter}
                  onChange={(e) => {
                    setRmFooter(e.target.checked);
                    if (e.target.checked) {
                      setFooterFile(null);
                      setFooterUrlInput('');
                    }
                  }}
                />
                বর্তমান ফুটার ছবি মুছে ফেলুন
              </label>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ফুটার লেখা (কপিরাইট বা দোকানের তথ্য)
              </label>
              <input
                type="text"
                value={settingsDraft.footerText}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, footerText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Footer Text (English — Optional)
              </label>
              <input
                type="text"
                value={settingsDraft.footerTextEn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, footerTextEn: e.target.value })
                }
                placeholder="All rights reserved by Trusted Shop."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Footer Text (বাংলা — Optional)
              </label>
              <input
                type="text"
                value={settingsDraft.footerTextBn || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, footerTextBn: e.target.value })
                }
                placeholder="সর্বস্বত্ব সংরক্ষিত — ট্রাস্টেড শপ।"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                QR কোড ছবি আপলোড (খালি রাখলে ওয়েবসাইট URL থেকে অটো QR তৈরি হবে)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setQrFile(file);
                  if (file) {
                    setQrUrlInput('');
                    setRmQr(false);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={qrUrlInput}
                onChange={(e) => {
                  setQrUrlInput(e.target.value);
                  if (e.target.value.trim()) setRmQr(false);
                }}
                placeholder="অথবা QR ছবির Image URL (Cloudinary লিংক)..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={rmQr}
                  onChange={(e) => {
                    setRmQr(e.target.checked);
                    if (e.target.checked) {
                      setQrFile(null);
                      setQrUrlInput('');
                    }
                  }}
                />
                কাস্টম QR মুছে অটো QR ব্যবহার করুন
              </label>
            </div>
            <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
              ফাইল আপলোডের ক্ষেত্রে ২০০ KB-এর নিচের ছবি দিন অথবা নিচের বক্সে যেকোনো Cloudinary Image URL পেস্ট করুন।
            </div>
          </div>

          <button
            type="submit"
            className="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            হেডার, ব্যানার ও ফুটার সেভ করুন
          </button>
        </form>
      ) : null}

      {/* Tab: Products Management */}
      {activeTab === 'products' ? (
        <div className="space-y-5">
          {productFormMode ? (
            <AdminProductForm
              mode={productFormMode}
              initialProduct={productFormMode === 'edit' ? editingProductRecord : null}
              categories={categories}
              subCategories={subCategories}
              variantPresets={variantPresets}
              enableVariants={settings.enableVariants !== false}
              adminToken={adminToken}
              onSave={handleSaveModernProductForm}
              onSaveVariantPresets={onSaveVariantPresets}
              onCancel={() => {
                setProductFormMode(null);
                setEditingProductRecord(null);
              }}
              showNotice={(msg) => onToast(msg)}
            />
          ) : (() => {
            const q = adminProductSearch.trim().toLowerCase();
            const filteredAdminProducts = products
              .filter((p) => {
                const isDeleted = Boolean(p.deletedAt);
                if (productStatusTab === 'deleted' && !isDeleted) return false;
                if (productStatusTab !== 'deleted' && isDeleted) return false;
                if (productStatusTab === 'active' && p.status === 'Inactive') return false;
                if (productStatusTab === 'inactive' && p.status !== 'Inactive') return false;
                if (productStatusTab === 'oos' && (typeof p.stock !== 'number' || p.stock > 0)) return false;
                if (productStatusTab === 'free_delivery' && !p.isFreeDelivery) return false;
                if (homeFilterTab === 'home_only' && p.showOnHome === false) return false;
                const catOk =
                  adminProductCategory === 'all' || p.category === adminProductCategory;
                if (!catOk) return false;
                if (!q) return true;
                return (
                  p.title.toLowerCase().includes(q) ||
                  (p.titleEn || '').toLowerCase().includes(q) ||
                  (p.titleBn || '').toLowerCase().includes(q) ||
                  (p.category || '').toLowerCase().includes(q) ||
                  (p.sku || '').toLowerCase().includes(q) ||
                  String(p.price).includes(q)
                );
              })
              .sort((a, b) => {
                const aHome = a.showOnHome !== false;
                const bHome = b.showOnHome !== false;
                if (homeFilterTab === 'home_only' || (aHome && bHome)) {
                  const oa =
                    typeof a.homeOrder === 'number' && a.homeOrder > 0
                      ? a.homeOrder
                      : Number.MAX_SAFE_INTEGER;
                  const ob =
                    typeof b.homeOrder === 'number' && b.homeOrder > 0
                      ? b.homeOrder
                      : Number.MAX_SAFE_INTEGER;
                  if (oa !== ob) return oa - ob;
                }
                return 0;
              });
            return (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-base font-black text-[#0B1E38]">
                      {adminProductCategory === 'all' ? 'All Products' : adminProductCategory} (
                      {filteredAdminProducts.length})
                    </h4>
                    <p className="text-xs text-slate-500">
                      Select a category on the left to quickly browse, edit, or apply timed discounts.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProductRecord(null);
                      setProductFormMode('create');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#F97316]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Product</span>
                  </button>
                </div>

                <div className="flex flex-col gap-4 md:flex-row">
                  {/* Left Sidebar Category List (Synced with Storefront) */}
                  <nav
                    aria-label="Product categories"
                    className="shrink-0 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2 md:w-56"
                  >
                    <p className="px-2.5 pt-1 pb-2 text-[10px] font-black tracking-wider text-slate-500 uppercase">
                      Categories
                    </p>
                    <div className="flex gap-1.5 overflow-x-auto pb-1 md:flex-col md:overflow-x-visible md:pb-0">
                      <button
                        type="button"
                        onClick={() => setAdminProductCategory('all')}
                        className={`flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold transition-colors md:w-full ${
                          adminProductCategory === 'all'
                            ? 'bg-[#0B1E38] text-white shadow-xs'
                            : 'text-slate-700 hover:bg-white hover:text-[#F97316]'
                        }`}
                      >
                        <span className="truncate">All Products</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                            adminProductCategory === 'all'
                              ? 'bg-[#F97316] text-white'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {products.length}
                        </span>
                      </button>

                      {categories.map((cat) => {
                        const count = products.filter((p) => p.category === cat).length;
                        const active = adminProductCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setAdminProductCategory(cat)}
                            className={`flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold transition-colors md:w-full ${
                              active
                                ? 'bg-[#0B1E38] text-white shadow-xs'
                                : 'text-slate-700 hover:bg-white hover:text-[#F97316]'
                            }`}
                          >
                            <span className="truncate">{cat}</span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                                active
                                  ? 'bg-[#F97316] text-white'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </nav>

                  {/* Right Product 4-Tile Compact Grid */}
                  <div className="min-w-0 flex-1 space-y-3">
                    {/* Home Page Curation Filter: All Products | Shown on Home */}
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHomeFilterTab('all')}
                        className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-black transition ${
                          homeFilterTab === 'all'
                            ? 'bg-[#0B1E38] text-white'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        All Products
                      </button>
                      <button
                        type="button"
                        onClick={() => setHomeFilterTab('home_only')}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black transition ${
                          homeFilterTab === 'home_only'
                            ? 'bg-emerald-600 text-white'
                            : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        <Home className="h-3 w-3" />
                        Shown on Home
                      </button>
                    </div>

                    {/* 5 Status Tabs: Active | Inactive | Out of Stock | Free Delivery | Deleted */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {[
                        { id: 'active' as const, label: 'Active' },
                        { id: 'inactive' as const, label: 'Inactive' },
                        { id: 'oos' as const, label: 'Out of Stock' },
                        { id: 'free_delivery' as const, label: 'Free Delivery' },
                        { id: 'deleted' as const, label: 'Deleted' },
                      ].map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setProductStatusTab(st.id)}
                          className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-black transition ${
                            productStatusTab === st.id
                              ? 'bg-[#F85606] text-white'
                              : 'border border-slate-200 bg-slate-50 text-[#0B1E38] hover:bg-slate-100'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    {/* Instant Real-Time Search Bar */}
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 focus-within:border-[#0B1E38] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0B1E38]/10">
                      <Search className="h-4 w-4 shrink-0 text-[#F97316]" />
                      <input
                        type="text"
                        value={adminProductSearch}
                        onChange={(e) => setAdminProductSearch(e.target.value)}
                        placeholder="Search products by name, SKU, category or price..."
                        className="w-full bg-transparent text-xs font-semibold text-[#0B1E38] outline-none placeholder:text-slate-400"
                      />
                      {adminProductSearch ? (
                        <button
                          type="button"
                          onClick={() => setAdminProductSearch('')}
                          aria-label="Clear search"
                          className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>

                    {filteredAdminProducts.length === 0 ? (
                      <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-center">
                        <Package className="mb-2 h-7 w-7 text-slate-300" />
                        <p className="text-sm font-bold text-slate-600">
                          {adminProductSearch
                            ? `No products found for "${adminProductSearch}".`
                            : `No products in "${adminProductCategory}" yet.`}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setAdminProductCategory('all');
                            setAdminProductSearch('');
                          }}
                          className="mt-2 cursor-pointer text-xs font-bold text-[#F97316] hover:underline"
                        >
                          Show all products
                        </button>
                      </div>
                    ) : (
                      <div className="grid max-h-[580px] grid-cols-4 gap-2 overflow-y-auto pr-1">
                        {filteredAdminProducts.map((p) => {
                          const pricing = getProductPricing(p);
                          const openEdit = () => {
                            setEditingProductRecord(p);
                            setProductFormMode('edit');
                          };
                          return (
                            <div
                              key={p.id}
                              onClick={openEdit}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openEdit();
                                }
                              }}
                              title={`Edit ${p.title}`}
                              className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-[#F97316] hover:shadow-sm active:scale-[0.98]"
                            >
                              {/* Square Thumbnail */}
                              <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                                {p.images && p.images.length > 0 ? (
                                  <img
                                    src={p.images[0]}
                                    alt={p.title}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-2xl sm:text-3xl">
                                    {p.emoji || '🎁'}
                                  </div>
                                )}

                                {pricing.hasDiscount ? (
                                  <span className="absolute left-1 top-1 rounded bg-[#F97316] px-1.5 py-0.5 text-[9px] font-black leading-none text-white shadow-xs">
                                    -{pricing.discountPercent}%
                                  </span>
                                ) : null}

                                {p.status === 'Inactive' ? (
                                  <span className="absolute bottom-1 left-1 rounded bg-slate-900/80 px-1.5 py-0.5 text-[8px] font-bold text-white">
                                    OFF
                                  </span>
                                ) : null}

                                <button
                                  type="button"
                                  aria-label={`More actions for ${p.title}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActionSheetProduct(p);
                                  }}
                                  className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#0B1E38] shadow-xs transition hover:bg-[#0B1E38] hover:text-white"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              {/* Title + Price + One-Click Show on Home Toggle */}
                              <div className="flex flex-1 flex-col justify-between p-1.5">
                                <p className="line-clamp-2 text-[10px] font-bold leading-tight text-[#0B1E38] sm:text-[11px]">
                                  {p.title}
                                </p>
                                <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                                  <span className="text-[11px] font-black text-[#F97316] sm:text-xs">
                                    ৳{pricing.effectivePrice}
                                  </span>
                                  {pricing.hasDiscount ? (
                                    <span className="truncate text-[9px] text-slate-400 line-through">
                                      ৳{pricing.basePrice}
                                    </span>
                                  ) : null}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const nextShow = p.showOnHome === false;
                                    void onSaveProduct({ ...p, showOnHome: nextShow }, true);
                                  }}
                                  title="Toggle visibility on Customer Home Page"
                                  className={`mt-1.5 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-md px-1 py-1 text-[8px] font-black transition sm:text-[9px] ${
                                    p.showOnHome !== false
                                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                      : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                                  }`}
                                >
                                  <Home className="h-2.5 w-2.5 shrink-0" />
                                  <span className="truncate">
                                    {p.showOnHome !== false ? 'Shown on Home' : 'Hidden from Home'}
                                  </span>
                                </button>
                                {p.showOnHome !== false && (
                                  <div
                                    className="mt-1 flex items-center justify-between gap-0.5 rounded-md border border-emerald-200 bg-emerald-50/70 px-1 py-0.5"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      title="Move Up (Higher Home priority)"
                                      aria-label="Move up on Home"
                                      onClick={() => {
                                        const curr =
                                          typeof p.homeOrder === 'number' && p.homeOrder > 0
                                            ? p.homeOrder
                                            : 2;
                                        const nextOrder = Math.max(1, curr - 1);
                                        void onSaveProduct({ ...p, homeOrder: nextOrder }, true);
                                      }}
                                      className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-white text-emerald-800 shadow-2xs hover:bg-emerald-600 hover:text-white"
                                    >
                                      <ArrowUp className="h-2.5 w-2.5" />
                                    </button>
                                    <input
                                      type="number"
                                      min={1}
                                      step={1}
                                      aria-label="Home display order"
                                      defaultValue={
                                        typeof p.homeOrder === 'number' && p.homeOrder > 0
                                          ? String(p.homeOrder)
                                          : ''
                                      }
                                      key={`ho-${p.id}-${p.homeOrder ?? 'none'}`}
                                      placeholder="#"
                                      onBlur={(e) => {
                                        const raw = e.target.value.trim();
                                        const parsed = raw ? Math.round(Number(raw)) : undefined;
                                        const nextOrder =
                                          parsed && Number.isFinite(parsed) && parsed > 0
                                            ? parsed
                                            : undefined;
                                        if (nextOrder !== p.homeOrder) {
                                          void onSaveProduct({ ...p, homeOrder: nextOrder }, true);
                                        }
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          (e.target as HTMLInputElement).blur();
                                        }
                                      }}
                                      className="w-full min-w-0 bg-transparent text-center text-[9px] font-black text-[#0B1E38] outline-none"
                                    />
                                    <button
                                      type="button"
                                      title="Move Down (Lower Home priority)"
                                      aria-label="Move down on Home"
                                      onClick={() => {
                                        const curr =
                                          typeof p.homeOrder === 'number' && p.homeOrder > 0
                                            ? p.homeOrder
                                            : 0;
                                        void onSaveProduct({ ...p, homeOrder: curr + 1 }, true);
                                      }}
                                      className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-white text-emerald-800 shadow-2xs hover:bg-emerald-600 hover:text-white"
                                    >
                                      <ArrowDown className="h-2.5 w-2.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      ) : null}

      {/* Tab: Variant Setup (Global Toggle, Templates & Quick Assign) */}
      {activeTab === 'variants' ? (
        <div className="mt-5 space-y-6 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-xs ring-1 ring-indigo-200">
                <VariantMultiIcon className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  কাস্টমার ভেরিয়েন্ট নির্বাচন সেটিং (সাইজ, কালার, মডেল)
                </h4>
                <p className="text-xs text-slate-600">
                  চালু থাকলে কাস্টমার অর্ডার পেজে ও প্রোডাক্টে পছন্দের কালার/সাইজ সিলেক্ট করে অর্ডার করতে পারবে
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onSaveSettings({
                  ...settings,
                  enableVariants: settings.enableVariants === false,
                })
              }
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold text-white transition-colors ${
                settings.enableVariants !== false
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-slate-600 hover:bg-slate-700'
              }`}
            >
              {settings.enableVariants !== false ? 'চালু আছে (Active)' : 'বন্ধ আছে (পুনরায় চালু করুন)'}
            </button>
          </div>

          {/* Reusable Variant Presets */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-sm font-bold text-slate-900">
              ভেরিয়েন্ট টেমপ্লেট তৈরি ও ম্যানেজ করুন
            </h4>
            <div className="grid gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="ভেরিয়েন্টের নাম (যেমন: কালার বা সাইজ)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-4"
              />
              <input
                type="text"
                value={newPresetOptions}
                onChange={(e) => setNewPresetOptions(e.target.value)}
                placeholder="অপশনসমূহ কমা দিয়ে (যেমন: লাল, কালো, সাদা)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-6"
              />
              <button
                type="button"
                onClick={handleAddVariantPreset}
                className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700 sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>সেভ করুন</span>
              </button>
            </div>

            <div className="space-y-2">
              {variantPresets.map((vp) => (
                <div
                  key={vp.name}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <div className="text-xs">
                    <strong className="text-slate-900">{vp.name}:</strong>{' '}
                    <span className="text-slate-600">{vp.options.join(', ')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteVariantPreset(vp.name)}
                    className="cursor-pointer rounded bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                  >
                    মুছুন
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Assign Variants Directly to Any Existing Product */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h4 className="text-sm font-bold text-slate-900">
              যেকোনো প্রোডাক্টে সরাসরি ভেরিয়েন্ট যুক্ত করুন
            </h4>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                প্রোডাক্ট নির্বাচন করুন
              </label>
              <select
                value={selectedVariantProductId}
                onChange={(e) => handleSelectProductForVariants(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} (৳ {p.price})
                    {p.variants && p.variants.length > 0
                      ? ` — [${p.variants.map((v) => v.name).join(', ')}]`
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <VariantEditor
              variants={quickProdVariants}
              presets={variantPresets}
              adminToken={adminToken}
              onToast={onToast}
              onSavePresets={onSaveVariantPresets}
              onChange={setQuickProdVariants}
            />

            <button
              type="button"
              disabled={isSavingQuickVariants}
              onClick={handleSaveQuickProductVariants}
              className="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSavingQuickVariants ? 'সেভ হচ্ছে...' : 'এই প্রোডাক্টের ভেরিয়েন্ট সেভ করুন'}
            </button>
          </div>
        </div>
      ) : null}

      {/* Tab: Highlight Product Setting */}
      {activeTab === 'highlight' ? (() => {
        const productById = new Map(products.map((p) => [Math.trunc(Number(p.id)), p]));
        const selectedHighlighted = highlightDraftIds
          .map((id) => productById.get(Math.trunc(Number(id))))
          .filter((p): p is Product => Boolean(p));
        const highlightQuery = highlightSearch.trim().toLowerCase();
        const filteredHighlightCatalog = highlightQuery
          ? products.filter(
              (p) =>
                (p.title || '').toLowerCase().includes(highlightQuery) ||
                String(p.price).includes(highlightQuery)
            )
          : products;
        const limitReached = selectedHighlighted.length >= MAX_HIGHLIGHTED_PRODUCTS;

        return (
          <div className="mt-5 space-y-5 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-100 ring-1 ring-fuchsia-200">
                  <HighlightPriorityMultiIcon className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Highlight Product Setting</h4>
                  <p className="text-xs text-slate-600">
                    আপনার পছন্দের ১ থেকে {MAX_HIGHLIGHTED_PRODUCTS} টি পর্যন্ত প্রোডাক্ট যে সিরিয়ালে ক্লিক করবেন সেই অনুযায়ী ওপরে দেখাবে।
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSavingHighlight}
                onClick={handleSaveHighlightProducts}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-fuchsia-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-fuchsia-700 disabled:opacity-60"
              >
                {isSavingHighlight ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
                <span>{isSavingHighlight ? 'সেভ হচ্ছে...' : 'সেভ ও লাইভ আপডেট করুন'}</span>
              </button>
            </div>

            {highlightSuccessMsg ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{highlightSuccessMsg}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setHighlightSuccessMsg('')}
                  className="cursor-pointer rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {/* Selected Highlighted Priority List */}
            <div className="space-y-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-bold text-amber-950">
                  সবার উপরে যে প্রোডাক্টগুলো দেখাবে ({selectedHighlighted.length} / {MAX_HIGHLIGHTED_PRODUCTS} টি নির্বাচিত)
                </h5>
                {selectedHighlighted.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearAllHighlights}
                    className="cursor-pointer rounded border border-red-300 bg-white px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-50"
                  >
                    সবগুলো সরান
                  </button>
                ) : null}
              </div>

              {selectedHighlighted.length === 0 ? (
                <p className="rounded-lg border border-dashed border-amber-300 bg-white px-3 py-3 text-center text-xs text-slate-600">
                  এখনো কোনো প্রোডাক্ট হাইলাইট করা হয়নি। নিচের তালিকা থেকে যে প্রোডাক্ট আগে ক্লিক করবেন সেটি সবার উপরে (১ নম্বরে) থাকবে।
                </p>
              ) : (
                <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {selectedHighlighted.map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 shadow-2xs"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="inline-flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full bg-amber-400 px-1.5 text-xs font-extrabold text-slate-950 tabular-nums">
                          {idx + 1}
                        </span>
                        {p.images && p.images[0] ? (
                          <img
                            src={p.images[0]}
                            alt={p.title}
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 shrink-0 rounded-md border border-slate-200 object-cover"
                          />
                        ) : (
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-lg">
                            {p.emoji || '🎁'}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900">{p.title}</div>
                          <div className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                            ৳ {p.price}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <label className="sr-only" htmlFor={`hl-pos-${p.id}`}>
                          সিরিয়াল নম্বর
                        </label>
                        <select
                          id={`hl-pos-${p.id}`}
                          value={idx + 1}
                          onChange={(e) => handleSetHighlightPosition(p.id, Number(e.target.value))}
                          title="সরাসরি সিরিয়াল নম্বর পরিবর্তন করুন"
                          className="h-7 cursor-pointer rounded border border-slate-300 bg-white px-1.5 text-[11px] font-bold text-slate-800 tabular-nums"
                        >
                          {selectedHighlighted.map((_, posIdx) => (
                            <option key={posIdx + 1} value={posIdx + 1}>
                              #{posIdx + 1}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleSetHighlightPosition(p.id, 1)}
                          title="একদম সবার উপরে (#1) নিন"
                          aria-label="একদম সবার উপরে (#1) নিন"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronsUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveHighlightProduct(p.id, -1)}
                          title="১ ধাপ উপরে নিন"
                          aria-label="১ ধাপ উপরে নিন"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedHighlighted.length - 1}
                          onClick={() => handleMoveHighlightProduct(p.id, 1)}
                          title="১ ধাপ নিচে নিন"
                          aria-label="১ ধাপ নিচে নিন"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveHighlightProduct(p.id)}
                          className="cursor-pointer rounded bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                        >
                          সরান
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Search & Full Product Selection List */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-bold text-slate-900">
                  সব প্রোডাক্টের তালিকা ({products.length} টি) — ক্লিকের সিরিয়াল অনুযায়ী যুক্ত হবে
                </h5>
                <div className="flex min-w-[220px] flex-1 items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 sm:max-w-xs">
                  <Search className="mr-2 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={highlightSearch}
                    onChange={(e) => setHighlightSearch(e.target.value)}
                    placeholder="প্রোডাক্টের নাম দিয়ে খুঁজুন..."
                    className="w-full bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400"
                  />
                  {highlightSearch ? (
                    <button
                      type="button"
                      onClick={() => setHighlightSearch('')}
                      className="ml-1 cursor-pointer text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>

              {filteredHighlightCatalog.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">কোনো প্রোডাক্ট পাওয়া যায়নি।</p>
              ) : (
                <div className="grid max-h-[380px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredHighlightCatalog.map((p) => {
                    const cleanId = Math.trunc(Number(p.id));
                    const rankIdx = highlightDraftIds.indexOf(cleanId);
                    const isSelected = rankIdx !== -1;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                          isSelected
                            ? 'border-fuchsia-500 bg-fuchsia-50'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {p.images && p.images[0] ? (
                            <img
                              src={p.images[0]}
                              alt={p.title}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 shrink-0 rounded-md border border-slate-200 object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xl">
                              {p.emoji || '🎁'}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-slate-900">{p.title}</div>
                            <div className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                              ৳ {p.price}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isSelected && limitReached}
                          onClick={() => handleToggleHighlightProduct(p.id)}
                          className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            isSelected
                              ? 'bg-fuchsia-600 text-white hover:bg-fuchsia-700'
                              : 'border border-slate-300 bg-slate-100 text-slate-800 hover:bg-fuchsia-600 hover:text-white'
                          }`}
                        >
                          {isSelected ? `✓ হাইলাইট (#${rankIdx + 1})` : 'সবার উপরে দেখান'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isSavingHighlight}
              onClick={handleSaveHighlightProducts}
              className="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSavingHighlight ? 'সেভ হচ্ছে...' : 'হাইলাইট প্রোডাক্ট সেভ ও লাইভ আপডেট করুন'}
            </button>
          </div>
        );
      })() : null}

      {/* Tab: Image Upload Link */}
      {activeTab === 'image_link' ? (
        <div className="mt-5 space-y-5 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-xs ring-1 ring-sky-200">
                <ImageLinkMultiIcon className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Image Upload Link (Cloudinary ও সরাসরি ফাইল আপলোড)
                </h4>
                <p className="text-xs text-slate-600">
                  এখান থেকে যেকোনো প্রোডাক্টে সরাসরি ছবি আপলোড বা Cloudinary Image URL পেস্ট করে সেভ করুন।
                </p>
              </div>
            </div>
            <a
              href="https://cloudinary.com/users/login"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-sky-800"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Cloudinary খুলুন</span>
            </a>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                প্রোডাক্ট বাছাই করুন
              </label>
              <select
                value={imageLinkProdId}
                onChange={(e) => handleSelectProductForImageLink(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} (৳ {p.price}) — {p.images?.length || 0}টি ছবি
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-800">
                  ১. ফাইল থেকে ছবি আপলোড করুন (সর্বোচ্চ ২০০ KB)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isUploadingQuickImage}
                  onChange={handleQuickImageLinkFileUpload}
                  className="w-full cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs disabled:opacity-60"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Link2 className="h-3.5 w-3.5 text-sky-700" />
                  <span>২. অথবা Image URL পেস্ট করুন (Cloudinary Link)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageLinkUrlInput}
                    onChange={(e) => setImageLinkUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddQuickImageUrl();
                      }
                    }}
                    placeholder="https://res.cloudinary.com/.../image.jpg"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddQuickImageUrl}
                    className="shrink-0 cursor-pointer rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    লিংক যোগ
                  </button>
                </div>
              </div>

              {imageLinkError ? (
                <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{imageLinkError}</span>
                </div>
              ) : null}
            </div>

            {imageLinkDraftUrls.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  যুক্ত থাকা ছবিসমূহ ({imageLinkDraftUrls.length} টি)
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {imageLinkDraftUrls.map((src, idx) => (
                    <div
                      key={`${src}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <img
                          src={src}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 shrink-0 rounded border border-slate-200 object-cover"
                        />
                        <span className="truncate text-[11px] text-slate-600">
                          {/^https?:\/\//i.test(src) ? src : `আপলোড করা ছবি #${idx + 1}`}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {/^https?:\/\//i.test(src) ? (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(src);
                                onToast('ইমেজ লিংক কপি হয়েছে!');
                              } catch {
                                onToast('কপি করা যায়নি।');
                              }
                            }}
                            title="লিংক কপি করুন"
                            className="cursor-pointer rounded bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            setImageLinkDraftUrls((prev) => prev.filter((_, i) => i !== idx))
                          }
                          title="ছবি সরান"
                          className="cursor-pointer rounded bg-red-50 p-1.5 text-red-600 hover:bg-red-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-slate-300 bg-white py-4 text-center text-xs text-slate-500">
                এই প্রোডাক্টে এখনো কোনো ছবি বা লিংক যুক্ত করা হয়নি।
              </p>
            )}

            {imageLinkSuccessMsg ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{imageLinkSuccessMsg}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setImageLinkSuccessMsg('')}
                  className="cursor-pointer rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            <button
              type="button"
              disabled={isSavingImageLink || isUploadingQuickImage}
              onClick={handleSaveQuickImageLink}
              className="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSavingImageLink ? 'সেভ হচ্ছে...' : 'ছবি ও লিংক সেভ এবং লাইভ আপডেট করুন'}
            </button>
          </div>
        </div>
      ) : null}

      {/* Tab: Coupons */}
      {activeTab === 'promo_manage' ? (
        <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 ring-1 ring-rose-200">
              <CouponMultiIcon className="h-4 w-4" />
            </span>
            <h4 className="text-sm font-bold text-slate-900">নতুন কুপন যোগ করুন</h4>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                কুপন কোড (যেমন: EID20)
              </label>
              <input
                type="text"
                value={newVoucherCode}
                onChange={(e) => setNewVoucherCode(e.target.value)}
                placeholder="EID20"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">ডিসকাউন্টের ধরন</label>
              <select
                value={newVoucherType}
                onChange={(e) =>
                  setNewVoucherType(e.target.value === 'fixed' ? 'fixed' : 'percentage')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="percentage">শতাংশ (%)</option>
                <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ডিসকাউন্টের পরিমাণ
              </label>
              <input
                type="number"
                value={newVoucherValue}
                onChange={(e) => setNewVoucherValue(e.target.value)}
                placeholder="যেমন: 10 বা 200"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">বিবরণ</label>
              <input
                type="text"
                value={newVoucherDesc}
                onChange={(e) => setNewVoucherDesc(e.target.value)}
                placeholder="১০% ফ্ল্যাট ডিসকাউন্ট পান!"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddVoucher}
            className="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            কুপন সেভ করুন
          </button>

          <div className="space-y-2 pt-2">
            {vouchers.map((v, i) => (
              <div
                key={v.code}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <div className="text-sm">
                  <strong className="font-mono-num">{v.code}</strong> — {v.description}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteVoucher(i)}
                  className="cursor-pointer rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                >
                  মুছুন
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Tab: Dynamic Category & Sub-Category Management */}
      {activeTab === 'cat_manage' ? (
        <div className="mt-5 space-y-6 border-t border-slate-200 pt-4">
          {/* Dynamic Main Categories CRUD */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-100 ring-1 ring-cyan-200">
                <CategoryMultiIcon className="h-4 w-4" />
              </span>
              <h4 className="text-sm font-bold text-slate-900">
                মূল ক্যাটাগরি তৈরি, এডিট ও ডিলিট করুন
              </h4>
            </div>

            <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="নতুন ক্যাটাগরির নাম লিখুন (যেমন: ঘরের আসবাব)"
                className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>নতুন ক্যাটাগরি যোগ করুন</span>
              </button>
            </form>

            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {categories.length === 0 ? (
                <p className="p-3 text-center text-xs text-slate-500">কোনো ক্যাটাগরি নেই।</p>
              ) : (
                categories.map((cat) => {
                  const isEditing = editingCategoryName === cat;
                  const subs = subCategories[cat] || [];
                  return (
                    <div key={cat} className="p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {isEditing ? (
                          <div className="flex flex-1 flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editingCategoryDraft}
                              onChange={(e) => setEditingCategoryDraft(e.target.value)}
                              className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveCategoryEdit(cat)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>সেভ</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryName(null);
                                setEditingCategoryDraft('');
                              }}
                              className="cursor-pointer rounded bg-slate-400 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-500"
                            >
                              বাতিল
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="text-sm font-bold text-slate-900">{cat}</div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategoryName(cat);
                                  setEditingCategoryDraft(cat);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 rounded bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>এডিট</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setCategoryToDelete(cat)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>ডিলিট</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                        {subs.length > 0 ? (
                          subs.map((s) => (
                            <span key={s} className="inline-flex items-center gap-1">
                              <span>• {s}</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteSubCategory(cat, s)}
                                className="cursor-pointer font-semibold text-red-600 hover:underline"
                              >
                                [মুছুন]
                              </button>
                            </span>
                          ))
                        ) : (
                          <span>কোনো সাব-ক্যাটাগরি নেই</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Sub-Category Setup */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 ring-1 ring-teal-200">
                <SubCategoryMultiIcon className="h-4 w-4" />
              </span>
              <h4 className="text-sm font-bold text-slate-900">সাব-ক্যাটাগরি যোগ করুন</h4>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">মূল ক্যাটাগরি</label>
                <select
                  value={selectedMainCat}
                  onChange={(e) => setSelectedMainCat(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  নতুন সাব-ক্যাটাগরির নাম
                </label>
                <input
                  type="text"
                  value={newSubCatName}
                  onChange={(e) => setNewSubCatName(e.target.value)}
                  placeholder="সাব-ক্যাটাগরির নাম লিখুন"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddSubCategory}
              className="w-full cursor-pointer rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
              সাব-ক্যাটাগরি যোগ করুন
            </button>
          </div>
        </div>
      ) : null}

      {/* Permanent Order Delete Confirmation Popup */}
      {orderToDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingOrder) setOrderToDelete(null);
          }}
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center gap-2.5 text-red-600">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">Confirm Order Deletion</h3>
            </div>
            <p className="text-sm font-semibold text-slate-900">
              Are you sure you want to permanently delete this order?
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Order <strong className="font-mono-num">{orderToDelete.orderId}</strong> ({orderToDelete.customerName}) will be permanently deleted.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeletingOrder}
                onClick={() => setOrderToDelete(null)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingOrder}
                onClick={handleConfirmDeleteOrder}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isDeletingOrder ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Product Delete Confirmation Modal */}
      {productToDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProductToDelete(null);
          }}
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center gap-2.5 text-red-600">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">Confirm Product Deletion</h3>
            </div>
            <p className="text-sm text-slate-700">
              Are you sure you want to permanently delete <strong>&quot;{productToDelete.title}&quot;</strong>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProduct}
                className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Category Delete Confirmation Modal */}
      {categoryToDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCategoryToDelete(null);
          }}
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center gap-2.5 text-red-600">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">Confirm Category Deletion</h3>
            </div>
            <p className="text-sm text-slate-700">
              Permanently delete category <strong>&quot;{categoryToDelete}&quot;</strong>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {/* Quick Product Discount Modal */}
      {discountModalProduct ? (() => {
        const base = Number(discountModalProduct.price) || 0;
        const pct = Math.min(99, Math.max(0, Number(discountModalPercent) || 0));
        const days = Math.max(0, Number(discountModalDays) || 0);
        const discounted = pct > 0 ? Math.max(0, Math.round(base * (1 - pct / 100))) : base;
        const expiry = pct > 0 && days > 0 ? new Date(Date.now() + days * 86400000) : null;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDiscountModalProduct(null);
            }}
          >
            <form
              onSubmit={handleSaveDiscountModal}
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDiscountModalProduct(null)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-[#0B1E38] hover:bg-slate-100"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-black text-[#F97316]">
                  <Percent className="h-3 w-3" />
                  Product Discount
                </span>
              </div>

              <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                {discountModalProduct.images?.[0] ? (
                  <img
                    src={discountModalProduct.images[0]}
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl">
                    {discountModalProduct.emoji || '🛍️'}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-[#0B1E38]">
                    {discountModalProduct.title}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 tabular-nums">
                    Regular price: ৳ {base}
                  </p>
                </div>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                    Discount Percentage (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    required
                    value={discountModalPercent}
                    onChange={(e) => setDiscountModalPercent(e.target.value)}
                    placeholder="e.g. 20"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-[#F97316] outline-none focus:border-[#0B1E38]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#0B1E38]">
                    Offer Duration (Presets, Days/Hours, or End Date &amp; Time)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: '1 Day', days: 1 },
                      { label: '2 Days', days: 2 },
                      { label: '3 Days', days: 3 },
                      { label: '5 Days', days: 5 },
                      { label: '1 Week', days: 7 },
                      { label: '1 Month', days: 30 },
                    ].map((preset) => {
                      const active =
                        String(preset.days) === String(discountModalDays) &&
                        String(discountModalHours) === '0';
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => syncModalFromDaysHours(String(preset.days), '0')}
                          className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                            active
                              ? 'bg-[#0B1E38] text-white'
                              : 'border border-slate-200 bg-slate-50 text-[#0B1E38] hover:border-[#F97316]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={365}
                      value={discountModalDays}
                      onChange={(e) => syncModalFromDaysHours(e.target.value, discountModalHours)}
                      className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
                    />
                    <span className="text-[11px] font-bold text-slate-600">Days</span>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={discountModalHours}
                      onChange={(e) => syncModalFromDaysHours(discountModalDays, e.target.value)}
                      className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
                    />
                    <span className="text-[11px] font-bold text-slate-600">Hours</span>
                  </div>

                  <div className="mt-2.5">
                    <label className="mb-1 block text-[11px] font-bold text-[#0B1E38]">
                      Offer End Date &amp; Time (Calendar Picker)
                    </label>
                    <input
                      type="datetime-local"
                      value={discountModalEndDateTime}
                      min={toLocalDateTimeInput(Date.now())}
                      onChange={(e) => syncModalFromDateTime(e.target.value)}
                      className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>

                {pct > 0 && (days > 0 || Number(discountModalHours) > 0 || discountModalEndDateTime) ? (
                  <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#F97316] px-2 py-0.5 text-[11px] font-black text-white">
                          {pct}% OFF
                        </span>
                        <span className="text-slate-500 line-through tabular-nums">৳ {base}</span>
                        <strong className="text-sm font-black text-[#0B1E38] tabular-nums">
                          ৳ {discounted}
                        </strong>
                      </div>
                    </div>
                    {(discountModalEndDateTime
                      ? new Date(discountModalEndDateTime)
                      : expiry) ? (
                      <p className="mt-1.5 text-[11px] font-semibold text-slate-600">
                        Automatically reverts on{' '}
                        {(discountModalEndDateTime
                          ? new Date(discountModalEndDateTime)
                          : expiry!
                        ).toLocaleDateString()}{' '}
                        at{' '}
                        {(discountModalEndDateTime
                          ? new Date(discountModalEndDateTime)
                          : expiry!
                        ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                {typeof discountModalProduct.discountPercent === 'number' &&
                discountModalProduct.discountPercent > 0 ? (
                  <button
                    type="button"
                    disabled={isSavingDiscountModal}
                    onClick={handleRemoveDiscountModal}
                    className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    Remove Discount
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDiscountModalProduct(null)}
                    className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingDiscountModal}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-4 py-2 text-xs font-black text-white hover:bg-[#F97316] disabled:opacity-60"
                  >
                    {isSavingDiscountModal ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>Save Discount</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        );
      })() : null}

      {/* Order Processing Modal (from Notification Dropdown) */}
      {selectedOrderForModal ? (() => {
        const activeOrder =
          orders.find((x) => x.orderId === selectedOrderForModal.orderId) || selectedOrderForModal;
        const pathaoErr = pathaoOrderErrors[activeOrder.orderId];
        const isSendingPathao = sendingPathaoOrderId === activeOrder.orderId;
        const voucherDisc =
          typeof activeOrder.voucherDiscount === 'number'
            ? activeOrder.voucherDiscount
            : activeOrder.socialFollowDiscount
              ? Math.max(0, (activeOrder.discount || 0) - activeOrder.socialFollowDiscount)
              : activeOrder.discount || 0;
        const socialDisc = activeOrder.socialFollowDiscount || 0;
        const statusActions: {
          status: string;
          label: string;
          icon: React.ReactNode;
          activeCls: string;
          idleCls: string;
        }[] = [
          {
            status: 'Order Confirmed',
            label: 'Order Confirmed',
            icon: <CheckCircle2 className="h-3.5 w-3.5" />,
            activeCls: 'bg-blue-600 text-white ring-2 ring-blue-300',
            idleCls: 'border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-600 hover:text-white',
          },
          {
            status: 'Shipment',
            label: 'Shipment',
            icon: <Truck className="h-3.5 w-3.5" />,
            activeCls: 'bg-indigo-600 text-white ring-2 ring-indigo-300',
            idleCls: 'border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-600 hover:text-white',
          },
          {
            status: 'Delivered',
            label: 'Delivered',
            icon: <Check className="h-3.5 w-3.5" />,
            activeCls: 'bg-emerald-600 text-white ring-2 ring-emerald-300',
            idleCls: 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white',
          },
          {
            status: 'Cancelled',
            label: 'Cancel',
            icon: <Ban className="h-3.5 w-3.5" />,
            activeCls: 'bg-rose-600 text-white ring-2 ring-rose-300',
            idleCls: 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white',
          },
        ];

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-[2px] sm:p-5"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedOrderForModal(null);
            }}
          >
            <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-[#F8FAFC] shadow-2xl">
              {/* Modal Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B1E38] px-4 py-3.5 text-white sm:px-5">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderForModal(null)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                  <div>
                    <h3 className="text-sm font-black tracking-tight sm:text-base">
                      Order #{activeOrder.orderId}
                    </h3>
                    <p className="text-[11px] text-slate-300">{activeOrder.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#F97316] px-2.5 py-1 text-[11px] font-black text-white">
                    {activeOrder.status || 'New'}
                  </span>
                  <button
                    type="button"
                    aria-label="Close modal"
                    onClick={() => setSelectedOrderForModal(null)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
                {/* Customer & Shipping Details */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h4 className="mb-2.5 text-xs font-black tracking-wider text-[#0B1E38] uppercase">
                    Customer Details
                  </h4>
                  <div className="grid grid-cols-1 gap-2.5 text-xs text-slate-700 sm:grid-cols-2">
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">
                        Name
                      </span>
                      <span className="font-bold text-[#0B1E38]">{activeOrder.customerName}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">
                        Phone
                      </span>
                      <a
                        href={`tel:${activeOrder.phone}`}
                        className="inline-flex items-center gap-1 font-bold text-[#F97316] tabular-nums hover:underline"
                      >
                        <Phone className="h-3 w-3" />
                        <span>{activeOrder.phone}</span>
                      </a>
                    </div>
                    {activeOrder.city ? (
                      <div>
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">
                          City (Division)
                        </span>
                        <span className="font-semibold text-slate-800">{activeOrder.city}</span>
                      </div>
                    ) : null}
                    {activeOrder.zone ? (
                      <div>
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">
                          Thana / Upazila
                        </span>
                        <span className="font-semibold text-slate-800">{activeOrder.zone}</span>
                      </div>
                    ) : null}
                    {activeOrder.area ? (
                      <div>
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">
                          Area (Paurashava / Municipality)
                        </span>
                        <span className="font-semibold text-slate-800">{activeOrder.area}</span>
                      </div>
                    ) : null}
                    <div className="sm:col-span-2">
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">
                        Delivery Address
                      </span>
                      <span className="font-semibold text-slate-800">{activeOrder.address}</span>
                    </div>
                    {activeOrder.email ? (
                      <div className="sm:col-span-2">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">
                          Email / Other Address
                        </span>
                        <span className="font-semibold text-slate-800">{activeOrder.email}</span>
                      </div>
                    ) : null}
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">
                        Payment Method
                      </span>
                      <span className="font-bold text-[#0B1E38]">
                        {formatCleanPaymentText(activeOrder, 'en')}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">
                        Delivery Method
                      </span>
                      <span className="font-semibold text-slate-800">
                        {activeOrder.deliveryLabel || activeOrder.deliveryMethod}
                      </span>
                    </div>
                    {activeOrder.riskLabel || activeOrder.riskBlacklisted ? (
                      <div className="sm:col-span-2">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">
                          Customer Risk Status
                        </span>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            activeOrder.riskBlacklisted || activeOrder.riskLevel === 'high'
                              ? 'bg-red-600 text-white'
                              : activeOrder.riskLevel === 'medium'
                                ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                                : 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                          }`}
                        >
                          {activeOrder.riskBlacklisted
                            ? 'High Risk – Blacklisted'
                            : activeOrder.riskLabel}
                        </span>
                      </div>
                    ) : null}
                    {/cancel|বাতিল/i.test(activeOrder.status || '') && activeOrder.cancelReason ? (
                      <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                        <strong>Cancelled Reason:</strong> {activeOrder.cancelReason}
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Ordered Items */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h4 className="mb-2.5 text-xs font-black tracking-wider text-[#0B1E38] uppercase">
                    Ordered Products ({activeOrder.items.length})
                  </h4>
                  <div className="divide-y divide-slate-100">
                    {activeOrder.items.map((item, idx) => {
                      const catalogMatch = products.find((p) => p.id === item.id);
                      const imgSrc = item.image || catalogMatch?.images?.[0] || '';
                      return (
                        <div
                          key={`${item.cartKey || item.id}-${idx}`}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover"
                              />
                            ) : (
                              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                                <Package className="h-5 w-5" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#0B1E38]">
                                {item.title}
                              </p>
                              {item.variantSummary ? (
                                <p className="text-[11px] font-semibold text-indigo-700">
                                  {item.variantSummary}
                                </p>
                              ) : null}
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                ৳ {item.price} × {item.qty}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-xs font-black text-[#0B1E38] tabular-nums">
                            ৳ {item.price * item.qty}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                    <div className="flex justify-between text-slate-600 tabular-nums">
                      <span>Subtotal</span>
                      <span>৳ {activeOrder.subtotal}</span>
                    </div>
                    {voucherDisc > 0 ? (
                      <div className="flex justify-between font-semibold text-emerald-700 tabular-nums">
                        <span>
                          Voucher Discount
                          {activeOrder.voucherCode ? ` (${activeOrder.voucherCode})` : ''}
                        </span>
                        <span>- ৳ {voucherDisc}</span>
                      </div>
                    ) : null}
                    {socialDisc > 0 ? (
                      <div className="flex justify-between font-semibold text-orange-600 tabular-nums">
                        <span>
                          Social Follow Discount
                          {activeOrder.socialFollowDiscountPercent
                            ? ` (${activeOrder.socialFollowDiscountPercent}%)`
                            : ''}
                        </span>
                        <span>- ৳ {socialDisc}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-slate-600 tabular-nums">
                      <span>Delivery Charge</span>
                      <span>
                        {activeOrder.freeDeliveryApplied
                          ? 'FREE'
                          : `৳ ${activeOrder.deliveryCharge}`}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-[#0B1E38] tabular-nums">
                      <span>Total Payable</span>
                      <span>৳ {activeOrder.total}</span>
                    </div>
                  </div>
                </div>

                {/* Direct Status Processing Controls */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h4 className="mb-2.5 text-xs font-black tracking-wider text-[#0B1E38] uppercase">
                    Update Order Status
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {statusActions.map((act) => {
                      const isCurrent =
                        (activeOrder.status || '').toLowerCase() === act.status.toLowerCase();
                      return (
                        <button
                          key={act.status}
                          type="button"
                          onClick={() => {
                            if (act.status === 'Cancelled') {
                              setCancelReasonText(activeOrder.cancelReason || '');
                              setCancelModalOrder(activeOrder);
                              return;
                            }
                            void onUpdateOrderStatus(activeOrder.orderId, act.status);
                          }}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                            isCurrent ? act.activeCls : act.idleCls
                          }`}
                        >
                          {act.icon}
                          <span>{act.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dispatch & Print Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeOrder.pathaoConsignmentId ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800">
                        <Truck className="h-3.5 w-3.5" />
                        <span>Pathao ID: {activeOrder.pathaoConsignmentId}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isSendingPathao}
                        onClick={() => void handleTriggerPathaoForOrder(activeOrder)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F97316] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
                      >
                        {isSendingPathao ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        <span>{isSendingPathao ? 'Sending...' : 'Send to Pathao'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handlePrintSingleThermalLabel(activeOrder)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#F97316]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Print 4×6 Label</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintSingleOrderVoucher(activeOrder)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0B1E38] transition-colors hover:bg-slate-100"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Print Voucher</span>
                    </button>
                  </div>

                  {pathaoErr ? (
                    <p className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                      {pathaoErr}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })() : null}
        </div>
      </div>

      {/* Product ••• Bottom Action Sheet */}
      {actionSheetProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1E38]/55 backdrop-blur-xs sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActionSheetProduct(null);
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white p-4 shadow-2xl sm:rounded-3xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <p className="truncate pr-2 text-xs font-black text-[#0B1E38]">
                {actionSheetProduct.title}
              </p>
              <button
                type="button"
                onClick={() => setActionSheetProduct(null)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const p = actionSheetProduct;
                  setActionSheetProduct(null);
                  setEditingProductRecord(p);
                  setProductFormMode('edit');
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-4 py-3 text-left text-xs font-black text-[#0B1E38] hover:bg-slate-100"
              >
                <Edit3 className="h-4 w-4 text-[#F85606]" /> Edit Product
              </button>
              <a
                href={`/?product=${actionSheetProduct.id}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setActionSheetProduct(null)}
                className="flex w-full items-center gap-2.5 rounded-xl bg-slate-50 px-4 py-3 text-left text-xs font-black text-[#0B1E38] hover:bg-slate-100"
              >
                <ExternalLink className="h-4 w-4 text-blue-600" /> View Product Page
              </a>
              <button
                type="button"
                onClick={async () => {
                  const p = actionSheetProduct;
                  const nextStatus = p.status === 'Inactive' ? 'Active' : 'Inactive';
                  setActionSheetProduct(null);
                  await apiPatchProductStatus(p.id, { status: nextStatus }, adminToken);
                  await onSaveProduct({ ...p, status: nextStatus }, true);
                  onToast(`Product marked ${nextStatus}.`);
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-4 py-3 text-left text-xs font-black text-[#0B1E38] hover:bg-slate-100"
              >
                {actionSheetProduct.status === 'Inactive' ? (
                  <>
                    <Eye className="h-4 w-4 text-emerald-600" /> Activate Product
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4 text-amber-600" /> Deactivate Product
                  </>
                )}
              </button>
              {actionSheetProduct.deletedAt ? (
                <button
                  type="button"
                  onClick={async () => {
                    const p = actionSheetProduct;
                    setActionSheetProduct(null);
                    await apiPatchProductStatus(p.id, { deleted: false }, adminToken);
                    await onSaveProduct({ ...p, deletedAt: undefined, status: 'Active' }, true);
                    onToast('Product restored!');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-emerald-50 px-4 py-3 text-left text-xs font-black text-emerald-700"
                >
                  <RotateCcw className="h-4 w-4" /> Restore Product
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const p = actionSheetProduct;
                    setActionSheetProduct(null);
                    setProductToDelete(p);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-rose-50 px-4 py-3 text-left text-xs font-black text-rose-600"
                >
                  <Trash2 className="h-4 w-4" /> Delete Product
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Order Cancellation Reason Confirmation Popup Modal */}
      {cancelModalOrder ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmittingCancel) {
              setCancelModalOrder(null);
            }
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-2 bg-rose-600 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Ban className="h-4 w-4 shrink-0" />
                <h3 className="text-sm font-black">Why is this order being cancelled?</h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setCancelModalOrder(null)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <p className="text-xs font-semibold text-slate-600">
                Order <strong className="font-mono text-[#0B1E38]">#{cancelModalOrder.orderId}</strong> —{' '}
                {cancelModalOrder.customerName}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Out of Stock',
                  'Customer Unreachable / Invalid Phone',
                  'Duplicate or Fake Order',
                  'Outside Delivery Coverage',
                  'Cancelled at Customer Request',
                ].map((chip) => {
                  const selected = cancelReasonText === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setCancelReasonText(chip)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        selected
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-300 hover:bg-rose-50'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Reason (optional custom note)
                </label>
                <textarea
                  rows={2}
                  value={cancelReasonText}
                  onChange={(e) => setCancelReasonText(e.target.value)}
                  placeholder="Write a clear reason visible to the customer..."
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSubmittingCancel}
                  onClick={() => setCancelModalOrder(null)}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  disabled={isSubmittingCancel}
                  onClick={async () => {
                    const targetOrder = cancelModalOrder;
                    const reason = cancelReasonText.trim() || 'Cancelled by Admin';
                    setIsSubmittingCancel(true);
                    try {
                      await onUpdateOrderStatus(targetOrder.orderId, 'Cancelled', {
                        cancelReason: reason,
                        cancelledBy: 'Admin',
                      });
                      setCancelModalOrder(null);
                      setSelectedOrderForModal(null);
                      setActiveTab('orders');
                      setOrderStatusFilter('cancellation');
                    } finally {
                      setIsSubmittingCancel(false);
                    }
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>{isSubmittingCancel ? 'Cancelling...' : 'Confirm Cancel Order'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* 4-Tab Seller Center Admin Bottom Nav: Home | Tools | Messages | Me */}
      <nav
        aria-label="Seller Center Navigation"
        className="sticky bottom-0 z-30 mt-auto grid shrink-0 grid-cols-4 border-t border-slate-200 bg-white/95 py-2 backdrop-blur-md"
      >
        {[
          { id: 'dashboard' as const, label: 'Home', icon: Home },
          { id: 'tools' as const, label: 'Tools', icon: Wrench },
          { id: 'messages' as const, label: 'Messages', icon: MessageSquare, badge: newOrderIds.size + pendingWithdrawalsCount },
          { id: 'me' as const, label: 'Me', icon: User },
        ].map((nav) => {
          const Icon = nav.icon;
          const active = activeTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => handleTabSwitch(nav.id)}
              className={`relative flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-black transition ${
                active ? 'text-[#F85606]' : 'text-slate-500 hover:text-[#0B1E38]'
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {nav.badge ? (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-black text-white">
                    {nav.badge}
                  </span>
                ) : null}
              </span>
              <span>{nav.label}</span>
            </button>
          );
        })}
      </nav>
    </section>
  );
};
