import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowRight,
  ArrowUpNarrowWide,
  ChevronDown,
  Flame,
  Home,
  LogIn,
  LogOut,
  MessageCircle,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_STORE_SETTINGS,
  DEFAULT_SUB_CATEGORIES,
  DEFAULT_VARIANT_PRESETS,
  DEFAULT_VOUCHERS,
  MAIN_CATEGORIES,
} from './constants';
import {
  AppLanguage,
  CartItem,
  CustomerProfile,
  FraudBlacklistEntry,
  Order,
  Product,
  ProductReview,
  PublicTrackedOrder,
  StoreSettings,
  SubCategoriesMap,
  VariantPreset,
  Voucher,
} from './types';
import {
  apiAddFraudBlacklist,
  apiAdminLogin,
  apiChangeAdminPassword,
  apiCreateOrder,
  apiCustomerLogout,
  apiDeleteOrder,
  apiDeleteProduct,
  apiGetCustomerOrders,
  apiGetFraudBlacklist,
  apiGetOrders,
  apiGetStore,
  apiRemoveFraudBlacklist,
  apiRenameCategory,
  apiSaveConfig,
  apiSaveProduct,
  apiSendOrderToPathao,
  apiTrackProductView,
  apiTrackVisit,
  apiUpdateCustomerWishlist,
  apiUpdateOrderMeta,
  buildOrderWhatsAppUrl,
  formatVariantSummary,
  getProductPricing,
  normalizeCustomerIdentifier,
  normalizeHighlightedProductIds,
  normalizeImageUrlInput,
  playNewOrderChime,
  resolveProductVariantPrice,
  sendToGoogleScript,
  toList,
} from './utils/helpers';
import { getTranslations } from './utils/i18n';
import {
  getLocalizedCategory,
  getLocalizedProductDescription,
  getLocalizedProductTitle,
  registerDefaultProductTranslations,
} from './utils/localize';
import {
  fsCreateOrder,
  fsDeleteOrder,
  fsDeleteProduct,
  fsGetFraudBlacklist,
  fsListOrders,
  fsSaveConfig,
  fsSaveFraudBlacklist,
  fsSaveProduct,
  fsUpdateOrderMeta,
  seedFirestoreIfEmpty,
  signInAdminWithGoogle,
  subscribeAdminAuth,
  subscribeToStorefront,
} from './lib/firestoreStore';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Header } from './components/Header';
import { Banner } from './components/Banner';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { VariantSelectModal } from './components/VariantSelectModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CheckoutPage } from './components/CheckoutPage';
import { OrderDetailsView } from './components/OrderDetailsView';
import { OrderSuccessModal } from './components/OrderSuccessModal';
import { VerifyOrderModal } from './components/VerifyOrderModal';
import { WelcomeOfferWidget } from './components/WelcomeOfferWidget';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanel } from './components/AdminPanel';
import { Footer } from './components/Footer';
import {
  apiTrackAddToCart,
  apiTrackAffiliateClick,
  setStoredAffiliateRef,
} from './utils/apiExtended';
import { CustomerAccountTab, CustomerDrawer } from './components/CustomerDrawer';
import { CategoryIconStrip, FREE_DELIVERY_CATEGORY_KEY } from './components/CategoryIconStrip';
import { ShareProductModal } from './components/ShareProductModal';
import { CustomerAuthModal } from './components/CustomerAuthModal';
import { CustomerAccountModal } from './components/CustomerAccountModal';
import { CustomerMessagesModal } from './components/CustomerMessagesModal';
import { AffiliateCenterModal } from './components/AffiliateCenterModal';

registerDefaultProductTranslations(DEFAULT_PRODUCTS);

