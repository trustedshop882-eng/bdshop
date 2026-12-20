import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CustomerProfile,
  FraudBlacklistEntry,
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
  ADMIN_BOOTSTRAP_EMAIL,
  OperationType,
  firebaseAuth,
  firestoreDb,
  googleAuthProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from './firebase';
import { normalizeHighlightedProductIds } from '../utils/helpers';

const FBIMG_PREFIX = 'fbimg://';
const imageDataCache = new Map<string, string>();
const dataUrlToImageIdCache = new Map<string, string>();

export function isFbImgRef(value: unknown): boolean {
  return typeof value === 'string' && value.startsWith(FBIMG_PREFIX);
}

export function extractFbImgId(ref: string): string {
  return ref.slice(FBIMG_PREFIX.length);
}

export function isFirebaseAdminUser(user: User | null): boolean {
  if (!user || !user.emailVerified) return false;
  return (user.email || '').toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
}

export function getCachedImageData(refOrUrl: string): string {
  if (isFbImgRef(refOrUrl)) {
    const id = extractFbImgId(refOrUrl);
    return imageDataCache.get(id) || refOrUrl;
  }
  return refOrUrl;
}

export function resolveImageList(
  urls: unknown,
  imageMap?: Map<string, string>
): string[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .map((u) => {
      if (typeof u !== 'string' || !u) return '';
      if (isFbImgRef(u)) {
        const id = extractFbImgId(u);
        return imageMap?.get(id) || imageDataCache.get(id) || '';
      }
      return u;
    })
    .filter(Boolean);
}

export function hydrateProduct(
  product: Product,
  imageMap?: Map<string, string>
): Product {
  const hydratedVariants: ProductVariantGroup[] | undefined = Array.isArray(product.variants)
    ? product.variants.map((g) => ({
        name: g.name,
        options: (g.options || []).map((o) => {
          const resolvedImgs = resolveImageList(o.images, imageMap);
          return {
            label: o.label,
            ...(typeof o.price === 'number' && o.price > 0 ? { price: o.price } : {}),
            ...(resolvedImgs.length > 0 ? { images: resolvedImgs } : {}),
          };
        }),
      }))
    : undefined;

  return {
    ...product,
    images: resolveImageList(product.images, imageMap),
    ...(hydratedVariants && hydratedVariants.length > 0 ? { variants: hydratedVariants } : {}),
  };
}

export function hydrateSettings(
  settings: StoreSettings,
  imageMap?: Map<string, string>
): StoreSettings {
  const resolveSingle = (val: string | undefined): string => {
    if (!val) return '';
    if (isFbImgRef(val)) {
      const id = extractFbImgId(val);
      return imageMap?.get(id) || imageDataCache.get(id) || '';
    }
    return val;
  };
  return {
    ...settings,
    shopLogo: resolveSingle(settings.shopLogo),
    bannerImage: resolveSingle(settings.bannerImage),
    footerImage: resolveSingle(settings.footerImage),
    qrImage: resolveSingle(settings.qrImage),
    ...(Array.isArray(settings.promoBanners)
      ? {
          promoBanners: settings.promoBanners.map((b) => ({
            ...b,
            imageUrl: resolveSingle(b.imageUrl),
          })),
        }
      : {}),
    orderEmail: String(settings.orderEmail || 'trustedstore882@gmail.com').trim(),
    freeDeliveryMinAmount:
      typeof settings.freeDeliveryMinAmount === 'number' && Number.isFinite(settings.freeDeliveryMinAmount)
        ? Math.max(0, settings.freeDeliveryMinAmount)
        : 1000,
    highlightedProductIds: normalizeHighlightedProductIds(settings.highlightedProductIds),
  };
}

