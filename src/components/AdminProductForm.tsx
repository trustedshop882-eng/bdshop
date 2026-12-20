import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bold,
  ExternalLink,
  Flame,
  Home,
  ImagePlus,
  Italic,
  List,
  Percent,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  Truck,
  Underline,
  X,
} from 'lucide-react';
import { Product, ProductVariantGroup, SubCategoriesMap, VariantPreset } from '../types';
import { parseImageUrlsInput, uploadProductImageUnder200KB } from '../utils/helpers';
import { VariantEditor } from './VariantEditor';

interface AdminProductFormProps {
  mode: 'create' | 'edit';
  initialProduct?: Product | null;
  categories: string[];
  subCategories: SubCategoriesMap;
  variantPresets: VariantPreset[];
  enableVariants: boolean;
  adminToken: string;
  onSave: (product: Omit<Product, 'id'> & { id?: number }, isEdit: boolean) => Promise<void>;
  onSaveVariantPresets?: (next: VariantPreset[]) => Promise<void> | void;
  onCancel: () => void;
  showNotice: (msg: string, type?: 'success' | 'error') => void;
}

function toLocalDateTimeInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const DISCOUNT_DURATION_PRESETS = [
  { label: '1 Day', days: 1, hours: 0 },
  { label: '2 Days', days: 2, hours: 0 },
  { label: '3 Days', days: 3, hours: 0 },
  { label: '5 Days', days: 5, hours: 0 },
  { label: '1 Week (7d)', days: 7, hours: 0 },
  { label: '1 Month (30d)', days: 30, hours: 0 },
];

const OFFER_BADGE_PRESETS = ['Hot Deal', 'Special Offer', 'Free Delivery', 'Limited Stock', 'None'];
const WEIGHT_KG_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
const WEIGHT_GM_OPTIONS = [0, 20, 50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900];

function splitWeightToPresets(totalKg?: number): { kg: number; gm: number } {
  const safe = typeof totalKg === 'number' && Number.isFinite(totalKg) && totalKg >= 0 ? totalKg : 0;
  const wholeKg = Math.min(6, Math.floor(safe + 1e-6));
  const remGrams = Math.round((safe - wholeKg) * 1000);
  if (remGrams <= 0) return { kg: wholeKg, gm: 0 };
  let best = 0;
  let bestDiff = Infinity;
  for (const opt of WEIGHT_GM_OPTIONS) {
    const diff = Math.abs(opt - remGrams);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = opt;
    }
  }
  return { kg: wholeKg, gm: best };
}