interface ToastItem {
  id: number;
  message: string;
}

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [vouchers, setVouchers] = useState<Voucher[]>(DEFAULT_VOUCHERS);
  const [categories, setCategories] = useState<string[]>(MAIN_CATEGORIES);
  const [subCategories, setSubCategories] = useState<SubCategoriesMap>(DEFAULT_SUB_CATEGORIES);
  const [variantPresets, setVariantPresets] = useState<VariantPreset[]>(DEFAULT_VARIANT_PRESETS);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [lang, setLang] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem('trusted_shop_lang_v2');
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });
  const [storeView, setStoreView] = useState<'storefront' | 'checkout' | 'order_details'>(
    'storefront'
  );
  const [activeOrderDetails, setActiveOrderDetails] = useState<Order | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [sortOrder] = useState<'default' | 'low_high' | 'high_low'>('default');
  const [showCategoryPanel, setShowCategoryPanel] = useState(false);

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeSubCategory, setActiveSubCategory] = useState<string>('all');
  const [isCategoryTransitioning, setIsCategoryTransitioning] = useState(false);
  const [categoryTransitionKey, setCategoryTransitionKey] = useState(0);
  const catalogSectionRef = useRef<HTMLDivElement | null>(null);
  const categoryTimerRef = useRef<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [variantPromptProduct, setVariantPromptProduct] = useState<Product | null>(null);
  const [shareProduct, setShareProduct] = useState<Product | null>(null);

  // Pickaboo-style drawer, customer account & reviews state
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(() => {
    try {
      const raw = localStorage.getItem('trusted_shop_customer_profile_v1');
      return raw ? (JSON.parse(raw) as CustomerProfile) : null;
    } catch {
      return null;
    }
  });
  const [customerToken, setCustomerToken] = useState<string>(() => {
    try {
      return localStorage.getItem('trusted_shop_customer_token_v1') || '';
    } catch {
      return '';
    }
  });
  const [waDismissed, setWaDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('ts_wa_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [customerOrders, setCustomerOrders] = useState<PublicTrackedOrder[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<CustomerAccountTab>('dashboard');
  const [accountSubView, setAccountSubView] = useState<'main' | 'settings' | 'account_info' | 'addresses' | 'orders' | 'wishlist' | undefined>(undefined);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const [isAffiliateOpen, setIsAffiliateOpen] = useState(false);
  const [selectedCartKeys, setSelectedCartKeys] = useState<string[] | undefined>(undefined);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('trusted_shop_recently_viewed');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
    } catch {
      return [];
    }
  });
  const deepLinkOpenedRef = useRef(false);

  const [successInfo, setSuccessInfo] = useState<{
    order: Order;
    saved: boolean;
    whatsappUrl: string;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLang(nextLang);
    try {
      localStorage.setItem('trusted_shop_lang_v2', nextLang);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    apiTrackVisit(true);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ref = (params.get('ref') || '').trim().toUpperCase();
      if (ref && /^TS[A-Z0-9]{3,16}$/.test(ref)) {
        setStoredAffiliateRef(ref);
        void apiTrackAffiliateClick(ref);
      }
    }
  }, []);

  useEffect(() => {
    try {
      if (customer && customerToken) {
        localStorage.setItem('trusted_shop_customer_profile_v1', JSON.stringify(customer));
        localStorage.setItem('trusted_shop_customer_token_v1', customerToken);
      } else if (!customerToken) {
        localStorage.removeItem('trusted_shop_customer_profile_v1');
        localStorage.removeItem('trusted_shop_customer_token_v1');
      }
    } catch {
      // ignore storage errors
    }
  }, [customer, customerToken]);

  useEffect(() => {
    if (!customerToken) {
      setCustomerOrders([]);
      return;
    }
    let cancelled = false;
    void apiGetCustomerOrders(customerToken).then((res) => {
      if (!cancelled && Array.isArray(res)) {
        setCustomerOrders(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [customerToken]);

  // Admin state
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [showAdminProductPreview, setShowAdminProductPreview] = useState(false);
  const [isPreviewingStore, setIsPreviewingStore] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [adminToken, setAdminToken] = useState('');
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [isConnectingCloud, setIsConnectingCloud] = useState(false);

  // Dynamically swap manifest.json <-> admin-manifest.json for separate Customer & Admin PWAs
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isAdminManifest =
      (isAdminLoggedIn && isAdminPanelOpen && !isPreviewingStore) ||
      (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin'));
    const targetHref = isAdminManifest ? '/admin-manifest.json' : '/manifest.json';
    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== targetHref) {
      link.setAttribute('href', targetHref);
    }
  }, [isAdminLoggedIn, isAdminPanelOpen, isPreviewingStore]);

  const [orders, setOrders] = useState<Order[]>([]);
  const [fraudBlacklist, setFraudBlacklist] = useState<FraudBlacklistEntry[]>([]);
  const [newOrderIds, setNewOrderIds] = useState<Set<string>>(new Set());
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const ordersLoadedOnceRef = useRef(false);
  const settingsSaveChainRef = useRef<Promise<void>>(Promise.resolve());
  const pendingSettingsSavesRef = useRef(0);
  const latestSettingsUpdatedAtRef = useRef<number>(0);

  const storeSnapshotRef = useRef({
    settings,
    products,
    categories,
    subCategories,
    vouchers,
    variantPresets,
  });
  storeSnapshotRef.current = {
    settings,
    products,
    categories,
    subCategories,
    vouchers,
    variantPresets,
  };

  const showToast = useCallback((message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  // Apply live medium font scale & page title
  useEffect(() => {
    const scale = Number(settings.fontScale) || 100;
    document.documentElement.style.fontSize = `${(16 * scale) / 100}px`;
    document.title = settings.shopName || 'Trusted Shop';
  }, [settings.fontScale, settings.shopName]);

  // Initial storefront load from server fallback + permanent real-time Firestore sync
  useEffect(() => {
    let active = true;
    let firestoreProductsReceived = false;
    let firestoreSettingsReceived = false;

    const readPendingLocalSettings = (): StoreSettings | null => {
      try {
        const raw = localStorage.getItem('trusted_shop_pending_settings');
        if (!raw) return null;
        return JSON.parse(raw) as StoreSettings;
      } catch {
        return null;
      }
    };

    const loadInitial = async () => {
      try {
        const pendingLocal = readPendingLocalSettings();
        if (pendingLocal && active && !firestoreSettingsReceived) {
          const ts = Number(pendingLocal.updatedAt) || 0;
          if (ts >= latestSettingsUpdatedAtRef.current) {
            latestSettingsUpdatedAtRef.current = ts;
            setSettings({
              ...DEFAULT_STORE_SETTINGS,
              ...pendingLocal,
              fontScale:
                pendingLocal.fontScale === 112 || !pendingLocal.fontScale
                  ? 100
                  : Number(pendingLocal.fontScale),
              highlightedProductIds: normalizeHighlightedProductIds(
                pendingLocal.highlightedProductIds
              ),
            });
          }
        }

        const data = await apiGetStore();
        if (!active || !data) return;

        if (data.settings) {
          const serverTs = Number(data.settings.updatedAt) || 0;
          const localTs = Number(pendingLocal?.updatedAt) || 0;
          const chosenSettings =
            pendingLocal && localTs > serverTs ? pendingLocal : data.settings;
          const chosenTs = Math.max(serverTs, localTs);

          if (!firestoreSettingsReceived || chosenTs > latestSettingsUpdatedAtRef.current) {
            latestSettingsUpdatedAtRef.current = chosenTs;
            const normalizedScale =
              chosenSettings.fontScale === 112 || !chosenSettings.fontScale
                ? 100
                : Number(chosenSettings.fontScale);
            setSettings({
              ...DEFAULT_STORE_SETTINGS,
              ...chosenSettings,
              fontScale: normalizedScale,
              highlightedProductIds: normalizeHighlightedProductIds(
                chosenSettings.highlightedProductIds
              ),
            });
          }
        }

        if (Array.isArray(data.products) && !firestoreProductsReceived) {
          setProducts(
            data.products.map((p) => ({
              ...p,
              images: toList<string>(p.images),
            }))
          );
        }

        if (Array.isArray(data.vouchers) && !firestoreProductsReceived) {
          setVouchers(data.vouchers);
        }

        if (Array.isArray(data.categories) && !firestoreProductsReceived) {
          const catList = data.categories.map((c) => String(c).trim()).filter(Boolean);
          setCategories(catList);
        }

        if (data.subCategories && typeof data.subCategories === 'object' && !firestoreProductsReceived) {
          const merged: SubCategoriesMap = {};
          Object.keys(data.subCategories).forEach((k) => {
            merged[k] = toList<string>(data.subCategories[k]);
          });
          setSubCategories(merged);
        }

        if (Array.isArray(data.variantPresets) && !firestoreProductsReceived) {
          setVariantPresets(data.variantPresets);
        }

        if (Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      } catch {
        // Fallback to local default catalog / Firestore silently
      }
    };

    loadInitial();

    const unsubAuth = subscribeAdminAuth((user) => {
      if (!active) return;
      setCloudUser(user);
      if (user) {
        const pendingLocal = readPendingLocalSettings();
        if (pendingLocal) {
          void fsSaveConfig('settings', pendingLocal)
            .then(() => {
              try {
                localStorage.removeItem('trusted_shop_pending_settings');
              } catch {
                // ignore
              }
            })
            .catch(() => undefined);
        }
      }
    });

    const unsubStore = subscribeToStorefront({
      onProducts: (fsProducts) => {
        if (!active) return;
        firestoreProductsReceived = true;
        setProducts(fsProducts);
      },
      onSettings: (fsSettings) => {
        if (!active) return;
        firestoreSettingsReceived = true;
        if (pendingSettingsSavesRef.current > 0) return;
        const fsTs = Number(fsSettings.updatedAt) || 0;
        if (latestSettingsUpdatedAtRef.current > 0 && fsTs < latestSettingsUpdatedAtRef.current) {
          return;
        }
        latestSettingsUpdatedAtRef.current = fsTs;
        const normalizedScale =
          fsSettings.fontScale === 112 || !fsSettings.fontScale
            ? 100
            : Number(fsSettings.fontScale);
        setSettings({
          ...DEFAULT_STORE_SETTINGS,
          ...fsSettings,
          fontScale: normalizedScale,
          highlightedProductIds: normalizeHighlightedProductIds(
            fsSettings.highlightedProductIds
          ),
        });
      },
      onCategories: (fsCategories) => {
        if (!active) return;
        setCategories(fsCategories);
      },
      onSubCategories: (fsSubCategories) => {
        if (!active) return;
        setSubCategories(fsSubCategories);
      },
      onVouchers: (fsVouchers) => {
        if (!active) return;
        setVouchers(fsVouchers);
      },
      onVariantPresets: (fsPresets) => {
        if (!active) return;
        setVariantPresets(fsPresets);
      },
    });

    return () => {
      active = false;
      unsubAuth();
      unsubStore();
    };
  }, []);

  const refreshOrders = useCallback(
    async (manual: boolean, tokenOverride?: string) => {
      const token = tokenOverride ?? adminToken;
      if (!token && !cloudUser) return;
      try {
        const [remoteOrders, fsOrders] = await Promise.all([
          token ? apiGetOrders(token).catch(() => null) : Promise.resolve(null),
          cloudUser ? fsListOrders().catch(() => null) : Promise.resolve(null),
        ]);

        if (!remoteOrders && !fsOrders) {
          if (manual) showToast('অর্ডার লোড করা যায়নি।');
          return;
        }

        const mergedMap = new Map<string, Order>();
        for (const o of remoteOrders || []) {
          mergedMap.set(o.orderId, o);
        }
        for (const o of fsOrders || []) {
          mergedMap.set(o.orderId, o);
        }

        const list = Array.from(mergedMap.values()).sort(
          (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
        );
        const fresh = list.filter((o) => !knownOrderIdsRef.current.has(o.orderId));
        const firstLoad = !ordersLoadedOnceRef.current;
        ordersLoadedOnceRef.current = true;

        setOrders(list);
        list.forEach((o) => knownOrderIdsRef.current.add(o.orderId));

        if (!firstLoad && fresh.length > 0) {
          playNewOrderChime(false);
          setNewOrderIds((prev) => {
            const next = new Set(prev);
            fresh.forEach((o) => next.add(o.orderId));
            return next;
          });
          if (fresh.length > 3) {
            showToast(`New Orders Received! (${fresh.length} new orders)`);
          } else {
            fresh.forEach((o) =>
              showToast(`New Order Received! Order #${o.orderId} — ${o.customerName} (৳${o.total})`)
            );
          }
        }
        if (manual) showToast('অর্ডার তালিকা আপডেট হয়েছে।');
      } catch {
        if (manual) showToast('অর্ডার লোড করা যায়নি।');
      }
    },
    [adminToken, cloudUser, showToast]
  );

  const refreshFraudBlacklist = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride ?? adminToken;
      if (!token && !cloudUser) return;
      try {
        const [apiEntries, fsEntries] = await Promise.all([
          token ? apiGetFraudBlacklist(token).catch(() => null) : Promise.resolve(null),
          cloudUser ? fsGetFraudBlacklist().catch(() => null) : Promise.resolve(null),
        ]);
        const merged = new Map<string, FraudBlacklistEntry>();
        for (const entry of apiEntries || []) {
          const id = normalizeCustomerIdentifier(entry.identifier);
          if (id) merged.set(id, { ...entry, identifier: id });
        }
        for (const entry of fsEntries || []) {
          const id = normalizeCustomerIdentifier(entry.identifier);
          if (id) merged.set(id, { ...entry, identifier: id });
        }
        setFraudBlacklist(Array.from(merged.values()));
      } catch {
        // ignore silently
      }
    },
    [adminToken, cloudUser]
  );

  // Poll orders every 15s while admin is logged in
  useEffect(() => {
    if (!isAdminLoggedIn || (!adminToken && !cloudUser)) return;
    refreshFraudBlacklist();
    const timer = setInterval(() => {
      refreshOrders(false);
    }, 15000);
    return () => clearInterval(timer);
  }, [isAdminLoggedIn, adminToken, cloudUser, refreshOrders, refreshFraudBlacklist]);

  const handleConnectCloud = useCallback(
    async (silentSuccess = false): Promise<boolean> => {
      if (cloudUser) return true;
      setIsConnectingCloud(true);
      try {
        const user = await signInAdminWithGoogle();
        setCloudUser(user);
        await seedFirestoreIfEmpty(storeSnapshotRef.current);
        if (!silentSuccess) {
          showToast('ক্লাউড ডাটাবেস সংযুক্ত হয়েছে! এখন ছবি ও ডাটা স্থায়ীভাবে সেভ থাকবে।');
        }
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const code = (err as { code?: string })?.code || '';
        if (msg.startsWith('UNAUTHORIZED_ADMIN_EMAIL:')) {
          showToast('শুধুমাত্র অ্যাডমিন Google অ্যাকাউন্ট দিয়ে কানেক্ট করুন।');
        } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
          showToast('ব্রাউজার পপআপ ব্লক করেছে — উপরের "ক্লাউড সেভ চালু করুন" বাটনে ক্লিক করুন।');
        } else if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
          showToast(
            `ডোমেইনটি (${window.location.hostname}) Firebase Auth Authorized Domains-এ যোগ করুন।`
          );
        } else {
          showToast('ক্লাউড সেভ চালু করতে উপরের "ক্লাউড সেভ চালু করুন" বাটনে ক্লিক করে Google লগইন করুন।');
        }
        return false;
      } finally {
        setIsConnectingCloud(false);
      }
    },
    [cloudUser, showToast]
  );

  const handleAdminButtonClick = () => {
    if (isAdminLoggedIn) {
      setIsAdminPanelOpen((prev) => !prev);
      return;
    }
    setLoginError('');
    setIsLoginModalOpen(true);
  };

  const handleLoginSubmit = async (password: string) => {
    if (!password) {
      setLoginError('পাসওয়ার্ড লিখুন।');
      return;
    }
    const res = await apiAdminLogin(password);
    if (!res.ok || !res.token) {
      setLoginError(res.error === 'NETWORK_ERROR' ? 'সার্ভার সংযোগ পাওয়া যাচ্ছে না।' : 'ভুল পাসওয়ার্ড!');
      return;
    }

    setAdminToken(res.token);
    setIsAdminLoggedIn(true);
    setIsAdminPanelOpen(true);
    // Hide storefront products initially on admin login so settings can be edited smoothly
    setShowAdminProductPreview(false);
    setIsLoginModalOpen(false);
    setLoginError('');
    await Promise.all([refreshOrders(false, res.token), refreshFraudBlacklist(res.token)]);
    showToast('অ্যাডমিন লগইন সফল হয়েছে!');
  };

  const handleAdminLogout = () => {
    setAdminToken('');
    setIsAdminLoggedIn(false);
    setIsAdminPanelOpen(false);
    setShowAdminProductPreview(false);
    showToast('অ্যাডমিন প্যানেল লগআউট করা হয়েছে।');
  };

  const handleChangePassword = async (currentPw: string, newPw: string): Promise<boolean> => {
    const res = await apiChangeAdminPassword(currentPw, newPw, adminToken);
    if (!res.ok) {
      showToast(res.error === 'WRONG_CURRENT_PASSWORD' ? 'বর্তমান পাসওয়ার্ড ভুল।' : 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
      return false;
    }
    if (res.token) setAdminToken(res.token);
    showToast('পাসওয়ার্ড পরিবর্তন হয়েছে।');
    return true;
  };

  const handleAddToCart = (
    product: Product,
    selectedVariants: Record<string, string> = {},
    unitPrice?: number,
    qtyToAdd = 1
  ) => {
    const variantsEnabled = settings.enableVariants !== false;
    const activeGroups = variantsEnabled ? product.variants || [] : [];
    const cleanSelected: Record<string, string> = {};
    for (const g of activeGroups) {
      if (selectedVariants[g.name]) {
        cleanSelected[g.name] = selectedVariants[g.name];
      }
    }
    const variantSummary = formatVariantSummary(activeGroups, cleanSelected);
    const cartKey = variantSummary ? `${product.id}::${variantSummary}` : String(product.id);
    const resolvedPrice =
      typeof unitPrice === 'number' && unitPrice > 0
        ? unitPrice
        : resolveProductVariantPrice(product, cleanSelected);
    const qty = Math.max(1, Math.round(qtyToAdd || 1));

    setCart((prev) => {
      const existing = prev.find((item) => (item.cartKey || String(item.id)) === cartKey);
      if (existing) {
        return prev.map((item) =>
          (item.cartKey || String(item.id)) === cartKey
            ? { ...item, qty: item.qty + qty }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          cartKey,
          title: product.title,
          image: product.images?.[0] || '',
          variantSummary: variantSummary || undefined,
          selectedVariants: Object.keys(cleanSelected).length > 0 ? cleanSelected : undefined,
          price: resolvedPrice,
          qty,
          isFreeDelivery: Boolean(product.isFreeDelivery),
          weightKg:
            typeof product.weightKg === 'number' && product.weightKg > 0 ? product.weightKg : 0.5,
        },
      ];
    });
    void apiTrackAddToCart(product.id);
    const displayTitle = getLocalizedProductTitle(product, lang);
    const label = variantSummary ? `${displayTitle} (${variantSummary})` : displayTitle;
    showToast(
      lang === 'bn' ? `"${label}" কার্টে যোগ হয়েছে!` : `"${label}" ${t.addedToast}`
    );
  };

  const handleRequestAddToCart = (product: Product) => {
    const variantsEnabled = settings.enableVariants !== false;
    if (variantsEnabled && product.variants && product.variants.length > 0) {
      setVariantPromptProduct(product);
      return;
    }
    const { effectivePrice } = getProductPricing(product);
    handleAddToCart(product, {}, effectivePrice, 1);
  };

  const handleInstantBuyNow = (
    product: Product,
    selectedVariants: Record<string, string> = {},
    unitPrice?: number,
    qtyToAdd = 1
  ) => {
    const { effectivePrice } = getProductPricing(product);
    handleAddToCart(product, selectedVariants, unitPrice ?? effectivePrice, qtyToAdd);
    setIsCartOpen(false);
    setStoreView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCardBuyNow = (product: Product) => {
    const variantsEnabled = settings.enableVariants !== false;
    if (variantsEnabled && product.variants && product.variants.length > 0) {
      setVariantPromptProduct(product);
      return;
    }
    handleInstantBuyNow(product);
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    apiTrackProductView(product.id);
    setRecentlyViewedIds((prev) => {
      const next = [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 10);
      try {
        localStorage.setItem('trusted_shop_recently_viewed', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleUpdateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          (item.cartKey || String(item.id)) === cartKey
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handlePlaceOrder = async (order: Order): Promise<void> => {
    const apiRes = await apiCreateOrder(order).catch(() => ({
      ok: false,
      emailSent: false,
      error: undefined,
      message: undefined,
      order: undefined,
    }));

    if (!apiRes.ok && apiRes.error === 'BLACKLISTED_PHONE') {
      showToast(
        apiRes.message || 'Please contact support via WhatsApp to confirm this order.'
      );
      return;
    }

    const finalOrder: Order = apiRes.order ? { ...order, ...apiRes.order } : order;

    knownOrderIdsRef.current.add(finalOrder.orderId);
    setOrders((prev) => {
      const next = [finalOrder, ...prev];
      try {
        localStorage.setItem('trusted_shop_orders', JSON.stringify(next.slice(0, 300)));
      } catch {
        // ignore
      }
      return next;
    });

    const [fsRes] = await Promise.all([
      fsCreateOrder(finalOrder).catch(() => false),
      sendToGoogleScript(finalOrder, settings).catch(() => false),
    ]);

    setCart([]);
    setIsCartOpen(false);

    if (isAdminLoggedIn) {
      playNewOrderChime(false);
      setNewOrderIds((prev) => new Set(prev).add(finalOrder.orderId));
      showToast(`New Order Received! Order #${finalOrder.orderId} — ${finalOrder.customerName} (৳${finalOrder.total})`);
    }

    const whatsappUrl = buildOrderWhatsAppUrl(finalOrder, settings);
    setSuccessInfo({ order: finalOrder, saved: fsRes || apiRes.ok, whatsappUrl });
  };

  const handleSaveSettings = async (
    next: StoreSettings,
    options?: { promptCloud?: boolean; successToast?: string }
  ): Promise<boolean> => {
    const savedAt = Date.now();
    const normalizedNext: StoreSettings = {
      ...next,
      highlightedProductIds: normalizeHighlightedProductIds(next.highlightedProductIds),
      updatedAt: savedAt,
    };
    latestSettingsUpdatedAtRef.current = savedAt;
    setSettings(normalizedNext);
    storeSnapshotRef.current = {
      ...storeSnapshotRef.current,
      settings: normalizedNext,
    };

    const shouldPromptCloud = options?.promptCloud !== false;
    let cloudOk = Boolean(cloudUser);
    if (!cloudOk && shouldPromptCloud) {
      cloudOk = await handleConnectCloud(true);
    }

    pendingSettingsSavesRef.current += 1;
    let fsOk = false;
    let apiOk = false;

    const runSave = async () => {
      apiOk = await apiSaveConfig('settings', normalizedNext, adminToken);
      if (cloudOk) {
        try {
          await fsSaveConfig('settings', normalizedNext);
          fsOk = true;
          try {
            localStorage.removeItem('trusted_shop_pending_settings');
          } catch {
            // ignore
          }
        } catch {
          fsOk = false;
        }
      }
      if (!fsOk) {
        try {
          localStorage.setItem('trusted_shop_pending_settings', JSON.stringify(normalizedNext));
        } catch {
          // ignore
        }
      }
    };

    try {
      const chained = settingsSaveChainRef.current.then(runSave, runSave);
      settingsSaveChainRef.current = chained;
      await chained;
    } finally {
      pendingSettingsSavesRef.current = Math.max(0, pendingSettingsSavesRef.current - 1);
    }

    if (options?.successToast === '') {
      return fsOk || apiOk;
    }

    if (fsOk) {
      showToast(options?.successToast || 'সেটিংস স্থায়ীভাবে ক্লাউডে সেভ ও লাইভ আপডেট হয়েছে!');
    } else if (apiOk) {
      showToast(
        options?.successToast || 'সেটিংস সার্ভারে সেভ ও লাইভ আপডেট হয়েছে!'
      );
    } else {
      showToast('সেটিংস সেভ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
    return fsOk || apiOk;
  };

  const handleDeleteOrder = async (orderId: string) => {
    const cloudOk = cloudUser ? true : false;
    if (cloudOk) {
      await fsDeleteOrder(orderId).catch(() => undefined);
    }
    const ok = await apiDeleteOrder(orderId, adminToken);
    if (!ok && !cloudOk) {
      showToast('অর্ডার ডিলিট করা যায়নি।');
      return;
    }

    knownOrderIdsRef.current.delete(orderId);
    setNewOrderIds((prev) => {
      const next = new Set(prev);
      next.delete(orderId);
      return next;
    });

    setOrders((prev) => prev.filter((o) => o.orderId !== orderId));
    showToast(`অর্ডার ${orderId} স্থায়ীভাবে ডিলিট করা হয়েছে।`);
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: string,
    meta?: { cancelReason?: string; cancelledBy?: string }
  ) => {
    const cleanStatus = status.trim();
    if (!orderId || !cleanStatus) return;

    const patch: { status: string; cancelReason?: string; cancelledBy?: string } = {
      status: cleanStatus,
      ...(meta?.cancelReason !== undefined ? { cancelReason: meta.cancelReason.trim() } : {}),
      ...(meta?.cancelledBy ? { cancelledBy: meta.cancelledBy.trim() } : {}),
    };

    setOrders((prev) => prev.map((o) => (o.orderId === orderId ? { ...o, ...patch } : o)));
    await Promise.all([
      apiUpdateOrderMeta(orderId, patch, adminToken),
      cloudUser ? fsUpdateOrderMeta(orderId, patch) : Promise.resolve(false),
    ]);
    if (cleanStatus.toLowerCase() === 'cancelled') {
      showToast('Order Cancelled');
    } else {
      showToast(`অর্ডার ${orderId} স্ট্যাটাস "${cleanStatus}" আপডেট হয়েছে।`);
    }
  };

  const handleSendOrderToPathao = async (
    order: Order
  ): Promise<{ ok: boolean; consignmentId?: string; error?: string }> => {
    if (order.pathaoConsignmentId) {
      return {
        ok: false,
        consignmentId: order.pathaoConsignmentId,
        error: `অর্ডারটি ইতিমধ্যেই Pathao-তে পাঠানো হয়েছে (${order.pathaoConsignmentId})।`,
      };
    }

    const res = await apiSendOrderToPathao(order, adminToken);
    if (res.consignmentId) {
      const consignmentId = res.consignmentId;
      const pathaoStatus = res.orderStatus || 'Pending';
      const pathaoSentAt = res.sentAt || Date.now();
      const nextStatus = 'Sent to Pathao';

      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === order.orderId
            ? {
                ...o,
                pathaoConsignmentId: consignmentId,
                pathaoStatus,
                pathaoSentAt,
                status: nextStatus,
              }
            : o
        )
      );

      await Promise.all([
        apiUpdateOrderMeta(
          order.orderId,
          { pathaoConsignmentId: consignmentId, pathaoStatus, pathaoSentAt, status: nextStatus },
          adminToken
        ),
        cloudUser
          ? fsUpdateOrderMeta(order.orderId, {
              pathaoConsignmentId: consignmentId,
              pathaoStatus,
              pathaoSentAt,
              status: nextStatus,
            })
          : Promise.resolve(false),
      ]);
    }

    if (res.ok && res.consignmentId) {
      showToast(`Pathao-তে পাঠানো হয়েছে! Consignment ID: ${res.consignmentId}`);
      return { ok: true, consignmentId: res.consignmentId };
    }

    const errMsg = res.error || 'Pathao-তে অর্ডার পাঠানো যায়নি।';
    showToast(errMsg);
    return { ok: false, consignmentId: res.consignmentId, error: errMsg };
  };

  const handleToggleFraudBlacklist = async (
    rawIdentifier: string,
    shouldBlacklist: boolean,
    note = ''
  ): Promise<boolean> => {
    const identifier = normalizeCustomerIdentifier(rawIdentifier);
    if (!identifier || identifier.length < 4) {
      showToast('সঠিক মোবাইল নম্বর বা ইমেইল দিন।');
      return false;
    }

    let nextEntries: FraudBlacklistEntry[];
    if (shouldBlacklist) {
      const res = await apiAddFraudBlacklist(
        identifier,
        note || 'ফ্রড / রিটার্ন ঝুঁকি',
        adminToken
      );
      if (res.ok && Array.isArray(res.entries)) {
        nextEntries = res.entries;
      } else {
        const entry: FraudBlacklistEntry = {
          identifier,
          note: (note || 'ফ্রড / রিটার্ন ঝুঁকি').trim(),
          markedAt: new Date().toLocaleString('bn-BD'),
        };
        nextEntries = [
          entry,
          ...fraudBlacklist.filter((e) => normalizeCustomerIdentifier(e.identifier) !== identifier),
        ];
      }
      showToast(`${identifier} ব্ল্যাকলিস্ট (Fraud List)-এ যুক্ত হয়েছে!`);
    } else {
      const res = await apiRemoveFraudBlacklist(identifier, adminToken);
      if (res.ok && Array.isArray(res.entries)) {
        nextEntries = res.entries;
      } else {
        nextEntries = fraudBlacklist.filter(
          (e) => normalizeCustomerIdentifier(e.identifier) !== identifier
        );
      }
      showToast(`${identifier} ব্ল্যাকলিস্ট থেকে সরানো হয়েছে।`);
    }

    setFraudBlacklist(nextEntries);
    if (cloudUser) {
      await fsSaveFraudBlacklist(nextEntries).catch(() => undefined);
    }
    return true;
  };

  const handleSaveProduct = async (product: Product, isEdit: boolean): Promise<boolean> => {
    const cleanProduct: Product = {
      ...product,
      images: (product.images || [])
        .map((u) => {
          if (typeof u !== 'string') return '';
          if (u.startsWith('fbimg://') || u.startsWith('/uploads/') || /^data:image\//i.test(u)) {
            return u;
          }
          return normalizeImageUrlInput(u);
        })
        .filter(
          (u) =>
            Boolean(u) &&
            (u.startsWith('fbimg://') ||
              u.startsWith('/uploads/') ||
              /^https?:\/\//i.test(u) ||
              (/^data:image\//i.test(u) && u.length <= 400 * 1024))
        ),
    };

    const cloudOk = await handleConnectCloud(true);
    let fsSaved = false;
    if (cloudOk) {
      try {
        await fsSaveProduct(cleanProduct);
        fsSaved = true;
      } catch {
        fsSaved = false;
      }
    }

    const res = await apiSaveProduct(cleanProduct, isEdit, adminToken);
    if (!fsSaved && (!res.ok || !res.products)) {
      showToast('প্রোডাক্ট ডাটাবেসে সেভ করা যায়নি! অনুগ্রহ করে আবার চেষ্টা করুন।');
      return false;
    }

    if (fsSaved) {
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === cleanProduct.id);
        return exists
          ? prev.map((p) => (p.id === cleanProduct.id ? cleanProduct : p))
          : [cleanProduct, ...prev];
      });
      showToast(
        isEdit
          ? 'প্রোডাক্ট ও ছবি স্থায়ীভাবে ক্লাউডে আপডেট হয়েছে!'
          : 'প্রোডাক্ট ও ছবি স্থায়ীভাবে ক্লাউডে সেভ হয়েছে!'
      );
    } else if (res.ok && res.products) {
      setProducts(res.products);
      showToast(
        'সতর্কতা: ছবি সাময়িকভাবে সেভ হয়েছে — পাবলিশড অ্যাপে স্থায়ী করতে "ক্লাউড সেভ চালু করুন" ক্লিক করুন!'
      );
    }

    return true;
  };

  const handleDeleteProduct = async (id: number) => {
    const cloudOk = await handleConnectCloud(true);
    let fsDeleted = false;
    if (cloudOk) {
      try {
        await fsDeleteProduct(id);
        fsDeleted = true;
      } catch {
        fsDeleted = false;
      }
    }

    const res = await apiDeleteProduct(id, adminToken);
    if (!fsDeleted && (!res.ok || !res.products)) {
      showToast('প্রোডাক্ট ডিলিট করা যায়নি।');
      return;
    }
    if (fsDeleted) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } else if (res.products) {
      setProducts(res.products);
    }

    const currentHighlights = normalizeHighlightedProductIds(
      storeSnapshotRef.current.settings.highlightedProductIds
    );
    if (currentHighlights.includes(id)) {
      await handleSaveSettings(
        {
          ...storeSnapshotRef.current.settings,
          highlightedProductIds: currentHighlights.filter((hid) => hid !== id),
        },
        { promptCloud: false, successToast: '' }
      );
    }
    showToast('প্রোডাক্ট মুছে ফেলা হয়েছে।');
  };

  const handleSaveVouchers = async (next: Voucher[]) => {
    const cloudOk = await handleConnectCloud(true);
    let fsOk = false;
    if (cloudOk) {
      try {
        await fsSaveConfig('vouchers', next);
        fsOk = true;
      } catch {
        fsOk = false;
      }
    }
    const ok = await apiSaveConfig('vouchers', next, adminToken);
    if (fsOk || ok) {
      setVouchers(next);
      showToast('কুপন সেভ হয়েছে!');
    } else {
      showToast('কুপন সেভ করা যায়নি।');
    }
  };

  const handleSaveSubCategories = async (next: SubCategoriesMap) => {
    const cloudOk = await handleConnectCloud(true);
    let fsOk = false;
    if (cloudOk) {
      try {
        await fsSaveConfig('subCategories', next);
        fsOk = true;
      } catch {
        fsOk = false;
      }
    }
    const ok = await apiSaveConfig('subCategories', next, adminToken);
    if (fsOk || ok) {
      setSubCategories(next);
      showToast('সাব-ক্যাটাগরি আপডেট হয়েছে!');
    } else {
      showToast('সাব-ক্যাটাগরি সেভ করা যায়নি।');
    }
  };

  const handleSaveVariantPresets = async (next: VariantPreset[]) => {
    const cloudOk = await handleConnectCloud(true);
    let fsOk = false;
    if (cloudOk) {
      try {
        await fsSaveConfig('variantPresets', next);
        fsOk = true;
      } catch {
        fsOk = false;
      }
    }
    const ok = await apiSaveConfig('variantPresets', next, adminToken);
    if (fsOk || ok) {
      setVariantPresets(next);
      showToast('ভেরিয়েন্ট টেমপ্লেট সেভ হয়েছে!');
    } else {
      showToast('ভেরিয়েন্ট টেমপ্লেট সেভ করা যায়নি।');
    }
  };

  const handleAddCategory = async (name: string): Promise<boolean> => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast('ক্যাটাগরির নাম লিখুন।');
      return false;
    }
    if (categories.includes(trimmed)) {
      showToast('এই ক্যাটাগরি আগেই আছে।');
      return false;
    }
    const next = [...categories, trimmed];
    const cloudOk = await handleConnectCloud(true);
    let fsOk = false;
    if (cloudOk) {
      try {
        await fsSaveConfig('categories', next);
        fsOk = true;
      } catch {
        fsOk = false;
      }
    }
    const ok = await apiSaveConfig('categories', next, adminToken);
    if (!fsOk && !ok) {
      showToast('ক্যাটাগরি সেভ করা যায়নি।');
      return false;
    }
    setCategories(next);
    showToast('নতুন ক্যাটাগরি যোগ হয়েছে!');
    return true;
  };

  const handleEditCategory = async (oldName: string, newName: string): Promise<boolean> => {
    const trimmed = newName.trim();
    if (!trimmed) {
      showToast('ক্যাটাগরির নাম লিখুন।');
      return false;
    }
    if (trimmed === oldName) return true;
    if (categories.includes(trimmed)) {
      showToast('এই নামে আরেকটি ক্যাটাগরি আছে।');
      return false;
    }

    const nextCategories = categories.map((c) => (c === oldName ? trimmed : c));
    let nextSubs = subCategories;
    if (subCategories[oldName]) {
      nextSubs = { ...subCategories, [trimmed]: subCategories[oldName] };
      delete nextSubs[oldName];
    }
    const affectedProducts = products.filter((p) => p.category === oldName);

    const cloudOk = await handleConnectCloud(true);
    let fsOk = false;
    if (cloudOk) {
      try {
        await Promise.all([
          fsSaveConfig('categories', nextCategories),
          fsSaveConfig('subCategories', nextSubs),
          ...affectedProducts.map((p) => fsSaveProduct({ ...p, category: trimmed })),
        ]);
        fsOk = true;
      } catch {
        fsOk = false;
      }
    }

    const res = await apiRenameCategory(oldName, trimmed, adminToken);
    if (!fsOk && !res.ok) {
      showToast('ক্যাটাগরি আপডেট করা যায়নি।');
      return false;
    }

    if (fsOk) {
      setCategories(nextCategories);
      setSubCategories(nextSubs);
      setProducts((prev) =>
        prev.map((p) => (p.category === oldName ? { ...p, category: trimmed } : p))
      );
    } else {
      setCategories(res.categories || nextCategories);
      setSubCategories(res.subCategories || nextSubs);
      setProducts(
        res.products || products.map((p) => (p.category === oldName ? { ...p, category: trimmed } : p))
      );
    }
    if (activeCategory === oldName) {
      setActiveCategory(trimmed);
    }

    showToast('ক্যাটাগরি আপডেট হয়েছে!');
    return true;
  };

  const handleDeleteCategory = async (name: string) => {
    const nextCategories = categories.filter((c) => c !== name);
    let nextSubs = subCategories;
    if (subCategories[name]) {
      nextSubs = { ...subCategories };
      delete nextSubs[name];
    }

    const cloudOk = await handleConnectCloud(true);
    let fsOk = false;
    if (cloudOk) {
      try {
        await Promise.all([
          fsSaveConfig('categories', nextCategories),
          fsSaveConfig('subCategories', nextSubs),
        ]);
        fsOk = true;
      } catch {
        fsOk = false;
      }
    }

    const [catOk, subOk] = await Promise.all([
      apiSaveConfig('categories', nextCategories, adminToken),
      apiSaveConfig('subCategories', nextSubs, adminToken),
    ]);
    if (!fsOk && (!catOk || !subOk)) {
      showToast('ক্যাটাগরি ডিলিট করা যায়নি।');
      return;
    }

    setCategories(nextCategories);
    setSubCategories(nextSubs);
    if (activeCategory === name) {
      setActiveCategory('all');
      setActiveSubCategory('all');
    }

    showToast(`ক্যাটাগরি "${name}" ডিলিট হয়েছে।`);
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const currentSubs = activeCategory !== 'all' ? subCategories[activeCategory] || [] : [];
  const t = getTranslations(lang);

  // Open product detail modal directly when visiting ?product=<id>
  useEffect(() => {
    if (deepLinkOpenedRef.current || !products.length || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const pid = Number(params.get('product'));
    if (Number.isFinite(pid) && pid > 0) {
      const target = products.find((p) => Number(p.id) === pid);
      if (target) {
        deepLinkOpenedRef.current = true;
        setSelectedProduct(target);
      }
    }
  }, [products]);

  const handleToggleWishlist = async (product: Product) => {
    if (!customer || !customerToken) {
      setIsAuthModalOpen(true);
      return;
    }
    const currentList = Array.isArray(customer.wishlistProductIds)
      ? customer.wishlistProductIds
      : [];
    const exists = currentList.includes(product.id);
    const nextList = exists
      ? currentList.filter((id) => id !== product.id)
      : [...currentList, product.id];
    setCustomer({ ...customer, wishlistProductIds: nextList });
    const res = await apiUpdateCustomerWishlist(nextList, customerToken);
    if (!res.ok) {
      setCustomer({ ...customer, wishlistProductIds: currentList });
      showToast(lang === 'bn' ? 'উইশলিস্ট আপডেট হয়নি।' : 'Could not update wishlist.');
      return;
    }
    showToast(
      exists
        ? lang === 'bn'
          ? 'উইশলিস্ট থেকে সরানো হয়েছে।'
          : 'Removed from wishlist.'
        : lang === 'bn'
          ? 'উইশলিস্টে যোগ হয়েছে!'
          : 'Added to wishlist!'
    );
  };

  const handleCustomerLogout = () => {
    if (customerToken) void apiCustomerLogout(customerToken);
    try {
      localStorage.removeItem('trusted_shop_customer_profile_v1');
      localStorage.removeItem('trusted_shop_customer_token_v1');
    } catch {
      // ignore
    }
    setCustomer(null);
    setCustomerToken('');
    setIsAccountModalOpen(false);
    showToast(lang === 'bn' ? 'সফলভাবে লগআউট হয়েছে।' : 'Logged out successfully.');
  };

  const handleReviewCreated = (
    review: ProductReview,
    updatedProduct?: Product,
    nextReviews?: ProductReview[]
  ) => {
    if (Array.isArray(nextReviews)) {
      setReviews(nextReviews);
    } else {
      setReviews((prev) => [review, ...prev]);
    }
    if (updatedProduct) {
      setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
    }
  };

  const handleAdminReviewsChanged = (nextReviews: ProductReview[], updatedProduct?: Product) => {
    setReviews(nextReviews);
    if (updatedProduct) {
      setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
    }
  };

  const topReviewedProducts = products.filter(
    (p) => p.topReviewed && (p.status !== 'Inactive' || isAdminLoggedIn)
  );

  const q = searchQuery.trim().toLowerCase();
  const highlightIds = normalizeHighlightedProductIds(settings.highlightedProductIds);
  const highlightRank = new Map<number, number>();
  highlightIds.forEach((id, idx) => {
    if (!highlightRank.has(id)) {
      highlightRank.set(id, idx);
    }
  });

  const filteredProducts = products
    .filter((p) => {
      if (p.deletedAt && !isAdminLoggedIn) return false;
      if (p.status === 'Inactive' && !isAdminLoggedIn) return false;
      // On Customer Home Page (no category filter, no search), only display curated Home products
      if (activeCategory === 'all' && !q && p.showOnHome === false) return false;
      const matchCat =
        activeCategory === 'all'
          ? true
          : activeCategory === FREE_DELIVERY_CATEGORY_KEY
            ? Boolean(p.isFreeDelivery)
            : p.category === activeCategory;
      const matchSub = activeSubCategory === 'all' || p.subCategory === activeSubCategory;
      const matchSearch =
        !q ||
        (p.title || '').toLowerCase().includes(q) ||
        getLocalizedProductTitle(p, 'en').toLowerCase().includes(q) ||
        getLocalizedProductTitle(p, 'bn').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        getLocalizedCategory(p.category, 'en').toLowerCase().includes(q) ||
        getLocalizedCategory(p.category, 'bn').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        getLocalizedProductDescription(p, 'en').toLowerCase().includes(q);
      return matchCat && matchSub && matchSearch;
    })
    .sort((a, b) => {
      if (activeCategory === 'all' && !q && sortOrder === 'default') {
        const oa =
          typeof a.homeOrder === 'number' && Number.isFinite(a.homeOrder) && a.homeOrder > 0
            ? a.homeOrder
            : Number.MAX_SAFE_INTEGER;
        const ob =
          typeof b.homeOrder === 'number' && Number.isFinite(b.homeOrder) && b.homeOrder > 0
            ? b.homeOrder
            : Number.MAX_SAFE_INTEGER;
        if (oa !== ob) return oa - ob;
      }

      const isElectronics = (p: Product) => {
        const raw = (p.category || '').trim().toLowerCase();
        const en = (p.categoryEn || '').trim().toLowerCase();
        const locEn = getLocalizedCategory(p.category, 'en').trim().toLowerCase();
        return (
          raw === 'electronics' ||
          raw === 'ইলেকট্রনিক্স' ||
          en === 'electronics' ||
          locEn === 'electronics'
        );
      };
      const aElec = isElectronics(a);
      const bElec = isElectronics(b);
      if (aElec !== bElec) return aElec ? 1 : -1;

      if (sortOrder === 'low_high') {
        return getProductPricing(a).effectivePrice - getProductPricing(b).effectivePrice;
      }
      if (sortOrder === 'high_low') {
        return getProductPricing(b).effectivePrice - getProductPricing(a).effectivePrice;
      }
      const ra = highlightRank.get(Math.trunc(Number(a.id)));
      const rb = highlightRank.get(Math.trunc(Number(b.id)));
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return 0;
    });

  const isCleanAdminView = isAdminLoggedIn && isAdminPanelOpen && !isPreviewingStore;
  // Hide storefront products when admin is in clean Admin View unless "All Products" preview or "Preview Customer Store" is active
  const shouldShowStorefrontProducts = !isCleanAdminView || showAdminProductPreview;

  // All visible active products for 3-section Home Page layout
  const allActiveProducts = products
    .filter((p) => {
      if (p.deletedAt && !isAdminLoggedIn) return false;
      if (p.status === 'Inactive' && !isAdminLoggedIn) return false;
      return true;
    })
    .sort((a, b) => {
      const ra = highlightRank.get(Math.trunc(Number(a.id)));
      const rb = highlightRank.get(Math.trunc(Number(b.id)));
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return 0;
    });

  // Top section: Admin-selected "Show on Home" highlighted products
  const featuredHomeProducts = (() => {
    const marked = allActiveProducts.filter((p) => p.showOnHome === true);
    if (marked.length > 0) {
      return [...marked].sort((a, b) => {
        const oa =
          typeof a.homeOrder === 'number' && Number.isFinite(a.homeOrder) && a.homeOrder > 0
            ? a.homeOrder
            : Number.MAX_SAFE_INTEGER;
        const ob =
          typeof b.homeOrder === 'number' && Number.isFinite(b.homeOrder) && b.homeOrder > 0
            ? b.homeOrder
            : Number.MAX_SAFE_INTEGER;
        if (oa !== ob) return oa - ob;
        const ra = highlightRank.get(Math.trunc(Number(a.id)));
        const rb = highlightRank.get(Math.trunc(Number(b.id)));
        if (ra !== undefined && rb !== undefined) return ra - rb;
        if (ra !== undefined) return -1;
        if (rb !== undefined) return 1;
        return 0;
      });
    }
    return filteredProducts;
  })();

  // Middle section: Category-wise grouped products in admin category order
  const categoryCarouselGroups = categories
    .map((cat) => ({
      category: cat,
      items: allActiveProducts.filter((p) => p.category === cat),
    }))
    .filter((group) => group.items.length > 0);

  // Verified Delivered Buyer check for currently open Product Details Modal
  const selectedProductDeliveredOrderId = (() => {
    if (!selectedProduct || !customerToken) return '';
    const match = customerOrders.find(
      (o) =>
        String(o.status || '').trim().toLowerCase() === 'delivered' &&
        (o.items || []).some((i) => Number(i.id) === Number(selectedProduct.id))
    );
    return match?.orderId || '';
  })();

  const hasReviewedSelectedProduct = (() => {
    if (!selectedProduct || !customerToken) return false;
    return reviews.some(
      (r) =>
        Number(r.productId) === Number(selectedProduct.id) &&
        ((selectedProductDeliveredOrderId && r.orderId === selectedProductDeliveredOrderId) ||
          (customer?.customerId && r.customerId === customer.customerId))
    );
  })();

  const isDefaultAllHomeView = activeCategory === 'all' && !q;
  const freeDeliveryThreshold = Math.max(
    0,
    Math.round(Number(settings.freeDeliveryMinAmount) || 1000)
  );
  const waDigits = String(settings.waNumber || '').replace(/\D+/g, '');
  const waChatHref = waDigits
    ? `https://wa.me/${waDigits.startsWith('88') ? waDigits : waDigits.startsWith('0') ? `88${waDigits}` : waDigits}?text=${encodeURIComponent(
        lang === 'bn'
          ? 'আসসালামু আলাইকুম! ট্রাস্টেড শপ থেকে একটি পণ্য সম্পর্কে জানতে চাই।'
          : 'Hello! I have a question about Trusted Shop products.'
      )}`
    : '';

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0B1E38]">
      {!isCleanAdminView && <AnnouncementBar settings={settings} lang={lang} />}
      {!isCleanAdminView && (
        <Header
          settings={settings}
          cartCount={totalCartCount}
          lang={lang}
          searchQuery={searchQuery}
          customer={customer}
          onSearchChange={(val) => {
            setSearchQuery(val);
            if (storeView !== 'storefront') setStoreView('storefront');
          }}
          onLanguageChange={handleLanguageChange}
          onToggleCart={() => setIsCartOpen((prev) => !prev)}
          onVerifyClick={() => setIsVerifyModalOpen(true)}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          onAccountClick={() => {
            if (customer) {
              setAccountTab('dashboard');
              setIsAccountModalOpen(true);
            } else {
              setIsAuthModalOpen(true);
            }
          }}
          onHomeClick={() => {
            setStoreView('storefront');
            setActiveCategory('all');
            setActiveSubCategory('all');
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <main
        className={
          isCleanAdminView
            ? 'flex min-h-[100dvh] w-full flex-1 flex-col p-0'
            : 'mx-auto w-full max-w-[1200px] flex-1 px-3 py-4 pb-20 sm:px-5 sm:py-5'
        }
      >
        <AdminPanel
          isOpen={isCleanAdminView}
          adminToken={adminToken}
          settings={settings}
          products={products}
          orders={orders}
          fraudBlacklist={fraudBlacklist}
          vouchers={vouchers}
          categories={categories}
          subCategories={subCategories}
          variantPresets={variantPresets}
          newOrderIds={newOrderIds}
          showAllProducts={showAdminProductPreview}
          cloudConnected={Boolean(cloudUser)}
          isConnectingCloud={isConnectingCloud}
          onConnectCloud={() => handleConnectCloud(false)}
          onToggleAllProducts={() => setShowAdminProductPreview((prev) => !prev)}
          onPreviewStore={() => {
            setIsPreviewingStore(true);
            setStoreView('storefront');
            setActiveCategory('all');
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onClearNewOrders={() => setNewOrderIds(new Set())}
          onMarkOrderRead={(orderId) =>
            setNewOrderIds((prev) => {
              if (!prev.has(orderId)) return prev;
              const next = new Set(prev);
              next.delete(orderId);
              return next;
            })
          }
          onLogout={handleAdminLogout}
          onSaveSettings={handleSaveSettings}
          onChangePassword={handleChangePassword}
          onRefreshOrders={refreshOrders}
          onDeleteOrder={handleDeleteOrder}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onSendOrderToPathao={handleSendOrderToPathao}
          onToggleFraudBlacklist={handleToggleFraudBlacklist}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onSaveVouchers={handleSaveVouchers}
          onAddCategory={handleAddCategory}
          onEditCategory={handleEditCategory}
          onDeleteCategory={handleDeleteCategory}
          onSaveSubCategories={handleSaveSubCategories}
          onSaveVariantPresets={handleSaveVariantPresets}
          reviews={reviews}
          onReviewsChanged={handleAdminReviewsChanged}
          onToast={showToast}
        />

        {storeView === 'checkout' ? (
          <CheckoutPage
            cart={cart}
            products={products}
            settings={settings}
            vouchers={vouchers}
            lang={lang}
            customer={customer}
            selectedCartKeys={selectedCartKeys}
            onUpdateCartQty={handleUpdateCartQty}
            onOpenAddressBook={() => {
              if (!customer) {
                setIsAuthModalOpen(true);
              } else {
                setAccountSubView('addresses');
                setIsAccountModalOpen(true);
              }
            }}
            onEditCart={() => setIsCartOpen(true)}
            onBackHome={() => {
              setStoreView('storefront');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPlaceOrder={handlePlaceOrder}
          />
        ) : storeView === 'order_details' && activeOrderDetails ? (
          <OrderDetailsView
            order={activeOrderDetails}
            settings={settings}
            lang={lang}
            onContinueShopping={() => {
              setStoreView('storefront');
              setActiveOrderDetails(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
            {!isCleanAdminView && (
              <>
                <div className="mb-3 sm:mb-4">
                  <Banner settings={settings} lang={lang} />
                </div>

                <CategoryIconStrip
                  categories={categories}
                  categoryImages={settings.categoryImages}
                  products={products}
                  activeCategory={activeCategory}
                  lang={lang}
                  onSelectCategory={(cat) => {
                    if (categoryTimerRef.current) window.clearTimeout(categoryTimerRef.current);
                    setIsCategoryTransitioning(true);
                    setActiveCategory(cat);
                    setActiveSubCategory('all');
                    if (storeView !== 'storefront') setStoreView('storefront');
                    setCategoryTransitionKey((k) => k + 1);
                    categoryTimerRef.current = window.setTimeout(() => {
                      setIsCategoryTransitioning(false);
                    }, 140);
                    window.setTimeout(() => {
                      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 40);
                  }}
                />
              </>
            )}

            {/* Initial Home Page displays a clean 2-column product grid immediately with no heading or filter bar */}

            {shouldShowStorefrontProducts ? (
              <>
                <div
                  id="catalog-section"
                  ref={catalogSectionRef}
                  className="scroll-mt-[190px] sm:scroll-mt-[150px]"
                />

                {/* Main Split: Persistent Left Sidebar (Account + Sequential Categories) + Product Grid */}
                <div className="flex flex-col items-start gap-3 lg:flex-row lg:gap-4">
                  <aside
                    aria-label={t.filterCategory}
                    className={`w-full shrink-0 space-y-3 lg:sticky lg:top-[78px] lg:block lg:w-[235px] ${
                      showCategoryPanel ? 'block' : 'hidden'
                    }`}
                  >
                    {/* Customer Login / Create Account Box right above the category list */}
                    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs">
                      {customer ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B1E38] text-xs font-black text-white">
                              {(customer.name || 'U').charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-[11px] font-semibold text-slate-500">
                                {t.welcomePrefix}
                              </div>
                              <div className="truncate text-xs font-black text-[#0B1E38]">
                                {customer.name}
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAccountTab('dashboard');
                                setIsAccountModalOpen(true);
                              }}
                              className="cursor-pointer rounded-lg bg-[#0B1E38] px-2 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#10294b]"
                            >
                              {t.dashboard}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAccountTab('wishlist');
                                setIsAccountModalOpen(true);
                              }}
                              className="cursor-pointer rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-[11px] font-extrabold text-[#0B1E38] transition hover:bg-slate-100"
                            >
                              {t.myWishlist}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={handleCustomerLogout}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-bold text-rose-600 transition hover:bg-rose-50"
                          >
                            <LogOut className="h-3 w-3" />
                            <span>{t.logout}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F97316]/15 text-[#F97316]">
                              <UserIcon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-black text-[#0B1E38]">{t.welcomeGuest}</div>
                              <div className="text-[10px] font-semibold text-slate-500">
                                {lang === 'bn' ? 'অর্ডার ট্র্যাক ও উইশলিস্ট সেভ করুন' : 'Track orders & save wishlist'}
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setIsAuthModalOpen(true)}
                              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#0B1E38] px-2 py-2 text-[11px] font-extrabold text-white transition hover:bg-[#10294b]"
                            >
                              <LogIn className="h-3 w-3" />
                              <span>{t.login}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsAuthModalOpen(true)}
                              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#F97316] px-2 py-2 text-[11px] font-extrabold text-white transition hover:bg-[#ea580c]"
                            >
                              <UserPlus className="h-3 w-3" />
                              <span>{lang === 'bn' ? 'সাইন আপ' : 'Register'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sequential Product Category List */}
                    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-[#0B1E38] px-3 py-2.5 text-white">
                        <span className="text-xs font-extrabold">{t.filterCategory}</span>
                        <button
                          type="button"
                          onClick={() => setShowCategoryPanel(false)}
                          className="cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-200 hover:bg-white/10 hover:text-white lg:hidden"
                        >
                          {t.close}
                        </button>
                      </div>
                      <nav className="flex max-h-[60vh] flex-col divide-y divide-slate-100 overflow-y-auto p-1.5">
                        {(() => {
                          const totalActive = products.filter(
                            (p) => p.status !== 'Inactive' || isAdminLoggedIn
                          ).length;
                          const selectCat = (nextCat: string) => {
                            if (categoryTimerRef.current) window.clearTimeout(categoryTimerRef.current);
                            setIsCategoryTransitioning(true);
                            setActiveCategory(nextCat);
                            setActiveSubCategory('all');
                            setCategoryTransitionKey((k) => k + 1);
                            setShowCategoryPanel(false);
                            categoryTimerRef.current = window.setTimeout(() => {
                              setIsCategoryTransitioning(false);
                            }, 140);
                            window.setTimeout(() => {
                              catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 40);
                          };

                          return (
                            <>
                              <button
                                type="button"
                                onClick={() => selectCat('all')}
                                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-extrabold transition ${
                                  activeCategory === 'all'
                                    ? 'bg-[#F97316] text-white shadow-xs'
                                    : 'text-[#0B1E38] hover:bg-slate-100'
                                }`}
                              >
                                <span className="truncate">{t.allCategories}</span>
                                <span
                                  className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                    activeCategory === 'all'
                                      ? 'bg-white/25 text-white'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {totalActive}
                                </span>
                              </button>
                              {categories.map((cat) => {
                                const catLabel = getLocalizedCategory(cat, lang);
                                const isSelected = activeCategory === cat;
                                const subs = subCategories[cat] || [];
                                const catCount = products.filter(
                                  (p) =>
                                    p.category === cat && (p.status !== 'Inactive' || isAdminLoggedIn)
                                ).length;
                                return (
                                  <div key={cat} className="pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => selectCat(cat)}
                                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold transition ${
                                        isSelected
                                          ? 'bg-[#0B1E38] text-white shadow-xs'
                                          : 'text-[#0B1E38] hover:bg-slate-100'
                                      }`}
                                    >
                                      <span className="truncate">{catLabel}</span>
                                      <span
                                        className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                          isSelected
                                            ? 'bg-[#F97316] text-white'
                                            : 'bg-slate-100 text-slate-500'
                                        }`}
                                      >
                                        {catCount}
                                      </span>
                                    </button>
                                    {isSelected && subs.length > 0 && (
                                      <div className="mb-1 ml-2 mt-1 flex flex-col gap-0.5 border-l-2 border-[#F97316]/50 pl-2">
                                        {subs.map((sub) => (
                                          <button
                                            key={sub}
                                            type="button"
                                            onClick={() => {
                                              if (categoryTimerRef.current) window.clearTimeout(categoryTimerRef.current);
                                              setIsCategoryTransitioning(true);
                                              setActiveSubCategory(sub);
                                              setCategoryTransitionKey((k) => k + 1);
                                              categoryTimerRef.current = window.setTimeout(() => {
                                                setIsCategoryTransitioning(false);
                                              }, 140);
                                            }}
                                            className={`w-full cursor-pointer rounded-lg px-2 py-1 text-left text-[11px] font-bold transition ${
                                              activeSubCategory === sub
                                                ? 'bg-[#F97316]/15 text-[#F97316]'
                                                : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1E38]'
                                            }`}
                                          >
                                            {getLocalizedCategory(sub, lang)}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </>
                          );
                        })()}
                      </nav>
                    </div>
                  </aside>

                  {/* Right Side: Filtered Header + Smoothly Loading Product Grid */}
                  <div className="w-full min-w-0 flex-1">
                    {activeCategory !== 'all' && (
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3 py-2 shadow-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (categoryTimerRef.current) window.clearTimeout(categoryTimerRef.current);
                              setIsCategoryTransitioning(true);
                              setActiveCategory('all');
                              setActiveSubCategory('all');
                              setCategoryTransitionKey((k) => k + 1);
                              categoryTimerRef.current = window.setTimeout(() => {
                                setIsCategoryTransitioning(false);
                              }, 140);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-200"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            {t.back}
                          </button>
                        </div>
                        <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                          {filteredProducts.length} {t.productsCount}
                        </span>
                      </div>
                    )}

                    {/* Mobile Sub-category chips */}
                    {currentSubs.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-xs lg:hidden">
                        <button
                          type="button"
                          onClick={() => setActiveSubCategory('all')}
                          className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                            activeSubCategory === 'all'
                              ? 'bg-[#0B1E38] text-white'
                              : 'bg-[#F8FAFC] text-[#0B1E38] hover:bg-slate-200'
                          }`}
                        >
                          {t.allPrefix} {getLocalizedCategory(activeCategory, lang)}
                        </button>
                        {currentSubs.map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setActiveSubCategory(sub)}
                            className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                              activeSubCategory === sub
                                ? 'bg-[#F97316] text-white'
                                : 'bg-[#F8FAFC] text-[#0B1E38] hover:bg-slate-200'
                            }`}
                          >
                            {getLocalizedCategory(sub, lang)}
                          </button>
                        ))}
                      </div>
                    )}

                    {isDefaultAllHomeView ? (
                      allActiveProducts.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm font-bold text-slate-400">
                          {t.noProductsFound}
                        </div>
                      ) : (
                        <div
                          key={`home-3sec-${categoryTransitionKey}`}
                          className={`space-y-8 transition-opacity duration-200 ${
                            isCategoryTransitioning ? 'opacity-40' : 'opacity-100'
                          }`}
                        >
                          {/* 1. Top Section: Admin Highlighted / "Show on Home" Products */}
                          {featuredHomeProducts.length > 0 && (
                            <section>
                              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                {featuredHomeProducts.map((product, idx) => (
                                  <div
                                    key={`home-feat-${product.id}`}
                                    className="animate-product-reveal flex"
                                    style={{ animationDelay: `${Math.min(idx, 11) * 30}ms` }}
                                  >
                                    <ProductCard
                                      product={product}
                                      lang={lang}
                                      density="grid2"
                                      isWishlisted={Boolean(customer?.wishlistProductIds?.includes(product.id))}
                                      onOpen={handleOpenProduct}
                                      onAddToCart={handleRequestAddToCart}
                                      onBuyNow={handleCardBuyNow}
                                      onShare={setShareProduct}
                                      onToggleWishlist={handleToggleWishlist}
                                    />
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}

                          {/* 2. Middle Section: Category-Wise 2×2 Horizontal Sliders with View All Card */}
                          {categoryCarouselGroups.map(({ category: cat, items: catItems }) => {
                            const slides: Product[][] = [];
                            for (let i = 0; i < catItems.length; i += 4) {
                              slides.push(catItems.slice(i, i + 4));
                            }
                            return (
                              <section key={`cat-slider-${cat}`} className="space-y-3">
                                <h2 className="text-center text-base font-black tracking-tight text-[#0B1E38] sm:text-lg">
                                  {getLocalizedCategory(cat, lang)}
                                </h2>
                                <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                  {slides.map((slideItems, slideIdx) => (
                                    <div
                                      key={`${cat}-slide-${slideIdx}`}
                                      className="grid w-[90%] shrink-0 snap-start grid-cols-2 gap-2.5 sm:w-[76%] sm:gap-3.5"
                                    >
                                      {slideItems.map((product) => (
                                        <div key={`${cat}-card-${product.id}`} className="flex">
                                          <ProductCard
                                            product={product}
                                            lang={lang}
                                            density="grid2"
                                            isWishlisted={Boolean(customer?.wishlistProductIds?.includes(product.id))}
                                            onOpen={handleOpenProduct}
                                            onAddToCart={handleRequestAddToCart}
                                            onBuyNow={handleCardBuyNow}
                                            onShare={setShareProduct}
                                            onToggleWishlist={handleToggleWishlist}
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (categoryTimerRef.current) window.clearTimeout(categoryTimerRef.current);
                                      setIsCategoryTransitioning(true);
                                      setActiveCategory(cat);
                                      setActiveSubCategory('all');
                                      setCategoryTransitionKey((k) => k + 1);
                                      categoryTimerRef.current = window.setTimeout(() => {
                                        setIsCategoryTransitioning(false);
                                      }, 140);
                                      window.setTimeout(() => {
                                        catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                      }, 40);
                                    }}
                                    className="flex w-[112px] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-2 self-stretch rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/70 px-3 text-center transition hover:border-[#F85606] hover:bg-orange-100 sm:w-[138px]"
                                  >
                                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F85606] text-white shadow-sm">
                                      <ArrowRight className="h-5 w-5" />
                                    </span>
                                    <span className="text-xs font-black text-[#0B1E38] sm:text-sm">
                                      {lang === 'bn' ? 'সব দেখুন' : 'View All'}
                                    </span>
                                  </button>
                                </div>
                              </section>
                            );
                          })}

                          {/* 3. Bottom Section: All Products Continuous Vertical 2-Column Grid */}
                          <section className="space-y-3 pt-1">
                            <h2 className="text-center text-base font-black tracking-tight text-[#0B1E38] sm:text-lg">
                              {lang === 'bn' ? 'সকল পণ্য' : 'All Products'}
                            </h2>
                            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                              {allActiveProducts.map((product, idx) => (
                                <div
                                  key={`home-all-${product.id}`}
                                  className="animate-product-reveal flex"
                                  style={{ animationDelay: `${Math.min(idx, 11) * 25}ms` }}
                                >
                                  <ProductCard
                                    product={product}
                                    lang={lang}
                                    density="grid2"
                                    isWishlisted={Boolean(customer?.wishlistProductIds?.includes(product.id))}
                                    onOpen={handleOpenProduct}
                                    onAddToCart={handleRequestAddToCart}
                                    onBuyNow={handleCardBuyNow}
                                    onShare={setShareProduct}
                                    onToggleWishlist={handleToggleWishlist}
                                  />
                                </div>
                              ))}
                            </div>
                          </section>
                        </div>
                      )
                    ) : filteredProducts.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm font-bold text-slate-400">
                        {t.noProductsFound}
                      </div>
                    ) : (
                      <section
                        key={`${activeCategory}-${activeSubCategory}-${categoryTransitionKey}`}
                        className={`grid grid-cols-2 gap-3 transition-opacity duration-200 sm:gap-4 ${
                          isCategoryTransitioning ? 'opacity-40' : 'opacity-100'
                        }`}
                      >
                        {filteredProducts.map((product, idx) => (
                          <div
                            key={product.id}
                            className="animate-product-reveal flex"
                            style={{ animationDelay: `${Math.min(idx, 11) * 35}ms` }}
                          >
                            <ProductCard
                              product={product}
                              lang={lang}
                              density="grid2"
                              isWishlisted={Boolean(customer?.wishlistProductIds?.includes(product.id))}
                              onOpen={handleOpenProduct}
                              onAddToCart={handleRequestAddToCart}
                              onBuyNow={handleCardBuyNow}
                              onShare={setShareProduct}
                              onToggleWishlist={handleToggleWishlist}
                            />
                          </div>
                        ))}
                      </section>
                    )}
                  </div>
                </div>
              </>
            ) : !isCleanAdminView ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-xs font-medium text-slate-600">
                {lang === 'bn' ? (
                  <>
                    সেটিংস পরিবর্তনের সুবিধার্থে প্রোডাক্ট তালিকা এখন হাইড করা আছে। প্রোডাক্ট দেখতে উপরের অ্যাডমিন প্যানেলের{' '}
                    <strong className="text-[#0B1E38]">&quot;All Products Preview&quot;</strong> বাটনে ক্লিক করুন।
                  </>
                ) : (
                  <>
                    Product catalog is hidden while you edit store settings. Click{' '}
                    <strong className="text-[#0B1E38]">&quot;All Products Preview&quot;</strong> in the Admin Panel above to show products.
                  </>
                )}
              </div>
            ) : null}
          </>
        )}
      </main>

      {!isCleanAdminView && (
        <Footer
          settings={settings}
          lang={lang}
          customer={customer}
          isAdminLoggedIn={isAdminLoggedIn}
          onAdminClick={handleAdminButtonClick}
          onAccountClick={() => {
            if (customer) {
              setAccountTab('dashboard');
              setIsAccountModalOpen(true);
            } else {
              setIsAuthModalOpen(true);
            }
          }}
        />
      )}

      {/* 5-Button Sticky Mobile Bottom Nav: Home | Messages | Deals (Buy+ Save+) | Cart | Account */}
      {!isCleanAdminView && (
        <nav
          aria-label="Mobile Navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-center border-t border-slate-200 bg-white/95 py-1.5 shadow-[0_-2px_14px_rgba(11,30,56,0.06)] backdrop-blur-md md:hidden"
        >
        <button
          type="button"
          onClick={() => {
            setStoreView('storefront');
            setActiveCategory('all');
            setActiveSubCategory('all');
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-extrabold text-[#0B1E38]"
        >
          <Home className={`h-4.5 w-4.5 ${storeView === 'storefront' && activeCategory === 'all' ? 'text-[#F85606]' : ''}`} />
          <span>{t.home}</span>
        </button>
        <button
          type="button"
          onClick={() => setIsMessagesOpen(true)}
          className="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-extrabold text-[#0B1E38]"
        >
          <MessageCircle className="h-4.5 w-4.5" />
          <span>{lang === 'bn' ? 'মেসেজ' : 'Messages'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setStoreView('storefront');
            setActiveCategory(FREE_DELIVERY_CATEGORY_KEY);
            setActiveSubCategory('all');
            window.setTimeout(() => {
              catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 40);
          }}
          className="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-extrabold text-[#F85606]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#F85606] to-amber-500 text-white shadow-xs">
            <Flame className="h-3.5 w-3.5" />
          </span>
          <span className="leading-none">{lang === 'bn' ? 'ডিলস' : 'Buy+ Save+'}</span>
        </button>
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="relative flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-extrabold text-[#0B1E38]"
        >
          <span className="relative">
            <ShoppingCart className="h-4.5 w-4.5" />
            {totalCartCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-black text-white tabular-nums">
                {totalCartCount}
              </span>
            )}
          </span>
          <span>{t.cart}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (customer) {
              setAccountTab('dashboard');
              setAccountSubView('main');
              setIsAccountModalOpen(true);
            } else {
              setIsAuthModalOpen(true);
            }
          }}
          className="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-extrabold text-[#0B1E38]"
        >
          <UserIcon className="h-4.5 w-4.5" />
          <span>{customer ? t.accountBtn : t.login}</span>
        </button>
      </nav>
      )}

      {/* Pickaboo-Style Left Slide-Out Drawer */}
      <CustomerDrawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        lang={lang}
        settings={settings}
        categories={categories}
        activeCategory={activeCategory}
        customer={customer}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveSubCategory('all');
          if (storeView !== 'storefront') setStoreView('storefront');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAccountTab={(nextTab) => {
          setAccountTab(nextTab);
          setIsAccountModalOpen(true);
        }}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleCustomerLogout}
      />

      {/* Slide-over Cart Drawer */}
      <CartCheckoutDrawer
        isOpen={isCartOpen}
        cart={cart}
        products={products}
        settings={settings}
        lang={lang}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onProceedToCheckout={(keys) => {
          setSelectedCartKeys(keys);
          setStoreView('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Product Detail Modal */}
      <ProductModal
        product={selectedProduct}
        allProducts={products}
        lang={lang}
        reviews={reviews}
        customerToken={customerToken}
        customerName={customer?.name || ''}
        verifiedDeliveredOrderId={selectedProductDeliveredOrderId}
        hasReviewedProduct={hasReviewedSelectedProduct}
        isWishlisted={Boolean(selectedProduct && customer?.wishlistProductIds?.includes(selectedProduct.id))}
        enableVariants={settings.enableVariants !== false}
        onClose={() => setSelectedProduct(null)}
        onShare={setShareProduct}
        onToggleWishlist={handleToggleWishlist}
        onOpenProduct={handleOpenProduct}
        onOpenVariantDrawer={(prod) => setVariantPromptProduct(prod)}
        onReviewCreated={handleReviewCreated}
        onAddToCart={handleAddToCart}
        onBuyNow={handleInstantBuyNow}
      />

      {/* Direct Product Share Modal */}
      <ShareProductModal
        product={shareProduct}
        settings={settings}
        lang={lang}
        onClose={() => setShareProduct(null)}
      />

      {/* Customer Login / Create Account Modal */}
      <CustomerAuthModal
        open={isAuthModalOpen}
        lang={lang}
        onClose={() => setIsAuthModalOpen(false)}
        onAdminTrigger={() => {
          setIsAuthModalOpen(false);
          setLoginError('');
          setIsLoginModalOpen(true);
        }}
        onAuthSuccess={(profile, token) => {
          setCustomer(profile);
          setCustomerToken(token);
          showToast(
            lang === 'bn'
              ? `স্বাগতম, ${profile.name}!`
              : `Welcome, ${profile.name}!`
          );
        }}
      />

      {/* Customer Account Dashboard, Orders, Wishlist, Settings & Address Book Modal */}
      <CustomerAccountModal
        open={isAccountModalOpen}
        initialTab={accountTab}
        initialSubView={accountSubView}
        lang={lang}
        customer={customer}
        customerToken={customerToken}
        products={products}
        reviews={reviews}
        recentlyViewedIds={recentlyViewedIds}
        onClose={() => {
          setIsAccountModalOpen(false);
          setAccountSubView(undefined);
        }}
        onTabChange={setAccountTab}
        onLanguageChange={handleLanguageChange}
        onCustomerUpdated={setCustomer}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleRequestAddToCart}
        onOpenProduct={handleOpenProduct}
        onOpenAffiliates={settings.affiliateEnabled !== false ? () => setIsAffiliateOpen(true) : undefined}
        affiliateEnabled={settings.affiliateEnabled !== false}
        onOpenMessages={() => setIsMessagesOpen(true)}
        onReviewCreated={handleReviewCreated}
        onLogout={handleCustomerLogout}
      />

      {/* Customer Messages Modal */}
      <CustomerMessagesModal
        open={isMessagesOpen}
        lang={lang}
        customer={customer}
        customerToken={customerToken}
        onClose={() => setIsMessagesOpen(false)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />

      {/* Affiliate Partner Center Modal (hidden when Admin Master Switch is OFF) */}
      {settings.affiliateEnabled !== false && (
        <AffiliateCenterModal
          open={isAffiliateOpen}
          lang={lang}
          customer={customer}
          customerToken={customerToken}
          products={products}
          settings={settings}
          onClose={() => setIsAffiliateOpen(false)}
          onOpenAuth={() => setIsAuthModalOpen(true)}
        />
      )}

      {/* Variant Bottom Sheet Drawer */}
      <VariantSelectModal
        product={variantPromptProduct}
        lang={lang}
        onClose={() => setVariantPromptProduct(null)}
        onConfirmAdd={(product, selectedVars, price, qty = 1) =>
          handleAddToCart(product, selectedVars, price, qty)
        }
        onConfirmBuyNow={(product, selectedVars, price, qty = 1) =>
          handleInstantBuyNow(product, selectedVars, price, qty)
        }
      />

      {/* Verify Yourself / Order Tracking Modal */}
      <VerifyOrderModal
        isOpen={isVerifyModalOpen}
        lang={lang}
        onClose={() => setIsVerifyModalOpen(false)}
      />

      {/* Order Confirmation Modal */}
      <OrderSuccessModal
        order={successInfo?.order || null}
        lang={lang}
        savedRemotely={successInfo?.saved ?? true}
        whatsappUrl={successInfo?.whatsappUrl || ''}
        onViewOrderDetails={(order) => {
          setSuccessInfo(null);
          setActiveOrderDetails(order);
          setStoreView('order_details');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onClose={() => {
          setSuccessInfo(null);
          setStoreView('storefront');
        }}
      />

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={isLoginModalOpen}
        lang={lang}
        errorMsg={loginError}
        onClose={() => setIsLoginModalOpen(false)}
        onSubmit={handleLoginSubmit}
      />

      {/* Floating "Back to Admin Panel" Button during live Store Preview */}
      {isAdminLoggedIn && isPreviewingStore && (
        <button
          type="button"
          onClick={() => {
            setIsPreviewingStore(false);
            setIsAdminPanelOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="fixed bottom-20 left-1/2 z-50 inline-flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full border-2 border-[#F97316] bg-[#0B1E38] px-5 py-2.5 text-xs font-black text-white shadow-2xl transition hover:bg-[#F97316] sm:bottom-6"
        >
          <span>← Back to Admin Panel</span>
        </button>
      )}

      {/* Floating WhatsApp Chat Button (Customer Storefront, session-dismissible) */}
      {!isCleanAdminView && storeView === 'storefront' && waChatHref && !waDismissed && (
        <div className="fixed right-3 bottom-20 z-40 sm:right-5 sm:bottom-5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setWaDismissed(true);
              try {
                sessionStorage.setItem('ts_wa_dismissed', '1');
              } catch {
                // ignore
              }
            }}
            aria-label="Hide WhatsApp button"
            title="Hide"
            className="absolute -right-1.5 -top-1.5 z-10 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-white bg-slate-800 text-white shadow transition hover:bg-rose-600"
          >
            <X className="h-3 w-3" />
          </button>
          <a
            href={waChatHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="Chat with us on WhatsApp"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md ring-2 ring-white transition hover:scale-105 hover:brightness-105 sm:h-12 sm:w-12"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.42 1.31-1.95 1.39-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.2-1.17-1.56-1.17-2.98 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36.19 0 .38 0 .55.01.18.01.41-.07.64.49.24.57.82 1.99.89 2.13.07.14.12.31.02.5-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.14-.3.3-.13.59.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.45.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.66.78 1.95.92.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
            </svg>
          </a>
        </div>
      )}

      {/* Floating Welcome & Free Delivery Offer Widget (logged-in customers only) */}
      {storeView === 'storefront' && !isAdminPanelOpen && !isAdminLoggedIn && Boolean(customer) && (
        <WelcomeOfferWidget freeDeliveryMinAmount={freeDeliveryThreshold} lang={lang} />
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 ? (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="rounded-xl border border-white/10 bg-[#0B1E38] px-4 py-2.5 text-xs font-extrabold text-white shadow-xl"
            >
              {toast.message}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