async function computeImageId(dataUrl: string): Promise<string> {
  const cached = dataUrlToImageIdCache.get(dataUrl);
  if (cached) return cached;

  try {
    const bytes = new TextEncoder().encode(dataUrl);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .slice(0, 14)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `img_${hex}`;
  } catch {
    return `img_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export async function uploadDataUrlToFirestore(dataUrl: string): Promise<string> {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (isFbImgRef(dataUrl)) return dataUrl;
  if (!dataUrl.startsWith('data:image/')) return dataUrl;

  const existingId = dataUrlToImageIdCache.get(dataUrl);
  if (existingId && imageDataCache.has(existingId)) {
    return `${FBIMG_PREFIX}${existingId}`;
  }

  const user = firebaseAuth.currentUser;
  if (!isFirebaseAdminUser(user)) {
    return dataUrl;
  }

  if (dataUrl.length > 415000) {
    throw new Error('IMAGE_DOC_TOO_LARGE');
  }

  const mimeMatch = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/i);
  const mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/jpeg';
  const sizeKB = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
  const imageId = await computeImageId(dataUrl);

  const docPath = `productImages/${imageId}`;
  const imageDocRef = doc(firestoreDb, 'productImages', imageId);
  try {
    if (!imageDataCache.has(imageId)) {
      const existingSnap = await getDoc(imageDocRef);
      if (!existingSnap.exists()) {
        await setDoc(imageDocRef, {
          imageId,
          dataUrl,
          sizeKB,
          mimeType,
          isPublic: true,
          uploadedBy: user!.uid,
          createdAt: serverTimestamp(),
        });
      }
    }
    imageDataCache.set(imageId, dataUrl);
    dataUrlToImageIdCache.set(dataUrl, imageId);
    return `${FBIMG_PREFIX}${imageId}`;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

async function dehydrateImageValue(val: string): Promise<string> {
  if (!val || typeof val !== 'string') return '';
  if (isFbImgRef(val)) return val;
  if (val.startsWith('data:image/')) {
    return uploadDataUrlToFirestore(val);
  }
  return val;
}

async function dehydrateProductForFirestore(product: Product): Promise<Record<string, unknown>> {
  const cleanImages: string[] = [];
  for (const img of product.images || []) {
    const ref = await dehydrateImageValue(img);
    if (ref) cleanImages.push(ref);
  }

  const cleanVariants: ProductVariantGroup[] = [];
  if (Array.isArray(product.variants)) {
    for (const g of product.variants) {
      const groupName = String(g?.name || '').trim();
      if (!groupName || !Array.isArray(g?.options)) continue;
      const cleanOptions = [];
      for (const opt of g.options) {
        const label = String(opt?.label || '').trim();
        if (!label) continue;
        const optImages: string[] = [];
        for (const img of opt.images || []) {
          const ref = await dehydrateImageValue(img);
          if (ref) optImages.push(ref);
        }
        cleanOptions.push({
          label,
          ...(typeof opt.price === 'number' && opt.price > 0 ? { price: Number(opt.price) } : {}),
          ...(optImages.length > 0 ? { images: optImages.slice(0, 3) } : {}),
        });
      }
      if (cleanOptions.length > 0) {
        cleanVariants.push({ name: groupName, options: cleanOptions });
      }
    }
  }

  return {
    id: Math.trunc(Number(product.id)),
    title: String(product.title || '').trim(),
    ...(typeof product.titleEn === 'string' && product.titleEn.trim()
      ? { titleEn: product.titleEn.trim().slice(0, 200) }
      : {}),
    ...(typeof product.titleBn === 'string' && product.titleBn.trim()
      ? { titleBn: product.titleBn.trim().slice(0, 200) }
      : {}),
    price: Number(product.price) || 0,
    ...(typeof product.salePrice === 'number' && product.salePrice >= 0
      ? { salePrice: Number(product.salePrice) }
      : {}),
    ...(typeof product.discountPercent === 'number' &&
    product.discountPercent > 0 &&
    product.discountPercent < 100
      ? { discountPercent: Math.round(product.discountPercent) }
      : {}),
    ...(typeof product.discountDurationDays === 'number' && product.discountDurationDays > 0
      ? { discountDurationDays: Math.round(product.discountDurationDays) }
      : {}),
    ...(typeof product.discountDurationHours === 'number' && product.discountDurationHours > 0
      ? { discountDurationHours: Math.round(product.discountDurationHours) }
      : {}),
    ...(typeof product.timedDiscountEnabled === 'boolean'
      ? { timedDiscountEnabled: product.timedDiscountEnabled }
      : {}),
    ...(typeof product.discountStartedAt === 'number' && product.discountStartedAt > 0
      ? { discountStartedAt: Math.round(product.discountStartedAt) }
      : {}),
    ...(typeof product.discountExpiresAt === 'number' && product.discountExpiresAt > 0
      ? { discountExpiresAt: Math.round(product.discountExpiresAt) }
      : {}),
    ...(typeof product.sku === 'string' && product.sku.trim()
      ? { sku: product.sku.trim().slice(0, 80) }
      : {}),
    ...(typeof product.stock === 'number' && product.stock >= 0
      ? { stock: Math.max(0, Math.round(product.stock)) }
      : {}),
    ...(typeof product.stockAlert === 'number' && product.stockAlert >= 0
      ? { stockAlert: Math.max(0, Math.round(product.stockAlert)) }
      : {}),
    ...(typeof product.weightKg === 'number' && product.weightKg >= 0
      ? { weightKg: Math.max(0, Number(product.weightKg)) }
      : {}),
    isFreeDelivery: Boolean(product.isFreeDelivery),
    officialWarranty: Boolean(product.officialWarranty),
    topReviewed: Boolean(product.topReviewed),
    ...(typeof product.ratingAvg === 'number' && Number.isFinite(product.ratingAvg)
      ? { ratingAvg: Math.max(0, Math.min(5, Math.round(product.ratingAvg * 10) / 10)) }
      : {}),
    ...(typeof product.reviewCount === 'number' && Number.isFinite(product.reviewCount)
      ? { reviewCount: Math.max(0, Math.round(product.reviewCount)) }
      : {}),
    status: product.status === 'Inactive' ? 'Inactive' : 'Active',
    category: String(product.category || '').trim(),
    ...(typeof product.categoryEn === 'string' && product.categoryEn.trim()
      ? { categoryEn: product.categoryEn.trim().slice(0, 120) }
      : {}),
    ...(typeof product.categoryBn === 'string' && product.categoryBn.trim()
      ? { categoryBn: product.categoryBn.trim().slice(0, 120) }
      : {}),
    subCategory: String(product.subCategory || '').trim(),
    emoji: String(product.emoji || '🎁').trim() || '🎁',
    description: String(product.description || '').trim(),
    ...(typeof product.descriptionEn === 'string' && product.descriptionEn.trim()
      ? { descriptionEn: product.descriptionEn.trim().slice(0, 4000) }
      : {}),
    ...(typeof product.descriptionBn === 'string' && product.descriptionBn.trim()
      ? { descriptionBn: product.descriptionBn.trim().slice(0, 4000) }
      : {}),
    images: cleanImages.slice(0, 20),
    ...(cleanVariants.length > 0 ? { variants: cleanVariants.slice(0, 20) } : {}),
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
}

async function dehydrateSettingsForFirestore(settings: StoreSettings): Promise<StoreSettings> {
  const clean: StoreSettings = {
    ...settings,
    shopLogo: await dehydrateImageValue(settings.shopLogo || ''),
    bannerImage: await dehydrateImageValue(settings.bannerImage || ''),
    footerImage: await dehydrateImageValue(settings.footerImage || ''),
    qrImage: await dehydrateImageValue(settings.qrImage || ''),
    ...(Array.isArray(settings.promoBanners)
      ? {
          promoBanners: await Promise.all(
            settings.promoBanners.slice(0, 10).map(async (b) => ({
              ...b,
              imageUrl: b.imageUrl ? await dehydrateImageValue(b.imageUrl) : '',
              enabled: b.enabled !== false,
            }))
          ),
        }
      : {}),
    orderEmail: String(settings.orderEmail || 'trustedstore882@gmail.com').trim(),
    freeDeliveryMinAmount:
      typeof settings.freeDeliveryMinAmount === 'number' && Number.isFinite(settings.freeDeliveryMinAmount)
        ? Math.max(0, settings.freeDeliveryMinAmount)
        : 1000,
    enableVariants: settings.enableVariants !== false,
    highlightedProductIds: normalizeHighlightedProductIds(settings.highlightedProductIds),
    facebookUrl: String(settings.facebookUrl || '').trim().slice(0, 300),
    youtubeUrl: String(settings.youtubeUrl || '').trim().slice(0, 300),
    socialFollowDiscountEnabled: Boolean(settings.socialFollowDiscountEnabled),
    socialFollowDiscountPercent:
      typeof settings.socialFollowDiscountPercent === 'number' &&
      Number.isFinite(settings.socialFollowDiscountPercent)
        ? Math.max(0, Math.min(50, Math.round(settings.socialFollowDiscountPercent)))
        : 5,
  };
  return clean;
}

export async function signInAdminWithGoogle(): Promise<User> {
  const current = firebaseAuth.currentUser;
  if (isFirebaseAdminUser(current)) {
    return current!;
  }
  const res = await signInWithPopup(firebaseAuth, googleAuthProvider);
  if (!isFirebaseAdminUser(res.user)) {
    const email = res.user.email || 'Unknown';
    await signOut(firebaseAuth);
    throw new Error(`UNAUTHORIZED_ADMIN_EMAIL:${email}`);
  }
  return res.user;
}

export async function signOutAdminGoogle(): Promise<void> {
  if (firebaseAuth.currentUser) {
    await signOut(firebaseAuth);
  }
}

export function subscribeAdminAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(firebaseAuth, (user) => {
    cb(isFirebaseAdminUser(user) ? user : null);
  });
}

export interface StorefrontCallbacks {
  onImagesMap?: (map: Map<string, string>) => void;
  onProducts?: (products: Product[]) => void;
  onSettings?: (settings: StoreSettings) => void;
  onCategories?: (categories: string[]) => void;
  onSubCategories?: (subCategories: SubCategoriesMap) => void;
  onVouchers?: (vouchers: Voucher[]) => void;
  onVariantPresets?: (presets: VariantPreset[]) => void;
}

export function subscribeToStorefront(callbacks: StorefrontCallbacks): () => void {
  testFirestoreConnection();

  const rawImages = new Map<string, string>();
  let rawProducts: Product[] = [];
  let hasProductsSnapshot = false;
  let rawSettings: StoreSettings | null = null;

  const emitHydratedProducts = () => {
    if (!hasProductsSnapshot) return;
    callbacks.onProducts?.(rawProducts.map((p) => hydrateProduct(p, rawImages)));
  };

  const emitHydratedSettings = () => {
    if (!rawSettings) return;
    callbacks.onSettings?.(hydrateSettings(rawSettings, rawImages));
  };

  const unsubImages = onSnapshot(
    query(collection(firestoreDb, 'productImages'), where('isPublic', '==', true)),
    (snapshot) => {
      snapshot.forEach((d) => {
        const val = d.data() as { imageId?: string; dataUrl?: string };
        const id = val.imageId || d.id;
        if (id && typeof val.dataUrl === 'string' && val.dataUrl) {
          rawImages.set(id, val.dataUrl);
          imageDataCache.set(id, val.dataUrl);
          dataUrlToImageIdCache.set(val.dataUrl, id);
        }
      });
      callbacks.onImagesMap?.(new Map(rawImages));
      emitHydratedProducts();
      emitHydratedSettings();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'productImages');
    }
  );

  const unsubProducts = onSnapshot(
    query(collection(firestoreDb, 'products'), where('isPublic', '==', true)),
    (snapshot) => {
      if (snapshot.empty) return;
      hasProductsSnapshot = true;
      rawProducts = snapshot.docs
        .map((d) => d.data() as Product)
        .sort((a, b) => (b.id || 0) - (a.id || 0));
      emitHydratedProducts();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );

  const unsubSettings = onSnapshot(
    doc(firestoreDb, 'config', 'settings'),
    (snap) => {
      if (!snap.exists()) return;
      const docData = snap.data() as { data?: StoreSettings };
      if (docData?.data) {
        rawSettings = docData.data;
        emitHydratedSettings();
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'config/settings');
    }
  );

  const unsubCategories = onSnapshot(
    doc(firestoreDb, 'config', 'categories'),
    (snap) => {
      if (!snap.exists()) return;
      const docData = snap.data() as { data?: { items?: string[] } };
      if (Array.isArray(docData?.data?.items)) {
        callbacks.onCategories?.(docData.data.items);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'config/categories');
    }
  );

  const unsubSubCategories = onSnapshot(
    doc(firestoreDb, 'config', 'subCategories'),
    (snap) => {
      if (!snap.exists()) return;
      const docData = snap.data() as { data?: { map?: SubCategoriesMap } };
      if (docData?.data?.map && typeof docData.data.map === 'object') {
        callbacks.onSubCategories?.(docData.data.map);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'config/subCategories');
    }
  );

  const unsubVouchers = onSnapshot(
    doc(firestoreDb, 'config', 'vouchers'),
    (snap) => {
      if (!snap.exists()) return;
      const docData = snap.data() as { data?: { items?: Voucher[] } };
      if (Array.isArray(docData?.data?.items)) {
        callbacks.onVouchers?.(docData.data.items);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'config/vouchers');
    }
  );

  const unsubPresets = onSnapshot(
    doc(firestoreDb, 'config', 'variantPresets'),
    (snap) => {
      if (!snap.exists()) return;
      const docData = snap.data() as { data?: { items?: VariantPreset[] } };
      if (Array.isArray(docData?.data?.items)) {
        callbacks.onVariantPresets?.(docData.data.items);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'config/variantPresets');
    }
  );

  return () => {
    unsubImages();
    unsubProducts();
    unsubSettings();
    unsubCategories();
    unsubSubCategories();
    unsubVouchers();
    unsubPresets();
  };
}

export async function fsSaveProduct(product: Product): Promise<void> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return;
  const docId = String(Math.trunc(Number(product.id)));
  const path = `products/${docId}`;
  try {
    const payload = await dehydrateProductForFirestore(product);
    await setDoc(doc(firestoreDb, 'products', docId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fsDeleteProduct(id: number): Promise<void> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return;
  const docId = String(Math.trunc(Number(id)));
  const path = `products/${docId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'products', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fsSaveConfig(
  key: 'settings' | 'categories' | 'subCategories' | 'vouchers' | 'variantPresets',
  value: StoreSettings | string[] | SubCategoriesMap | Voucher[] | VariantPreset[]
): Promise<void> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return;
  const path = `config/${key}`;
  try {
    let dataMap: Record<string, unknown>;
    if (key === 'settings') {
      dataMap = (await dehydrateSettingsForFirestore(value as StoreSettings)) as unknown as Record<
        string,
        unknown
      >;
    } else if (key === 'subCategories') {
      dataMap = { map: value };
    } else {
      dataMap = { items: value };
    }

    await setDoc(doc(firestoreDb, 'config', key), {
      configId: key,
      isPublic: true,
      data: dataMap,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fsCreateOrder(order: Order): Promise<boolean> {
  const path = `orders/${order.orderId}`;
  try {
    const cleanItems = (order.items || []).map((item) => ({
      id: Number(item.id),
      title: String(item.title || ''),
      price: Number(item.price) || 0,
      qty: Number(item.qty) || 1,
      ...(item.cartKey ? { cartKey: String(item.cartKey) } : {}),
      ...(item.variantSummary ? { variantSummary: String(item.variantSummary) } : {}),
      ...(item.selectedVariants ? { selectedVariants: item.selectedVariants } : {}),
    }));

    await setDoc(doc(firestoreDb, 'orders', order.orderId), {
      orderId: order.orderId,
      timestamp: Number(order.timestamp) || Date.now(),
      dateISO: String(order.dateISO || ''),
      date: String(order.date || ''),
      customerName: String(order.customerName || '').trim(),
      phone: String(order.phone || '').trim(),
      ...(order.email ? { email: String(order.email).trim().slice(0, 240) } : {}),
      ...(order.city ? { city: String(order.city).trim().slice(0, 80) } : {}),
      ...(order.zone ? { zone: String(order.zone).trim().slice(0, 80) } : {}),
      ...(order.area ? { area: String(order.area).trim().slice(0, 80) } : {}),
      address: String(order.address || '').trim(),
      items: cleanItems,
      paymentMethod: order.paymentMethod === 'bKash/Nagad' ? 'bKash/Nagad' : 'COD',
      senderNumber: String(order.senderNumber || '-'),
      trxId: String(order.trxId || '-'),
      deliveryMethod:
        order.deliveryMethod === 'outside' || order.deliveryMethod === 'postoffice'
          ? order.deliveryMethod
          : 'inside',
      deliveryLabel: String(order.deliveryLabel || ''),
      freeDeliveryApplied: Boolean(order.freeDeliveryApplied),
      ...(typeof order.weightKg === 'number' && order.weightKg >= 0
        ? { weightKg: Number(order.weightKg) }
        : {}),
      subtotal: Number(order.subtotal) || 0,
      discount: Number(order.discount) || 0,
      ...(typeof order.voucherDiscount === 'number' && order.voucherDiscount >= 0
        ? { voucherDiscount: Math.round(order.voucherDiscount) }
        : {}),
      ...(typeof order.socialFollowDiscount === 'number' && order.socialFollowDiscount >= 0
        ? { socialFollowDiscount: Math.round(order.socialFollowDiscount) }
        : {}),
      ...(typeof order.socialFollowDiscountPercent === 'number' &&
      order.socialFollowDiscountPercent >= 0 &&
      order.socialFollowDiscountPercent <= 50
        ? { socialFollowDiscountPercent: Math.round(order.socialFollowDiscountPercent) }
        : {}),
      deliveryCharge: Number(order.deliveryCharge) || 0,
      total: Number(order.total) || 0,
      voucherCode: String(order.voucherCode || ''),
      status: order.status === 'Placed' || order.status === 'Pending' ? order.status : 'নতুন',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.error('Firestore order create fallback error:', err);
    return false;
  }
}

export async function fsListOrders(): Promise<Order[] | null> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return null;
  try {
    const snap = await getDocs(
      query(collection(firestoreDb, 'orders'), where('orderId', '!=', ''))
    );
    return snap.docs.map((d) => d.data() as Order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function fsDeleteOrder(orderId: string): Promise<void> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return;
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'orders', orderId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fsUpdateOrderMeta(
  orderId: string,
  patch: {
    status?: string;
    cancelReason?: string;
    cancelledBy?: string;
    pathaoConsignmentId?: string;
    pathaoStatus?: string;
    pathaoSentAt?: number;
  }
): Promise<boolean> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return false;
  const path = `orders/${orderId}`;
  try {
    const cleanPatch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof patch.status === 'string' && patch.status.trim()) {
      cleanPatch.status = patch.status.trim().slice(0, 40);
    }
    if (typeof patch.cancelReason === 'string') {
      cleanPatch.cancelReason = patch.cancelReason.trim().slice(0, 300);
    }
    if (typeof patch.cancelledBy === 'string' && patch.cancelledBy.trim()) {
      cleanPatch.cancelledBy = patch.cancelledBy.trim().slice(0, 40);
    }
    if (typeof patch.pathaoConsignmentId === 'string' && patch.pathaoConsignmentId.trim()) {
      cleanPatch.pathaoConsignmentId = patch.pathaoConsignmentId.trim().slice(0, 80);
    }
    if (typeof patch.pathaoStatus === 'string' && patch.pathaoStatus.trim()) {
      cleanPatch.pathaoStatus = patch.pathaoStatus.trim().slice(0, 64);
    }
    if (typeof patch.pathaoSentAt === 'number' && Number.isFinite(patch.pathaoSentAt)) {
      cleanPatch.pathaoSentAt = patch.pathaoSentAt;
    }
    await updateDoc(doc(firestoreDb, 'orders', orderId), cleanPatch);
    return true;
  } catch (err) {
    console.error('Firestore order update error:', err);
    return false;
  }
}

export async function fsGetFraudBlacklist(): Promise<FraudBlacklistEntry[] | null> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return null;
  const path = 'adminData/fraudBlacklist';
  try {
    const snap = await getDoc(doc(firestoreDb, 'adminData', 'fraudBlacklist'));
    if (!snap.exists()) return [];
    const data = snap.data() as { entries?: FraudBlacklistEntry[] };
    return Array.isArray(data?.entries) ? data.entries : [];
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fsSaveFraudBlacklist(entries: FraudBlacklistEntry[]): Promise<void> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return;
  const path = 'adminData/fraudBlacklist';
  try {
    const cleanEntries = entries.slice(0, 500).map((e) => ({
      identifier: String(e.identifier || '').trim().slice(0, 160),
      note: String(e.note || '').trim().slice(0, 300),
      markedAt: String(e.markedAt || '').trim().slice(0, 64),
    }));
    await setDoc(doc(firestoreDb, 'adminData', 'fraudBlacklist'), {
      docId: 'fraudBlacklist',
      entries: cleanEntries,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function seedFirestoreIfEmpty(current: {
  settings: StoreSettings;
  products: Product[];
  categories: string[];
  subCategories: SubCategoriesMap;
  vouchers: Voucher[];
  variantPresets: VariantPreset[];
}): Promise<boolean> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return false;

  try {
    const existingSnap = await getDocs(
      query(collection(firestoreDb, 'products'), where('isPublic', '==', true))
    );
    if (!existingSnap.empty) {
      // Push any locally added product images/links that are still missing in Firestore
      const existingById = new Map<number, Product>();
      existingSnap.docs.forEach((d) => {
        const data = d.data() as Product;
        if (typeof data.id === 'number') existingById.set(data.id, data);
      });

      const pendingProducts = current.products.filter((localProd) => {
        const remote = existingById.get(localProd.id);
        if (!remote) return true;
        const localHasImages = Array.isArray(localProd.images) && localProd.images.length > 0;
        const remoteHasImages = Array.isArray(remote.images) && remote.images.length > 0;
        return localHasImages && !remoteHasImages;
      });

      for (const p of pendingProducts) {
        await fsSaveProduct(p);
      }
      return pendingProducts.length > 0;
    }

    await Promise.all([
      fsSaveConfig('settings', current.settings),
      fsSaveConfig('categories', current.categories),
      fsSaveConfig('subCategories', current.subCategories),
      fsSaveConfig('vouchers', current.vouchers),
      fsSaveConfig('variantPresets', current.variantPresets),
    ]);

    const chunkSize = 200;
    for (let i = 0; i < current.products.length; i += chunkSize) {
      const slice = current.products.slice(i, i + chunkSize);
      const batch = writeBatch(firestoreDb);
      for (const p of slice) {
        const docId = String(Math.trunc(Number(p.id)));
        const payload = await dehydrateProductForFirestore(p);
        batch.set(doc(firestoreDb, 'products', docId), payload);
      }
      await batch.commit();
    }
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products');
  }
}

export async function fsSaveCustomerRegistration(profile: CustomerProfile): Promise<boolean> {
  try {
    const cleanId = String(profile.customerId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) return false;
    await setDoc(doc(firestoreDb, 'customers', cleanId), {
      customerId: cleanId,
      name: String(profile.name || '').trim().slice(0, 120),
      ...(profile.phone ? { phone: String(profile.phone).trim().slice(0, 32) } : {}),
      ...(profile.email ? { email: String(profile.email).trim().toLowerCase().slice(0, 160) } : {}),
      wishlistProductIds: Array.isArray(profile.wishlistProductIds)
        ? profile.wishlistProductIds.slice(0, 200)
        : [],
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.error('Firestore customer registration sync skipped:', err);
    return false;
  }
}

export async function fsSaveReview(review: ProductReview): Promise<void> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return;
  const cleanId = String(review.reviewId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return;
  try {
    await setDoc(doc(firestoreDb, 'reviews', cleanId), {
      reviewId: cleanId,
      productId: Math.trunc(Number(review.productId)),
      productTitle: String(review.productTitle || '').trim().slice(0, 200),
      customerId: String(review.customerId || '').trim().slice(0, 128),
      customerName: String(review.customerName || '').trim().slice(0, 120),
      rating: Math.max(1, Math.min(5, Math.trunc(Number(review.rating)))),
      comment: String(review.comment || '').trim().slice(0, 800),
      photos: Array.isArray(review.photos) ? review.photos.slice(0, 3) : [],
      verifiedPurchase: Boolean(review.verifiedPurchase),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error('Firestore review sync error:', err);
  }
}

export async function fsDeleteReview(reviewId: string): Promise<void> {
  if (!isFirebaseAdminUser(firebaseAuth.currentUser)) return;
  const cleanId = String(reviewId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return;
  try {
    await deleteDoc(doc(firestoreDb, 'reviews', cleanId));
  } catch (err) {
    console.error('Firestore review delete error:', err);
  }
}

