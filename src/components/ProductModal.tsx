import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Ticket,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { AppLanguage, Product, ProductReview } from '../types';
import { fsSaveProduct, fsSaveReview } from '../lib/firestoreStore';
import {
  buildProductShareUrl,
  compressImageClient,
  formatVariantSummary,
  getProductPricing,
  resolveProductVariantPrice,
} from '../utils/helpers';
import { getTranslations } from '../utils/i18n';
import {
  formatLocalizedNumber,
  getLocalizedProductDescription,
  getLocalizedProductTitle,
  getLocalizedVariantText,
} from '../utils/localize';
import { CountdownTimer } from './CountdownTimer';

interface ProductModalProps {
  product: Product | null;
  allProducts?: Product[];
  lang: AppLanguage;
  reviews?: ProductReview[];
  customerToken?: string;
  customerName?: string;
  verifiedDeliveredOrderId?: string;
  hasReviewedProduct?: boolean;
  isWishlisted?: boolean;
  enableVariants?: boolean;
  onClose: () => void;
  onShare: (product: Product) => void;
  onToggleWishlist?: (product: Product) => void;
  onOpenProduct?: (product: Product) => void;
  onOpenVariantDrawer?: (product: Product) => void;
  onReviewCreated?: (review: ProductReview, updatedProduct?: Product, reviews?: ProductReview[]) => void;
  onAddToCart: (
    product: Product,
    selectedVariants: Record<string, string>,
    unitPrice: number,
    qty: number
  ) => void;
  onBuyNow: (
    product: Product,
    selectedVariants: Record<string, string>,
    unitPrice: number,
    qty: number
  ) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  allProducts = [],
  lang,
  reviews = [],
  customerToken = '',
  customerName = '',
  verifiedDeliveredOrderId = '',
  hasReviewedProduct = false,
  isWishlisted = false,
  enableVariants = true,
  onClose,
  onShare,
  onToggleWishlist,
  onOpenProduct,
  onOpenVariantDrawer,
  onReviewCreated,
  onAddToCart,
  onBuyNow,
}) => {
  const t = getTranslations(lang);
  const isBn = lang === 'bn';
  const [activeIdx, setActiveIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [expireTick, setExpireTick] = useState(0);
  const [activeAnchor, setActiveAnchor] = useState<'overview' | 'ratings' | 'details' | 'recs'>('overview');

  // Direct customer photo review form
  const [revRating, setRevRating] = useState(5);
  const [revName, setRevName] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revPhotos, setRevPhotos] = useState<string[]>([]);
  const [revPhotoMsg, setRevPhotoMsg] = useState('');
  const [revCompressing, setRevCompressing] = useState(false);
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revStatusMsg, setRevStatusMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const overviewRef = useRef<HTMLDivElement | null>(null);
  const ratingsRef = useRef<HTMLDivElement | null>(null);
  const detailsRef = useRef<HTMLDivElement | null>(null);
  const recsRef = useRef<HTMLDivElement | null>(null);
  const revFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveIdx(0);
    setQty(1);
    setExpireTick(0);
    setActiveAnchor('overview');
    setRevRating(5);
    setRevComment('');
    setRevPhotos([]);
    setRevPhotoMsg('');
    setRevStatusMsg(null);
    setRevName(customerName || '');
    if (product?.variants && enableVariants) {
      const defaults: Record<string, string> = {};
      product.variants.forEach((g) => {
        if (g.options?.[0]?.label) defaults[g.name] = g.options[0].label;
      });
      setSelected(defaults);
    } else {
      setSelected({});
    }
    scrollRef.current?.scrollTo({ top: 0 });
  }, [product, enableVariants, customerName]);

  const activeGroups = useMemo(
    () => (enableVariants && product?.variants ? product.variants : []),
    [enableVariants, product]
  );

  const imgs = useMemo(() => {
    if (!product) return [];
    const base = Array.isArray(product.images) ? [...product.images] : [];
    for (const g of activeGroups) {
      for (const opt of g.options || []) {
        if (opt.images?.length) {
          for (const vImg of opt.images) {
            if (vImg && !base.includes(vImg)) base.push(vImg);
          }
        }
      }
    }
    return base;
  }, [product, activeGroups]);

  const colorGroup = useMemo(
    () =>
      activeGroups.find((g) => {
        const n = g.name.toLowerCase();
        return n.includes('color') || n.includes('কালার') || n.includes('রং') || g.options.some((o) => o.images?.length);
      }),
    [activeGroups]
  );

  const productReviews = useMemo(
    () => (product ? reviews.filter((r) => r.productId === product.id) : []),
    [product, reviews]
  );

  const recommendations = useMemo(() => {
    if (!product || !allProducts.length) return [];
    return allProducts
      .filter((p) => p.id !== product.id && p.status !== 'Inactive' && !p.deletedAt)
      .sort((a, b) => (a.category === product.category ? -1 : b.category === product.category ? 1 : 0))
      .slice(0, 6);
  }, [allProducts, product]);

  if (!product) return null;

  const nowMs = expireTick >= 0 ? Date.now() : Date.now();
  const { basePrice, hasDiscount, discountPercent, isTimedActive, expiresAt } = getProductPricing(
    product,
    nowMs
  );
  const unitPrice = resolveProductVariantPrice(product, selected);
  const savings = Math.max(0, basePrice - unitPrice);
  const shareUrl = buildProductShareUrl(product.id);
  const encodedShareUrl = encodeURIComponent(shareUrl);
  const activeImg = imgs[activeIdx] || imgs[0];
  const localizedTitle = getLocalizedProductTitle(product, lang);
  const encodedShareText = encodeURIComponent(`${localizedTitle} — ${shareUrl}`);
  const localizedDesc = getLocalizedProductDescription(product, lang);
  const ratingCount = productReviews.length || Number(product.reviewCount) || 0;
  const ratingAvg =
    productReviews.length > 0
      ? Math.round((productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length) * 10) / 10
      : Number(product.ratingAvg) || 0;
  const variantSummaryText = formatVariantSummary(activeGroups, selected);

  const estMinDate = new Date(Date.now() + 2 * 86400000).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  });
  const estMaxDate = new Date(Date.now() + 4 * 86400000).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  });

  const scrollToSection = (id: 'overview' | 'ratings' | 'details' | 'recs') => {
    setActiveAnchor(id);
    const map = { overview: overviewRef, ratings: ratingsRef, details: detailsRef, recs: recsRef };
    map[id].current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectReviewPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setRevPhotoMsg('');
    const remainingSlots = 3 - revPhotos.length;
    if (remainingSlots <= 0 || files.length > remainingSlots) {
      setRevPhotoMsg(isBn ? 'সর্বোচ্চ ৩টি ছবি যোগ করা যাবে' : 'Maximum 3 photos allowed');
    }
    if (remainingSlots <= 0) {
      if (revFileRef.current) revFileRef.current.value = '';
      return;
    }
    const picked = Array.from(files).slice(0, remainingSlots);
    setRevCompressing(true);
    try {
      const nextUrls: string[] = [];
      for (const file of picked) {
        try {
          const { dataUrl } = await compressImageClient(file, {
            maxDimension: 800,
            maxBytes: 120 * 1024,
            initialQuality: 0.82,
          });
          nextUrls.push(dataUrl);
        } catch {
          setRevPhotoMsg(isBn ? 'ছবিটি প্রসেস করা যায়নি।' : 'Could not process one of the selected images.');
        }
      }
      if (nextUrls.length > 0) {
        setRevPhotos((prev) => [...prev, ...nextUrls].slice(0, 3));
      }
    } finally {
      setRevCompressing(false);
      if (revFileRef.current) revFileRef.current.value = '';
    }
  };

  const handleSubmitDirectReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevStatusMsg(null);
    if (!customerToken || !verifiedDeliveredOrderId) {
      setRevStatusMsg({
        text: isBn
          ? 'শুধুমাত্র ডেলিভারড অর্ডারের লগইন করা ক্রেতারা রিভিউ দিতে পারবেন।'
          : 'Only logged-in buyers with a delivered order can submit a review.',
        ok: false,
      });
      return;
    }
    const cleanComment = revComment.trim();
    if (!cleanComment) {
      setRevStatusMsg({
        text: isBn ? 'অনুগ্রহ করে আপনার মতামত লিখুন।' : 'Please write a short review comment.',
        ok: false,
      });
      return;
    }
    setRevSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: product.id,
          orderId: verifiedDeliveredOrderId,
          rating: revRating,
          comment: cleanComment,
          customerName: revName.trim() || undefined,
          photos: revPhotos.slice(0, 3),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        review?: ProductReview;
        product?: Product;
        reviews?: ProductReview[];
      };
      if (!res.ok || !data.ok || !data.review) {
        setRevStatusMsg({
          text: isBn ? 'রিভিউ জমা দেওয়া যায়নি।' : 'Could not submit review. Please try again.',
          ok: false,
        });
        return;
      }
      void fsSaveReview(data.review);
      if (data.product) void fsSaveProduct(data.product);
      onReviewCreated?.(data.review, data.product, data.reviews);
      setRevComment('');
      setRevPhotos([]);
      setRevPhotoMsg('');
      setRevRating(5);
      setRevStatusMsg({
        text: isBn ? 'ধন্যবাদ! আপনার রিভিউ যুক্ত হয়েছে।' : 'Thank you! Your review has been posted.',
        ok: true,
      });
    } catch {
      setRevStatusMsg({
        text: isBn ? 'নেটওয়ার্ক ত্রুটি, আবার চেষ্টা করুন।' : 'Network error. Please try again.',
        ok: false,
      });
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1E38]/70 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[96vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[#F8FAFC] shadow-2xl sm:max-h-[92vh] sm:rounded-3xl">
        {/* Sticky Top Header + Quick-Jump Anchor Tabs */}
        <div className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between px-3 py-2.5 sm:px-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] hover:bg-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.back}</span>
            </button>
            <div className="flex items-center gap-1.5">
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product)}
                  aria-label={t.myWishlist}
                  className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 transition ${
                    isWishlisted ? 'text-rose-500' : 'text-[#0B1E38] hover:text-rose-500'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={() => onShare(product)}
                aria-label={t.shareProduct}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-[#0B1E38] hover:bg-[#0B1E38] hover:text-white"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-[#0B1E38] hover:bg-[#0B1E38] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 border-t border-slate-100 text-[11px] font-extrabold">
            {[
              { id: 'overview' as const, label: isBn ? 'ওভারভিউ' : 'Overview' },
              { id: 'ratings' as const, label: isBn ? 'রেটিং' : 'Ratings' },
              { id: 'details' as const, label: isBn ? 'বিস্তারিত' : 'Product Details' },
              { id: 'recs' as const, label: isBn ? 'পছন্দের' : 'Recommendations' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                className={`cursor-pointer border-b-2 px-1 py-2 text-center transition ${
                  activeAnchor === tab.id
                    ? 'border-[#F85606] text-[#F85606]'
                    : 'border-transparent text-slate-500 hover:text-[#0B1E38]'
                }`}
              >
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto pb-24">
          {/* Overview: Full-Width Gallery */}
          <div ref={overviewRef} className="bg-white">
            <div className="relative flex aspect-square max-h-[380px] w-full items-center justify-center overflow-hidden bg-slate-100">
              {activeImg ? (
                <img
                  src={activeImg}
                  alt={localizedTitle}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-7xl select-none">{product.emoji || '🎁'}</span>
              )}

              {imgs.length > 0 && (
                <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {activeIdx + 1}/{imgs.length}
                </span>
              )}

              {/* Bottom-Pinned Badges: Green FREE DELIVERY & Red VOUCHER */}
              <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
                {product.isFreeDelivery && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-black uppercase text-white shadow">
                    <Truck className="h-3 w-3" />
                    {isBn ? 'ফ্রি ডেলিভারি' : 'FREE DELIVERY'}
                  </span>
                )}
                {hasDiscount && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase text-white shadow">
                    <Ticket className="h-3 w-3" />
                    {isBn ? 'ভাউচার' : 'VOUCHER'}
                  </span>
                )}
              </div>

              {imgs.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((i) => (i - 1 + imgs.length) % imgs.length)}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#0B1E38] shadow"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((i) => (i + 1) % imgs.length)}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#0B1E38] shadow"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Active Discount Orange-Red Live Countdown Strip directly below image */}
            {(hasDiscount || isTimedActive) && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#F85606] to-[#DC2626] px-4 py-2.5 text-white">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black tabular-nums sm:text-2xl">
                    ৳{formatLocalizedNumber(unitPrice, lang)}
                  </span>
                  {hasDiscount && (
                    <span className="text-xs font-semibold text-white/80 line-through tabular-nums">
                      ৳{formatLocalizedNumber(basePrice, lang)}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-black">
                      -{formatLocalizedNumber(discountPercent, lang)}%
                    </span>
                  )}
                </div>
                {isTimedActive && expiresAt ? (
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                    <span>{isBn ? 'শেষ হতে:' : 'End in'}</span>
                    <div className="rounded bg-black/25 px-2 py-0.5">
                      <CountdownTimer
                        expiresAt={expiresAt}
                        lang={lang}
                        compact
                        onExpire={() => setExpireTick((v) => v + 1)}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-[11px] font-black uppercase tracking-wide">
                    {isBn ? `সাশ্রয় ৳${formatLocalizedNumber(savings, lang)}` : `Save ৳${savings}`}
                  </span>
                )}
              </div>
            )}

            {/* Price row when no discount strip */}
            {!(hasDiscount || isTimedActive) && (
              <div className="flex items-baseline gap-2 px-4 pt-3">
                <span className="text-2xl font-black text-[#F85606] tabular-nums">
                  ৳{formatLocalizedNumber(unitPrice, lang)}
                </span>
              </div>
            )}

            {/* Horizontal Clickable Color Variant Thumbnails */}
            {colorGroup && colorGroup.options.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto px-4 pt-3 pb-1">
                {colorGroup.options.map((opt) => {
                  const thumb = opt.images?.[0];
                  const isSel = selected[colorGroup.name] === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setSelected((prev) => ({ ...prev, [colorGroup.name]: opt.label }));
                        if (thumb) {
                          const foundIdx = imgs.indexOf(thumb);
                          if (foundIdx >= 0) setActiveIdx(foundIdx);
                        }
                      }}
                      className={`flex shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-xl border-2 px-2 py-1 text-[11px] font-bold transition ${
                        isSel
                          ? 'border-[#F85606] bg-orange-50 text-[#F85606]'
                          : 'border-slate-200 bg-white text-[#0B1E38] hover:border-slate-300'
                      }`}
                    >
                      {thumb && (
                        <img src={thumb} alt="" className="h-7 w-7 rounded-md object-cover" />
                      )}
                      <span>{getLocalizedVariantText(opt.label, lang)}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Title & Social Share */}
            <div className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="flex-1 text-base font-black leading-snug text-[#0B1E38] sm:text-lg">
                  {localizedTitle}
                </h2>
                <div className="flex shrink-0 items-center gap-1.5">
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Share on Facebook"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1877F2] text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
                      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
                    </svg>
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodedShareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Share on WhatsApp"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[#25D366] text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2z" />
                    </svg>
                  </a>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {ratingCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {ratingAvg.toFixed(1)} ({ratingCount})
                  </span>
                )}
                {product.officialWarranty && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1E38]/5 px-2 py-0.5 font-extrabold text-[#0B1E38]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#F85606]" />
                    {t.officialWarranty}
                  </span>
                )}
                {typeof product.stock === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      product.stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {product.stock > 0
                      ? isBn
                        ? `স্টক: ${product.stock}`
                        : `In Stock: ${product.stock}`
                      : isBn
                        ? 'স্টক শেষ'
                        : 'Out of Stock'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Service & Delivery Assurance Card */}
          <div className="mt-2 divide-y divide-slate-100 bg-white px-4">
            {product.hasReturnWarranty === true && (
              <div className="flex items-center justify-between py-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <RotateCcw className="h-4 w-4 text-emerald-600" />
                  <div>
                    <div className="font-extrabold text-[#0B1E38]">
                      {isBn ? '১৪ দিনের সহজ রিটার্ন' : '14 Days Easy Return'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isBn ? 'কোনো সমস্যা হলে সহজেই পরিবর্তন' : 'Hassle-free replacement & return policy'}
                    </div>
                  </div>
                </div>
                <ShieldCheck className="h-4 w-4 text-slate-400" />
              </div>
            )}

            <div className="flex items-center justify-between py-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-[#F85606]" />
                <div>
                  <div className="font-extrabold text-[#0B1E38]">
                    {isBn ? `সম্ভাব্য ডেলিভারি: ${estMinDate} - ${estMaxDate}` : `Guaranteed Delivery: ${estMinDate} - ${estMaxDate}`}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {product.isFreeDelivery
                      ? isBn
                        ? 'এই পণ্যে সারা বাংলাদেশে ফ্রি ডেলিভারি'
                        : 'FREE Delivery across Bangladesh on this item'
                      : isBn
                        ? 'চট্টগ্রামের ভেতরে ৳৬০ · বাইরে ৳১২০'
                        : 'Chattogram ৳60 · Outside ৳120'}
                  </div>
                </div>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-black ${
                  product.isFreeDelivery
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-[#0B1E38]'
                }`}
              >
                {product.isFreeDelivery ? 'FREE' : '৳60+'}
              </span>
            </div>

            {/* Smart Chattogram Local & Nationwide Delivery Highlight */}
            <div className="flex flex-wrap items-center gap-2 py-2.5 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-extrabold text-emerald-700 ring-1 ring-emerald-200/80">
                <Zap className="h-3 w-3 shrink-0 fill-emerald-500 text-emerald-600" />
                {isBn ? 'চট্টগ্রাম শহরে ২৪ ঘণ্টায় দ্রুত ডেলিভারি' : 'Fast 24-Hour Delivery in Chattogram City'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 font-extrabold text-sky-700 ring-1 ring-sky-200/80">
                <Truck className="h-3 w-3 shrink-0" />
                {isBn ? 'সারা বাংলাদেশে ২–৩ দিনে হোম ডেলিভারি' : '2–3 Days Nationwide Home Delivery'}
              </span>
            </div>

            {/* Clickable Variant Preview Row opening Variant Bottom Sheet Drawer */}
            {activeGroups.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (onOpenVariantDrawer) {
                    onOpenVariantDrawer(product);
                  }
                }}
                className="flex w-full cursor-pointer items-center justify-between py-3 text-left text-xs transition hover:bg-slate-50"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {isBn ? 'নির্বাচিত ভেরিয়েন্ট' : 'Selected Options'}
                  </div>
                  <div className="mt-0.5 truncate font-black text-[#0B1E38]">
                    {variantSummaryText || (isBn ? 'কালার ও সাইজ নির্বাচন করুন' : 'Choose color & size')}
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-black text-[#F85606]">
                  {isBn ? 'পরিবর্তন' : 'Select'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </button>
            )}

            {/* Inline Quantity Stepper */}
            <div className="flex items-center justify-between py-3">
              <span className="text-xs font-extrabold text-[#0B1E38]">{t.quantity}</span>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#0B1E38] hover:bg-slate-200"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[32px] text-center text-sm font-black tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(99, q + 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#0B1E38] hover:bg-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Ratings Section */}
          <div ref={ratingsRef} className="mt-2 bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#0B1E38]">
                {t.customerReviews} ({formatLocalizedNumber(productReviews.length, lang)})
              </h3>
              {ratingCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-black text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {ratingAvg.toFixed(1)} / 5
                </span>
              )}
            </div>

            {/* Verified Delivered Buyer Only Write a Review Form (max 3 auto-compressed <= 120 KB photos) */}
            {Boolean(customerToken && verifiedDeliveredOrderId && !hasReviewedProduct) && (
              <form
                onSubmit={handleSubmitDirectReview}
                className="mt-3 space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0B1E38]">
                    <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                    {isBn ? 'আপনার রিভিউ লিখুন' : 'Write a Verified Review'}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="cursor-pointer p-0.5 transition hover:scale-110"
                      >
                        <Star
                          className={`h-4.5 w-4.5 ${
                            star <= revRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-slate-200 text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  maxLength={800}
                  placeholder={
                    isBn
                      ? 'পণ্যের মান সম্পর্কে আপনার অভিজ্ঞতা লিখুন...'
                      : 'Share your experience with this product...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0B1E38] outline-none focus:border-[#F85606]"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={revFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleSelectReviewPhotos(e.target.files)}
                  />
                  <button
                    type="button"
                    disabled={revPhotos.length >= 3 || revCompressing}
                    onClick={() => {
                      if (revPhotos.length >= 3) {
                        setRevPhotoMsg(isBn ? 'সর্বোচ্চ ৩টি ছবি যোগ করা যাবে' : 'Maximum 3 photos allowed');
                        return;
                      }
                      revFileRef.current?.click();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0B1E38] transition hover:border-[#F85606] hover:text-[#F85606] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>
                      {revCompressing
                        ? isBn
                          ? 'কমপ্রেস হচ্ছে...'
                          : 'Compressing...'
                        : isBn
                          ? `ছবি যোগ করুন (${formatLocalizedNumber(revPhotos.length, lang)}/৩)`
                          : `Add Photo (${revPhotos.length}/3)`}
                    </span>
                  </button>

                  {revPhotos.length >= 3 && (
                    <span className="text-[10px] font-bold text-amber-700">
                      {isBn ? 'সর্বোচ্চ ৩টি ছবি যোগ করা যাবে' : 'Maximum 3 photos allowed'}
                    </span>
                  )}
                  {revPhotoMsg && revPhotos.length < 3 && (
                    <span className="text-[10px] font-bold text-rose-600">{revPhotoMsg}</span>
                  )}

                  <button
                    type="submit"
                    disabled={revSubmitting || revCompressing}
                    className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-4 py-1.5 text-xs font-black text-white transition hover:bg-[#16345c] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      {revSubmitting
                        ? isBn
                          ? 'পাঠানো হচ্ছে...'
                          : 'Posting...'
                        : isBn
                          ? 'জমা দিন'
                          : 'Post Review'}
                    </span>
                  </button>
                </div>

                {revPhotos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {revPhotos.map((src, i) => (
                      <div
                        key={`draft-rev-photo-${i}`}
                        className="relative h-14 w-14 overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <img src={src} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setRevPhotos((prev) => prev.filter((_, idx) => idx !== i));
                            setRevPhotoMsg('');
                          }}
                          aria-label="Remove photo"
                          className="absolute right-0.5 top-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {revStatusMsg && (
                  <p
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                      revStatusMsg.ok
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {revStatusMsg.text}
                  </p>
                )}
              </form>
            )}

            {revStatusMsg && revStatusMsg.ok && hasReviewedProduct && (
              <p className="mt-3 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700">
                {revStatusMsg.text}
              </p>
            )}

            {productReviews.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">{t.noReviewsYet}</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {productReviews.map((rev) => (
                  <div key={rev.reviewId} className="py-3 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#0B1E38]">
                          {rev.customerName}
                        </span>
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600">
                            <BadgeCheck className="h-3 w-3" />
                            {t.verifiedPurchase}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="mt-1 flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3 w-3 ${
                            star <= rev.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-slate-200 text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{rev.comment}</p>
                    {rev.photos && rev.photos.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {rev.photos.map((photo, idx) => (
                          <button
                            key={`${rev.reviewId}-photo-${idx}`}
                            type="button"
                            onClick={() => setLightboxUrl(photo)}
                            aria-label="View review photo"
                            className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 transition hover:ring-2 hover:ring-[#F85606]"
                          >
                            <img
                              src={photo}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-14 w-14 object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Product Details Section */}
          <div ref={detailsRef} className="mt-2 bg-white p-4">
            <h3 className="mb-2 text-sm font-black text-[#0B1E38]">{t.description}</h3>
            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600 sm:text-sm">
              {localizedDesc || (isBn ? 'বিস্তারিত তথ্য শীঘ্রই যুক্ত করা হবে।' : 'Product details will be updated soon.')}
            </p>
          </div>

          {/* Recommendations Section */}
          {recommendations.length > 0 && (
            <div ref={recsRef} className="mt-2 bg-white p-4">
              <h3 className="mb-3 text-sm font-black text-[#0B1E38]">
                {isBn ? 'আপনার জন্য আরও পণ্য' : 'Recommendations'}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {recommendations.map((rec) => {
                  const recPrice = getProductPricing(rec).effectivePrice;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => onOpenProduct?.(rec)}
                      className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-[#F85606]"
                    >
                      <div className="aspect-square bg-slate-100">
                        {rec.images?.[0] ? (
                          <img src={rec.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-2xl">
                            {rec.emoji || '🎁'}
                          </span>
                        )}
                      </div>
                      <div className="p-1.5">
                        <div className="line-clamp-2 text-[10px] font-bold text-[#0B1E38]">
                          {getLocalizedProductTitle(rec, lang)}
                        </div>
                        <div className="mt-0.5 text-[11px] font-black text-[#F85606] tabular-nums">
                          ৳{recPrice}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Buy Now & Add to Cart Bar */}
        <div className="absolute inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-2 border-t border-slate-200 bg-white px-3 py-2.5 shadow-lg">
          <button
            type="button"
            onClick={() => {
              if (activeGroups.length > 0 && onOpenVariantDrawer) {
                onOpenVariantDrawer(product);
                return;
              }
              onBuyNow(product, selected, unitPrice, qty);
              onClose();
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F59E0B] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#d97706]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{isBn ? 'এখনই কিনুন' : 'Buy Now'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeGroups.length > 0 && onOpenVariantDrawer) {
                onOpenVariantDrawer(product);
                return;
              }
              onAddToCart(product, selected, unitPrice, qty);
              onClose();
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F85606] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#e04a00]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>{isBn ? 'কার্টে যোগ করুন' : 'Add to Cart'}</span>
          </button>
        </div>
      </div>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close photo"
            className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Review photo"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
