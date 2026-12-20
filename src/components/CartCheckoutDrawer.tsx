import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { AppLanguage, CartItem, Product, StoreSettings } from '../types';
import { calculateWeightBasedDeliveryCharge, evaluateFreeDelivery } from '../utils/helpers';
import { getTranslations } from '../utils/i18n';
import {
  ensureEnglishText,
  formatLocalizedNumber,
  getLocalizedProductTitle,
  getLocalizedVariantText,
} from '../utils/localize';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  products?: Product[];
  settings: StoreSettings;
  lang?: AppLanguage;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onProceedToCheckout: (selectedKeys?: string[]) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  cart,
  products = [],
  settings,
  lang = 'en',
  onClose,
  onUpdateQty,
  onProceedToCheckout,
}) => {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  // Auto-select all cart items whenever opened or new item arrives
  useEffect(() => {
    const keys = cart.map((i) => i.cartKey || String(i.id));
    setSelectedKeys((prev) => {
      if (prev.length === 0) return keys;
      const valid = prev.filter((k) => keys.includes(k));
      const newOnes = keys.filter((k) => !prev.includes(k));
      return valid.length + newOnes.length > 0 ? [...valid, ...newOnes] : keys;
    });
  }, [cart, isOpen]);

  const productById = useMemo(() => {
    const map = new Map<number, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const enrichedCart = useMemo(
    () =>
      cart.map((item) => {
        const prod = productById.get(item.id);
        return {
          ...item,
          key: item.cartKey || String(item.id),
          displayTitle: prod
            ? getLocalizedProductTitle(prod, lang)
            : lang === 'bn'
              ? item.title
              : ensureEnglishText(item.title),
          image: item.image || prod?.images?.[0] || '',
          isFreeDelivery: Boolean(item.isFreeDelivery || prod?.isFreeDelivery),
          weightKg:
            typeof item.weightKg === 'number' && item.weightKg > 0
              ? item.weightKg
              : typeof prod?.weightKg === 'number' && prod.weightKg > 0
                ? prod.weightKg
                : settings.defaultBaseWeightKg || 0.5,
        };
      }),
    [cart, productById, lang, settings.defaultBaseWeightKg]
  );

  if (!isOpen) return null;

  const t = getTranslations(lang);
  const isBn = lang === 'bn';
  const allKeys = enrichedCart.map((i) => i.key);
  const allSelected = allKeys.length > 0 && selectedKeys.length === allKeys.length;

  const selectedItems = enrichedCart.filter((i) => selectedKeys.includes(i.key));
  const selectedSubtotal = selectedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const selectedCount = selectedItems.reduce((sum, item) => sum + item.qty, 0);
  const selectedWeightKg = Number(
    selectedItems
      .reduce((sum, item) => sum + (Number(item.weightKg) || 0.5) * (Number(item.qty) || 1), 0)
      .toFixed(2)
  );
  const freeCheck = evaluateFreeDelivery(selectedItems, selectedSubtotal, settings);
  const totalItems = cart.reduce((s, i) => s + i.qty, 0);
  const weightCalc = calculateWeightBasedDeliveryCharge(selectedWeightKg, true, settings);
  const estShipping = selectedItems.length === 0 ? 0 : freeCheck.isFree ? 0 : weightCalc.charge;
  const freeProgressPct =
    freeCheck.isFree || freeCheck.threshold <= 0
      ? 100
      : Math.min(100, Math.max(4, Math.round((selectedSubtotal / freeCheck.threshold) * 100)));

  const toggleAll = () => {
    setSelectedKeys(allSelected ? [] : allKeys);
  };

  const toggleOne = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1E38]/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col bg-[#F8FAFC] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 bg-[#0B1E38] px-4 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.back}</span>
            </button>
            <div>
              <h2 className="text-sm font-black">{t.shoppingCart}</h2>
              <p className="text-[11px] text-slate-300 tabular-nums">
                {formatLocalizedNumber(totalItems, lang)} {t.itemsCount}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Dynamic Free Delivery Progress Bar */}
        {selectedItems.length > 0 && (
          <div
            className={`px-4 py-2.5 text-xs font-bold ${
              freeCheck.isFree ? 'bg-emerald-50 text-emerald-800' : 'bg-orange-50 text-[#0B1E38]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck
                  className={`h-4 w-4 shrink-0 ${
                    freeCheck.isFree ? 'text-emerald-600' : 'text-[#F85606]'
                  }`}
                />
                {freeCheck.isFree ? (
                  <span>{t.freeDeliveryApplied}</span>
                ) : (
                  <span>
                    {t.freeDeliveryHintPrefix}
                    <strong className="font-black text-[#F85606] tabular-nums">
                      {formatLocalizedNumber(freeCheck.remaining, lang)}
                    </strong>
                    {t.freeDeliveryHintSuffix}
                  </span>
                )}
              </div>
              <span className="shrink-0 text-[10px] font-black text-slate-500 tabular-nums">
                {selectedWeightKg} kg
              </span>
            </div>
            {freeCheck.threshold > 0 && (
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    freeCheck.isFree ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#F97316] to-amber-500'
                  }`}
                  style={{ width: `${freeProgressPct}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3">
          {enrichedCart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-12 w-12 text-slate-200" />
              <p className="text-sm font-bold text-[#0B1E38]">{t.cartEmpty}</p>
              <p className="mt-1 text-xs text-slate-400">{t.cartEmptyHint}</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {enrichedCart.map((item) => {
                const checked = selectedKeys.includes(item.key);
                return (
                  <div
                    key={item.key}
                    className={`flex items-start gap-2.5 rounded-2xl border bg-white p-3 transition ${
                      checked ? 'border-[#F85606]/40 shadow-xs' : 'border-slate-200/80 opacity-80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleOne(item.key)}
                      aria-label={checked ? 'Deselect item' : 'Select item'}
                      className={`mt-5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border-2 transition ${
                        checked
                          ? 'border-[#F85606] bg-[#F85606] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </button>

                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.displayTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-slate-300" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-xs font-extrabold text-[#0B1E38]">
                          {item.displayTitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -item.qty)}
                          aria-label="Remove item"
                          className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {item.variantSummary && (
                        <p className="mt-0.5 inline-flex items-center gap-1 rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-[#F85606]">
                          <Lock className="h-2.5 w-2.5 shrink-0" />
                          <span>{getLocalizedVariantText(item.variantSummary, lang)}</span>
                        </p>
                      )}
                      {item.isFreeDelivery && (
                        <span className="ml-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700">
                          {t.freeDelivery}
                        </span>
                      )}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-[#F85606] tabular-nums">
                          ৳{formatLocalizedNumber(item.price * item.qty, lang)}
                        </span>
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="Decrease quantity"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white text-[#0B1E38] shadow-xs hover:bg-slate-100"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[18px] text-center text-xs font-black tabular-nums">
                            {formatLocalizedNumber(item.qty, lang)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label="Increase quantity"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white text-[#0B1E38] shadow-xs hover:bg-slate-100"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Daraz-style Sticky Footer with Select-All & Check Out (count) */}
        {enrichedCart.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-4 py-3.5 shadow-[0_-4px_20px_rgba(11,30,56,0.08)]">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={toggleAll}
                className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-extrabold text-[#0B1E38]"
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition ${
                    allSelected
                      ? 'border-[#F85606] bg-[#F85606] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {allSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <span>{isBn ? 'সব' : 'All'}</span>
              </button>

              <div className="min-w-0 flex-1 text-right">
                <div className="text-xs font-bold text-slate-500">
                  {t.subtotal}:{' '}
                  <span className="text-base font-black text-[#F85606] tabular-nums">
                    ৳{formatLocalizedNumber(selectedSubtotal, lang)}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-slate-400">
                  {selectedItems.length === 0
                    ? isBn
                      ? 'পণ্য নির্বাচন করুন'
                      : 'Select items to check out'
                    : estShipping === 0
                      ? isBn
                        ? 'ফ্রি ডেলিভারি!'
                        : 'Free Shipping!'
                      : isBn
                        ? `আনুমানিক ডেলিভারি ৳${formatLocalizedNumber(estShipping, lang)}`
                        : `Est. Shipping ৳${estShipping}`}
                </div>
              </div>

              <button
                type="button"
                disabled={selectedItems.length === 0}
                onClick={() => {
                  onClose();
                  onProceedToCheckout(selectedKeys);
                }}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F85606] px-4 py-3 text-xs font-black text-white shadow-md transition hover:bg-[#e14b04] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>
                  {isBn
                    ? `চেকআউট (${formatLocalizedNumber(selectedCount, lang)})`
                    : `Check Out (${selectedCount})`}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