export const AdminProductForm: React.FC<AdminProductFormProps> = ({
  mode,
  initialProduct,
  categories,
  subCategories,
  variantPresets,
  enableVariants,
  adminToken,
  onSave,
  onSaveVariantPresets,
  onCancel,
  showNotice,
}) => {
  const isEdit = mode === 'edit' && Boolean(initialProduct);

  const [title, setTitle] = useState(initialProduct?.title || '');
  const [titleEn, setTitleEn] = useState(initialProduct?.titleEn || '');
  const [titleBn, setTitleBn] = useState(initialProduct?.titleBn || '');
  const [category, setCategory] = useState(initialProduct?.category || categories[0] || '');
  const [subCategory, setSubCategory] = useState(initialProduct?.subCategory || '');
  const [sku, setSku] = useState(initialProduct?.sku || '');
  const [stock, setStock] = useState(
    typeof initialProduct?.stock === 'number' ? String(initialProduct.stock) : '20'
  );
  const [stockAlert, setStockAlert] = useState(
    typeof initialProduct?.stockAlert === 'number' ? String(initialProduct.stockAlert) : '5'
  );
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [descriptionEn, setDescriptionEn] = useState(initialProduct?.descriptionEn || '');
  const [descriptionBn, setDescriptionBn] = useState(initialProduct?.descriptionBn || '');
  const [emoji, setEmoji] = useState(initialProduct?.emoji || '🛍️');

  const [images, setImages] = useState<string[]>(
    Array.isArray(initialProduct?.images) ? [...initialProduct.images] : []
  );
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);

  const [basePrice, setBasePrice] = useState(
    typeof initialProduct?.price === 'number' ? String(initialProduct.price) : ''
  );
  const [salePrice, setSalePrice] = useState(
    typeof initialProduct?.salePrice === 'number' && initialProduct.salePrice > 0
      ? String(initialProduct.salePrice)
      : ''
  );
  const [timedDiscountEnabled, setTimedDiscountEnabled] = useState<boolean>(() => {
    if (typeof initialProduct?.timedDiscountEnabled === 'boolean') {
      return initialProduct.timedDiscountEnabled;
    }
    return Boolean(
      (initialProduct?.discountPercent && initialProduct.discountPercent > 0) ||
        (initialProduct?.discountExpiresAt && initialProduct.discountExpiresAt > Date.now())
    );
  });
  const [timedDiscountPrice, setTimedDiscountPrice] = useState<string>(() => {
    const base = Number(initialProduct?.price) || 0;
    const sale = Number(initialProduct?.salePrice) || 0;
    const pct = Number(initialProduct?.discountPercent) || 0;
    if (sale > 0 && (base === 0 || sale < base)) return String(Math.round(sale));
    if (base > 0 && pct > 0 && pct < 100) return String(Math.round(base * (1 - pct / 100)));
    return '';
  });
  const [discountPercent, setDiscountPercent] = useState(
    typeof initialProduct?.discountPercent === 'number' && initialProduct.discountPercent > 0
      ? String(initialProduct.discountPercent)
      : ''
  );
  const [discountDurationDays, setDiscountDurationDays] = useState(
    typeof initialProduct?.discountDurationDays === 'number' &&
      initialProduct.discountDurationDays >= 0
      ? String(initialProduct.discountDurationDays)
      : '2'
  );
  const [discountDurationHours, setDiscountDurationHours] = useState(
    typeof initialProduct?.discountDurationHours === 'number' &&
      initialProduct.discountDurationHours >= 0
      ? String(initialProduct.discountDurationHours)
      : '0'
  );
  const [discountEndDateTime, setDiscountEndDateTime] = useState<string>(() => {
    if (
      typeof initialProduct?.discountExpiresAt === 'number' &&
      initialProduct.discountExpiresAt > Date.now()
    ) {
      return toLocalDateTimeInputValue(initialProduct.discountExpiresAt);
    }
    const d =
      typeof initialProduct?.discountDurationDays === 'number' &&
      initialProduct.discountDurationDays >= 0
        ? initialProduct.discountDurationDays
        : 2;
    const h =
      typeof initialProduct?.discountDurationHours === 'number' &&
      initialProduct.discountDurationHours >= 0
        ? initialProduct.discountDurationHours
        : 0;
    const totalMs = (d * 24 + h) * 3600000;
    return totalMs > 0 ? toLocalDateTimeInputValue(Date.now() + totalMs) : '';
  });
  const initialWeightParts = splitWeightToPresets(initialProduct?.weightKg);
  const [weightKgPart, setWeightKgPart] = useState<string>(String(initialWeightParts.kg));
  const [weightGmPart, setWeightGmPart] = useState<string>(String(initialWeightParts.gm));
  const [isFreeDelivery, setIsFreeDelivery] = useState(Boolean(initialProduct?.isFreeDelivery));
  const [officialWarranty, setOfficialWarranty] = useState(Boolean(initialProduct?.officialWarranty));
  const [hasReturnWarranty, setHasReturnWarranty] = useState(Boolean(initialProduct?.hasReturnWarranty));
  const [offerBadge, setOfferBadge] = useState(initialProduct?.offerBadge || '');
  const [topReviewed, setTopReviewed] = useState(Boolean(initialProduct?.topReviewed));
  const [showOnHome, setShowOnHome] = useState<boolean>(initialProduct?.showOnHome !== false);
  const [homeOrder, setHomeOrder] = useState<string>(
    typeof initialProduct?.homeOrder === 'number' && initialProduct.homeOrder > 0
      ? String(initialProduct.homeOrder)
      : ''
  );
  const [status, setStatus] = useState<'Active' | 'Inactive'>(
    initialProduct?.status === 'Inactive' ? 'Inactive' : 'Active'
  );
  const [variants, setVariants] = useState<ProductVariantGroup[]>(
    Array.isArray(initialProduct?.variants) ? initialProduct.variants : []
  );
  const [saving, setSaving] = useState(false);

  const parsedBasePreview = Math.max(0, Number(basePrice) || 0);
  const parsedPctPreview = Math.min(99, Math.max(0, Number(discountPercent) || 0));
  const parsedTimedSalePreview = Math.max(0, Number(timedDiscountPrice) || 0);
  const parsedDaysPreview = Math.max(0, Math.floor(Number(discountDurationDays) || 0));
  const parsedHoursPreview = Math.max(0, Math.floor(Number(discountDurationHours) || 0));
  const totalDurationHours = parsedDaysPreview * 24 + parsedHoursPreview;
  const previewDiscountedPrice =
    parsedTimedSalePreview > 0 && parsedTimedSalePreview < parsedBasePreview
      ? Math.round(parsedTimedSalePreview)
      : parsedBasePreview > 0 && parsedPctPreview > 0
        ? Math.max(0, Math.round(parsedBasePreview * (1 - parsedPctPreview / 100)))
        : parsedBasePreview;
  const previewDerivedPct =
    parsedBasePreview > 0 && previewDiscountedPrice < parsedBasePreview
      ? Math.max(1, Math.round(((parsedBasePreview - previewDiscountedPrice) / parsedBasePreview) * 100))
      : parsedPctPreview;
  const parsedEndMs = discountEndDateTime ? new Date(discountEndDateTime).getTime() : NaN;
  const previewExpiryDate =
    timedDiscountEnabled && previewDiscountedPrice < parsedBasePreview
      ? Number.isFinite(parsedEndMs) && parsedEndMs > Date.now()
        ? new Date(parsedEndMs)
        : totalDurationHours > 0
          ? new Date(Date.now() + totalDurationHours * 3600000)
          : null
      : null;

  const syncDurationFromDaysHours = (daysVal: string, hoursVal: string) => {
    setDiscountDurationDays(daysVal);
    setDiscountDurationHours(hoursVal);
    const d = Math.max(0, Math.floor(Number(daysVal) || 0));
    const h = Math.max(0, Math.floor(Number(hoursVal) || 0));
    const totalMs = (d * 24 + h) * 3600000;
    if (totalMs > 0) {
      setDiscountEndDateTime(toLocalDateTimeInputValue(Date.now() + totalMs));
    } else {
      setDiscountEndDateTime('');
    }
  };

  const syncDurationFromDateTime = (nextValue: string) => {
    setDiscountEndDateTime(nextValue);
    if (!nextValue) return;
    const targetMs = new Date(nextValue).getTime();
    if (!Number.isFinite(targetMs)) return;
    const diffHours = Math.max(0, Math.ceil((targetMs - Date.now()) / 3600000));
    setDiscountDurationDays(String(Math.floor(diffHours / 24)));
    setDiscountDurationHours(String(diffHours % 24));
  };

  const descRef = useRef<HTMLTextAreaElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const subList = subCategories[category] || [];

  const insertFormat = (prefix: string, suffix = '') => {
    const el = descRef.current;
    if (!el) return;
    const start = el.selectionStart ?? description.length;
    const end = el.selectionEnd ?? description.length;
    const selected = description.slice(start, end);
    const next =
      description.slice(0, start) + prefix + (selected || 'text') + suffix + description.slice(end);
    setDescription(next);
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files)) {
        try {
          const { url } = await uploadProductImageUnder200KB(file, adminToken);
          added.push(url);
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.startsWith('ORIGINAL_TOO_LARGE:')) {
            showNotice(
              `Image size exceeds 200 KB (${msg.split(':')[1]} KB). Please upload an image under 200 KB.`,
              'error'
            );
          } else {
            showNotice('Failed to upload image.', 'error');
          }
        }
      }
      if (added.length > 0) {
        setImages((prev) => [...prev, ...added].slice(0, 20));
        showNotice(`${added.length} image(s) added.`, 'success');
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddImageUrls = () => {
    const { valid, invalid } = parseImageUrlsInput(urlInput);
    if (valid.length > 0) {
      setImages((prev) => Array.from(new Set([...prev, ...valid])).slice(0, 20));
      setUrlInput('');
      showNotice(`${valid.length} image URL(s) added.`, 'success');
    }
    if (invalid.length > 0) {
      showNotice('Please enter a valid http/https image URL.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanCategory = category.trim();
    const parsedPrice = Number(basePrice);
    const parsedSale = salePrice.trim() ? Number(salePrice) : undefined;

    if (!cleanTitle || !cleanCategory) {
      showNotice('Product Name and Category are required.', 'error');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      showNotice('Please enter a valid Base Price.', 'error');
      return;
    }
    if (parsedSale !== undefined && (!Number.isFinite(parsedSale) || parsedSale < 0)) {
      showNotice('Please enter a valid Sale Price.', 'error');
      return;
    }

    const cleanDays = Math.max(0, Math.floor(Number(discountDurationDays) || 0));
    const cleanHours = Math.max(0, Math.floor(Number(discountDurationHours) || 0));
    const totalHours = cleanDays * 24 + cleanHours;
    const rawTimedSale = timedDiscountPrice.trim() ? Math.round(Number(timedDiscountPrice)) : 0;
    const rawPct = Math.min(99, Math.max(0, Math.round(Number(discountPercent) || 0)));

    let effectiveTimedSale = 0;
    let effectiveTimedPct = 0;
    if (timedDiscountEnabled && parsedPrice > 0) {
      if (rawTimedSale > 0 && rawTimedSale < parsedPrice) {
        effectiveTimedSale = rawTimedSale;
        effectiveTimedPct = Math.max(1, Math.min(99, Math.round(((parsedPrice - rawTimedSale) / parsedPrice) * 100)));
      } else if (rawPct > 0 && rawPct < 100) {
        effectiveTimedPct = rawPct;
        effectiveTimedSale = Math.max(1, Math.round(parsedPrice * (1 - rawPct / 100)));
      }
    }

    if (timedDiscountEnabled) {
      if (effectiveTimedSale <= 0 || effectiveTimedSale >= parsedPrice) {
        showNotice('Please enter a valid Discounted Price (lower than Base Price) or Discount %.', 'error');
        return;
      }
      if (totalHours <= 0) {
        showNotice('Please set an offer duration (at least 1 hour or 1 day).', 'error');
        return;
      }
    }

    const nowMs = Date.now();
    const pickedEndMs = discountEndDateTime ? new Date(discountEndDateTime).getTime() : NaN;
    const effectiveExpiresAt =
      Number.isFinite(pickedEndMs) && pickedEndMs > nowMs
        ? pickedEndMs
        : totalHours > 0
          ? nowMs + totalHours * 3600000
          : 0;
    const derivedHoursRemaining = effectiveExpiresAt > nowMs
      ? Math.max(1, Math.ceil((effectiveExpiresAt - nowMs) / 3600000))
      : totalHours;
    const timedDiscountFields =
      timedDiscountEnabled && effectiveTimedSale > 0 && effectiveExpiresAt > nowMs
        ? {
            timedDiscountEnabled: true,
            salePrice: effectiveTimedSale,
            discountPercent: effectiveTimedPct,
            discountDurationDays: Math.floor(derivedHoursRemaining / 24),
            discountDurationHours: derivedHoursRemaining % 24,
            discountStartedAt: nowMs,
            discountExpiresAt: effectiveExpiresAt,
          }
        : {
            timedDiscountEnabled: false,
            salePrice: parsedSale !== undefined && parsedSale > 0 ? parsedSale : undefined,
            discountPercent: undefined,
            discountDurationDays: undefined,
            discountDurationHours: undefined,
            discountStartedAt: undefined,
            discountExpiresAt: undefined,
          };

    setSaving(true);
    try {
      await onSave(
        {
          ...(isEdit && initialProduct ? { id: initialProduct.id } : {}),
          title: cleanTitle,
          titleEn: titleEn.trim() || undefined,
          titleBn: titleBn.trim() || undefined,
          category: cleanCategory,
          subCategory: subCategory.trim(),
          sku: sku.trim() || undefined,
          stock: Math.max(0, Math.round(Number(stock) || 0)),
          stockAlert: Math.max(0, Math.round(Number(stockAlert) || 0)),
          description: description.trim(),
          descriptionEn: descriptionEn.trim() || undefined,
          descriptionBn: descriptionBn.trim() || undefined,
          emoji: emoji.trim() || '🛍️',
          images,
          price: parsedPrice,
          ...timedDiscountFields,
          weightKg: Math.max(
            0,
            Number(((Number(weightKgPart) || 0) + (Number(weightGmPart) || 0) / 1000).toFixed(3))
          ),
          isFreeDelivery,
          officialWarranty,
          hasReturnWarranty,
          offerBadge: offerBadge.trim() ? offerBadge.trim().slice(0, 40) : undefined,
          topReviewed,
          showOnHome,
          homeOrder:
            homeOrder.trim() && Number.isFinite(Number(homeOrder)) && Number(homeOrder) > 0
              ? Math.round(Number(homeOrder))
              : undefined,
          status,
          variants,
        },
        isEdit
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-[#F8FAFC]"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? `Edit Product: ${title || initialProduct?.title || ''}` : 'Add New Product'}
    >
      <form onSubmit={handleSubmit} className="flex h-full min-h-0 flex-col">
        {/* Sticky Top Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-[#0B1E38] px-4 py-3 text-white shadow-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              aria-label="Back"
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-extrabold text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back</span>
            </button>
            <h2 className="truncate text-sm font-black tracking-tight sm:text-base">
              {isEdit
                ? `Edit Product: ${title.trim() || initialProduct?.title || ''}`
                : 'Add New Product'}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href="https://trends.google.com/trends/explore?geo=BD&gprop=froogle"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-extrabold text-amber-200 ring-1 ring-amber-300/40 transition hover:bg-amber-400 hover:text-[#0B1E38] sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Check Google Trends BD</span>
            </a>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close product editor"
              title="Close"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-rose-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Middle Body */}
        <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
          <div className="mx-auto max-w-4xl space-y-4 pb-6">

      {/* Card 1: Product Information */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-sm font-black text-[#0B1E38]">Product Information</h3>
        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Product Name *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Premium Cotton T-Shirt"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                Product Name (English — Optional)
              </label>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g. Premium Cotton T-Shirt"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                Product Name (Bangla — Optional)
              </label>
              <input
                type="text"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder="Optional Bangla title..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Category *</label>
              <select
                required
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSubCategory('');
                }}
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Sub-Category</label>
              <select
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              >
                <option value="">None</option>
                {subList.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Base SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="TS-001"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Initial Stock</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Icon Emoji</label>
              <input
                type="text"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                placeholder="🛍️"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-bold text-[#0B1E38]">Description</label>
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5">
                <button
                  type="button"
                  onClick={() => insertFormat('**', '**')}
                  title="Bold"
                  className="cursor-pointer rounded p-1 text-slate-600 hover:bg-white hover:text-[#0B1E38]"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('_', '_')}
                  title="Italic"
                  className="cursor-pointer rounded p-1 text-slate-600 hover:bg-white hover:text-[#0B1E38]"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('__', '__')}
                  title="Underline"
                  className="cursor-pointer rounded p-1 text-slate-600 hover:bg-white hover:text-[#0B1E38]"
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('\n• ')}
                  title="Bullet list"
                  className="cursor-pointer rounded p-1 text-slate-600 hover:bg-white hover:text-[#0B1E38]"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <textarea
              ref={descRef}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write detailed product description, size, material, and features..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                Description (English — Optional)
              </label>
              <textarea
                rows={2}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                placeholder="Short product description in English..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                Description (Bangla — Optional)
              </label>
              <textarea
                rows={2}
                value={descriptionBn}
                onChange={(e) => setDescriptionBn(e.target.value)}
                placeholder="Short product description in Bangla (optional)..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Card 2: Product Gallery */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-black text-[#0B1E38]">Product Gallery</h3>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[#0B1E38]/25 bg-[#F8FAFC] p-2 text-center text-[#0B1E38] transition hover:border-[#F97316] hover:bg-orange-50/40"
          >
            <ImagePlus className="h-6 w-6 text-[#F97316]" />
            <span className="text-[10px] font-extrabold leading-tight">
              {uploading ? 'Uploading...' : 'Pick from Gallery'}
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleGalleryUpload(e.target.files)}
          />

          {images.map((img, idx) => (
            <div
              key={`${img.slice(0, 24)}-${idx}`}
              className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC]"
            >
              <img src={img} alt={`Product ${idx + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Remove image"
                className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow transition hover:bg-rose-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Keep Image URL paste input below */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste Cloudinary / direct image URL (https://...)"
            className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
          />
          <button
            type="button"
            onClick={handleAddImageUrls}
            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#ea580c]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add URL
          </button>
        </div>
        {images.length > 0 && (
          <button
            type="button"
            onClick={() => setImages([])}
            className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
          >
            <Trash2 className="h-3 w-3" />
            Remove All Photos
          </button>
        )}
      </div>

      {/* Card 3: Pricing, Shipping & Settings */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-sm font-black text-[#0B1E38]">Pricing, Shipping & Settings</h3>
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Base Price (৳) *</label>
            <input
              type="number"
              required
              min={0}
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="250"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Sale Price (৳)</label>
            <input
              type="number"
              min={0}
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="150 (Optional)"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#F97316] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>

          <div className="col-span-2 grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Weight (kg)</label>
              <select
                value={weightKgPart}
                onChange={(e) => setWeightKgPart(e.target.value)}
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              >
                {WEIGHT_KG_OPTIONS.map((kg) => (
                  <option key={kg} value={String(kg)}>
                    {kg === 0 ? 'None (0)' : `${kg} kg`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Weight (gm)</label>
              <select
                value={weightGmPart}
                onChange={(e) => setWeightGmPart(e.target.value)}
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
              >
                {WEIGHT_GM_OPTIONS.map((gm) => (
                  <option key={gm} value={String(gm)}>
                    {gm === 0 ? 'None (0)' : `${gm} g`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-slate-200 bg-[#F8FAFC] px-3 py-2.5 transition has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
              <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#0B1E38]">
                <Truck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Free Delivery</span>
              </span>
              <input
                type="checkbox"
                checked={isFreeDelivery}
                onChange={(e) => setIsFreeDelivery(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
            </label>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-slate-200 bg-[#F8FAFC] px-3 py-2.5 transition has-[:checked]:border-[#0B1E38] has-[:checked]:bg-[#0B1E38]/5">
              <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#0B1E38]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#F97316]" />
                <span>Official Warranty</span>
              </span>
              <input
                type="checkbox"
                checked={officialWarranty}
                onChange={(e) => setOfficialWarranty(e.target.checked)}
                className="h-4 w-4 accent-[#0B1E38]"
              />
            </label>
          </div>

          <div className="flex items-end sm:col-span-2 lg:col-span-1">
            <label className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-slate-200 bg-[#F8FAFC] px-3 py-2.5 transition has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
              <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#0B1E38]">
                <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
                <span>14 Days Easy Return Warranty</span>
              </span>
              <input
                type="checkbox"
                checked={hasReturnWarranty}
                onChange={(e) => setHasReturnWarranty(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
            </label>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-slate-200 bg-[#F8FAFC] px-3 py-2.5 transition has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50">
              <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#0B1E38]">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>Top Reviewed</span>
              </span>
              <input
                type="checkbox"
                checked={topReviewed}
                onChange={(e) => setTopReviewed(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
            <label className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-slate-200 bg-[#F8FAFC] px-3 py-2.5 transition has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
              <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#0B1E38]">
                <Home className="h-3.5 w-3.5 text-emerald-600" />
                <span>Show on Home Page</span>
              </span>
              <input
                type="checkbox"
                checked={showOnHome}
                onChange={(e) => setShowOnHome(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
            </label>
            {showOnHome && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2">
                <label className="text-[11px] font-extrabold text-emerald-900">
                  Home Display Order (Priority)
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={homeOrder}
                  onChange={(e) => setHomeOrder(e.target.value)}
                  placeholder="1, 2, 3..."
                  className="w-24 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-center text-xs font-black text-[#0B1E38] outline-none focus:border-[#F85606]"
                />
              </div>
            )}
          </div>

          {/* Special Offer Badge Input + Preset Chips */}
          <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-orange-200 bg-orange-50/50 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0B1E38]">
                <Flame className="h-3.5 w-3.5 fill-[#F85606] text-[#F85606]" />
                <span>Special Offer Badge (Top-Left Label on Product Card)</span>
              </label>
              {offerBadge.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-rose-600 to-[#F85606] px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                  <Flame className="h-2.5 w-2.5 fill-amber-200 text-amber-200" />
                  {offerBadge.trim()}
                </span>
              )}
            </div>
            <input
              type="text"
              maxLength={40}
              value={offerBadge}
              onChange={(e) => setOfferBadge(e.target.value)}
              placeholder='e.g. "Hot Deal", "Special Offer", "Free Delivery" (leave empty for none)'
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#F85606]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {OFFER_BADGE_PRESETS.map((preset) => {
                const isNone = preset === 'None';
                const active = isNone ? !offerBadge.trim() : offerBadge.trim() === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setOfferBadge(isNone ? '' : preset)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                      active
                        ? 'bg-[#0B1E38] text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-[#F85606] hover:text-[#F85606]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10px] font-medium text-slate-500">
              Enable 14 Days Easy Return / Replacement Policy above only for products covered by return warranty.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Status</label>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setStatus('Active')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-extrabold transition ${
                  status === 'Active'
                    ? 'bg-[#0B1E38] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1E38]'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setStatus('Inactive')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-extrabold transition ${
                  status === 'Inactive'
                    ? 'bg-slate-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1E38]'
                }`}
              >
                Inactive
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Stock Alert</label>
            <input
              type="number"
              min={0}
              value={stockAlert}
              onChange={(e) => setStockAlert(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Card 3b: Timed Discount / Flash Sale */}
      <div className="rounded-2xl border border-orange-200 bg-orange-50/40 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <Percent className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-sm font-black text-[#0B1E38]">Timed Discount / Flash Sale</h3>
              <p className="text-[11px] text-slate-600">
                Show crossed-out regular price with a live DD:HH:MM:SS countdown timer. Auto-reverts on expiry.
              </p>
            </div>
          </div>

          {/* Master On/Off Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={timedDiscountEnabled}
            onClick={() => setTimedDiscountEnabled((v) => !v)}
            className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition ${
              timedDiscountEnabled ? 'bg-[#F97316]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                timedDiscountEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {timedDiscountEnabled && (
          <div className="mt-4 space-y-3.5 border-t border-orange-200/70 pt-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                  Discounted Price (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={timedDiscountPrice}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setTimedDiscountPrice(nextVal);
                    const num = Number(nextVal);
                    if (parsedBasePreview > 0 && Number.isFinite(num) && num > 0 && num < parsedBasePreview) {
                      setDiscountPercent(String(Math.max(1, Math.round(((parsedBasePreview - num) / parsedBasePreview) * 100))));
                    } else if (!nextVal) {
                      setDiscountPercent('');
                    }
                  }}
                  placeholder={parsedBasePreview > 0 ? `e.g. ${Math.round(parsedBasePreview * 0.8)}` : 'e.g. 200'}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
                  Discount Percentage (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={99}
                  step="1"
                  value={discountPercent}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDiscountPercent(nextVal);
                    const pct = Number(nextVal);
                    if (parsedBasePreview > 0 && Number.isFinite(pct) && pct > 0 && pct < 100) {
                      setTimedDiscountPrice(String(Math.max(1, Math.round(parsedBasePreview * (1 - pct / 100)))));
                    } else if (!nextVal) {
                      setTimedDiscountPrice('');
                    }
                  }}
                  placeholder="e.g. 20"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-[#F97316] outline-none focus:border-[#0B1E38]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0B1E38]">
                Offer Duration (Presets, Days/Hours, or End Date &amp; Time)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {DISCOUNT_DURATION_PRESETS.map((preset) => {
                  const isActive =
                    String(preset.days) === String(parsedDaysPreview) &&
                    String(preset.hours) === String(parsedHoursPreview);
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        syncDurationFromDaysHours(String(preset.days), String(preset.hours))
                      }
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                        isActive
                          ? 'bg-[#0B1E38] text-white'
                          : 'border border-slate-200 bg-white text-[#0B1E38] hover:border-[#F97316]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <span className="text-[11px] font-bold text-slate-600">Manual:</span>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={discountDurationDays}
                    onChange={(e) => syncDurationFromDaysHours(e.target.value, discountDurationHours)}
                    className="w-16 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
                  />
                  <span className="text-[11px] font-bold text-slate-600">Days</span>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={discountDurationHours}
                    onChange={(e) => syncDurationFromDaysHours(discountDurationDays, e.target.value)}
                    className="w-16 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
                  />
                  <span className="text-[11px] font-bold text-slate-600">Hours</span>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-[#0B1E38]">
                    Offer End Date &amp; Time (Calendar Picker)
                  </label>
                  <input
                    type="datetime-local"
                    value={discountEndDateTime}
                    min={toLocalDateTimeInputValue(Date.now())}
                    onChange={(e) => syncDurationFromDateTime(e.target.value)}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
            </div>

            {parsedBasePreview > 0 && previewDiscountedPrice < parsedBasePreview && totalDurationHours > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-white px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#0B1E38] px-2 py-0.5 text-[11px] font-black text-white">
                    -{previewDerivedPct}% OFF
                  </span>
                  <span className="text-slate-400 line-through tabular-nums">
                    ৳ {parsedBasePreview}
                  </span>
                  <strong className="text-sm font-black text-[#F97316] tabular-nums">
                    ৳ {previewDiscountedPrice}
                  </strong>
                </div>
                {previewExpiryDate && (
                  <span className="text-[11px] font-semibold text-slate-600">
                    Ends: {previewExpiryDate.toLocaleString()}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Card 4: Variants (Optional) */}
      {enableVariants && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-black text-[#0B1E38]">Variants (Optional)</h3>
            <span className="text-[11px] font-bold text-[#F97316]">Color / Size / Model</span>
          </div>
          <VariantEditor
            variants={variants}
            presets={variantPresets}
            adminToken={adminToken}
            onChange={setVariants}
            onSavePresets={onSaveVariantPresets}
            onToast={(text) => showNotice(text, 'success')}
          />
        </div>
      )}

          </div>
        </div>

        {/* Sticky Bottom Footer */}
        <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-4px_16px_rgba(11,30,56,0.08)] sm:px-6">
          <div className="mx-auto flex max-w-4xl items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-50 sm:text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B1E38] px-6 py-3 text-xs font-black text-white shadow-md transition hover:bg-[#10294b] disabled:opacity-60 sm:text-sm"
            >
              <Save className="h-4 w-4 text-[#F97316]" />
              {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Save Product'}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
};
