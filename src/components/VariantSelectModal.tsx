import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, ShoppingBag, ShoppingCart, X } from 'lucide-react';
import { AppLanguage, Product } from '../types';
import {
  formatVariantSummary,
  getProductPricing,
  getVariantColorHex,
  resolveProductVariantPrice,
} from '../utils/helpers';
import {
  formatLocalizedNumber,
  getLocalizedProductTitle,
  getLocalizedVariantText,
} from '../utils/localize';

interface VariantSelectModalProps {
  product: Product | null;
  lang?: AppLanguage;
  onClose: () => void;
  onConfirmAdd: (
    product: Product,
    selectedVariants: Record<string, string>,
    unitPrice: number,
    qty?: number
  ) => void;
  onConfirmBuyNow?: (
    product: Product,
    selectedVariants: Record<string, string>,
    unitPrice: number,
    qty?: number
  ) => void;
}

export const VariantSelectModal: React.FC<VariantSelectModalProps> = ({
  product,
  lang = 'en',
  onClose,
  onConfirmAdd,
  onConfirmBuyNow,
}) => {
  const isBn = lang === 'bn';
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [previewImage, setPreviewImage] = useState<string>('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
    if (product) {
      const defaults: Record<string, string> = {};
      (product.variants || []).forEach((g) => {
        if (g.options?.[0]?.label) defaults[g.name] = g.options[0].label;
      });
      setSelectedVariants(defaults);
      const firstVariantImg = product.variants
        ?.flatMap((g) => g.options)
        .find((o) => o.images && o.images.length > 0)?.images?.[0];
      setPreviewImage(firstVariantImg || product.images?.[0] || '');
    } else {
      setSelectedVariants({});
      setPreviewImage('');
    }
  }, [product]);

  const groups = useMemo(() => product?.variants || [], [product]);

  if (!product) return null;

  const { basePrice, hasDiscount } = getProductPricing(product);
  const resolvedPrice = resolveProductVariantPrice(product, selectedVariants);
  const promoSavings = Math.max(0, basePrice - resolvedPrice);
  const localizedTitle = getLocalizedProductTitle(product, lang);
  const selectedSummary = formatVariantSummary(groups, selectedVariants);
  const isOutOfStock = typeof product.stock === 'number' && product.stock <= 0;

  const isColorGroup = (name: string, options: { images?: string[] }[]) => {
    const n = name.toLowerCase();
    return n.includes('color') || n.includes('কালার') || n.includes('রং') || options.some((o) => o.images?.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header with Thumbnail, Price, Promo Savings */}
        <div className="flex items-start gap-3 border-b border-slate-100 p-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            {previewImage ? (
              <img
                src={previewImage}
                alt={localizedTitle}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-4xl">
                {product.emoji || '🎁'}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 pr-6">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xl font-black text-[#F85606] tabular-nums">
                ৳{formatLocalizedNumber(resolvedPrice, lang)}
              </span>
              {hasDiscount && (
                <span className="text-xs font-semibold text-slate-400 line-through tabular-nums">
                  ৳{formatLocalizedNumber(basePrice, lang)}
                </span>
              )}
            </div>
            {promoSavings > 0 && (
              <span className="mt-1 inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-black text-[#F85606]">
                {isBn
                  ? `প্রোমোতে ৳${formatLocalizedNumber(promoSavings, lang)} ছাড়`
                  : `৳${promoSavings} off with Promo`}
              </span>
            )}
            <p className="mt-1 truncate text-xs font-bold text-slate-600">
              {selectedSummary || localizedTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Variant Groups + Quantity */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {groups.map((group) => {
            const chosen = selectedVariants[group.name] || '';
            const colorMode = isColorGroup(group.name, group.options);
            return (
              <div key={group.name}>
                <div className="mb-2 text-xs font-black text-[#0B1E38]">
                  {getLocalizedVariantText(group.name, lang)}:{' '}
                  <span className="text-[#F85606]">
                    {chosen ? getLocalizedVariantText(chosen, lang) : ''}
                  </span>
                </div>

                {colorMode ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {group.options.map((opt) => {
                      const isSel = chosen === opt.label;
                      const thumb = opt.images?.[0];
                      const hex = getVariantColorHex(opt.label);
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            setSelectedVariants((prev) => ({ ...prev, [group.name]: opt.label }));
                            if (thumb) setPreviewImage(thumb);
                          }}
                          className={`flex cursor-pointer flex-col items-center overflow-hidden rounded-xl border-2 p-1.5 text-center transition ${
                            isSel
                              ? 'border-[#F85606] bg-orange-50/50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          {thumb ? (
                            <img src={thumb} alt="" className="mb-1 h-12 w-full rounded-lg object-cover" />
                          ) : (
                            <span
                              className="mb-1 h-8 w-8 rounded-full border border-slate-300"
                              style={{ backgroundColor: hex || '#cbd5e1' }}
                            />
                          )}
                          <span className={`line-clamp-1 text-[10px] font-bold ${isSel ? 'text-[#F85606]' : 'text-[#0B1E38]'}`}>
                            {getLocalizedVariantText(opt.label, lang)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {group.options.map((opt) => {
                      const isSel = chosen === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => {
                            setSelectedVariants((prev) => ({ ...prev, [group.name]: opt.label }));
                            if (opt.images?.[0]) setPreviewImage(opt.images[0]);
                          }}
                          className={`min-w-[52px] cursor-pointer rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                            isOutOfStock
                              ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                              : isSel
                                ? 'border-[#F85606] bg-orange-50 text-[#F85606]'
                                : 'border-slate-200 bg-white text-[#0B1E38] hover:border-slate-400'
                          }`}
                        >
                          {getLocalizedVariantText(opt.label, lang)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Quantity Stepper */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-xs font-black text-[#0B1E38]">
              {isBn ? 'পরিমাণ (Quantity)' : 'Quantity'}
            </span>
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#0B1E38] hover:bg-slate-200"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[36px] text-center text-sm font-black tabular-nums">
                {formatLocalizedNumber(qty, lang)}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(99, q + 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#0B1E38] hover:bg-slate-200"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Actions */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-slate-200 bg-white p-3">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              onConfirmAdd(product, selectedVariants, resolvedPrice, qty);
              onClose();
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F59E0B] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#d97706] disabled:opacity-50"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>{isBn ? 'কার্টে যোগ করুন' : 'Add to Cart'}</span>
          </button>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              if (onConfirmBuyNow) {
                onConfirmBuyNow(product, selectedVariants, resolvedPrice, qty);
              } else {
                onConfirmAdd(product, selectedVariants, resolvedPrice, qty);
              }
              onClose();
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F85606] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#e04a00] disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{isBn ? 'অর্ডার' : 'Order'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
