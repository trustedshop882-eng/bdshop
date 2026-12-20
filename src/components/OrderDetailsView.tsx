import React from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Package,
  Printer,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { AppLanguage, Order, StoreSettings } from '../types';
import { buildOrderWhatsAppUrl, formatCleanPaymentText, getOrderTimelineStep } from '../utils/helpers';
import { getTranslations } from '../utils/i18n';
import {
  ensureEnglishText,
  formatLocalizedNumber,
  getLocalizedOrderStatus,
  getLocalizedVariantText,
} from '../utils/localize';

interface OrderDetailsViewProps {
  order: Order;
  settings: StoreSettings;
  lang: AppLanguage;
  onContinueShopping: () => void;
}

const TIMELINE_STEPS = [
  { en: 'Order Placed', enDesc: 'We have received your order.', bn: 'অর্ডার প্লেসড', bnDesc: 'আপনার অর্ডারটি আমরা পেয়েছি।', icon: Clock },
  { en: 'Order Accepted', enDesc: 'Order verified by Trusted Shop.', bn: 'অর্ডার গৃহীত', bnDesc: 'ট্রাস্টেড শপ অর্ডারটি যাচাই করেছে।', icon: CheckCircle2 },
  { en: 'Processing', enDesc: 'Your parcel is being packed carefully.', bn: 'প্রসেসিং', bnDesc: 'আপনার পার্সেলটি যত্ন সহকারে প্যাক করা হচ্ছে।', icon: Package },
  { en: 'In Transit', enDesc: 'Handed over to courier service.', bn: 'কুরিয়ারে পাঠানো হয়েছে', bnDesc: 'কুরিয়ার সার্ভিসে হস্তান্তর করা হয়েছে।', icon: Truck },
  { en: 'Delivered', enDesc: 'Successfully delivered to customer.', bn: 'ডেলিভারড', bnDesc: 'সফলভাবে ডেলিভারি সম্পন্ন হয়েছে।', icon: ShieldCheck },
];

export const OrderDetailsView: React.FC<OrderDetailsViewProps> = ({
  order,
  settings,
  lang,
  onContinueShopping,
}) => {
  const t = getTranslations(lang);
  const isBn = lang === 'bn';
  const activeStep = getOrderTimelineStep(order.status);
  const waUrl = buildOrderWhatsAppUrl(order, settings);

  return (
    <div className="mx-auto max-w-4xl px-1 py-3 sm:px-4 sm:py-6">
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onContinueShopping}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] shadow-xs transition hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.back}</span>
        </button>
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <button
            type="button"
            onClick={onContinueShopping}
            className="cursor-pointer transition hover:text-[#0B1E38]"
          >
            {t.home}
          </button>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-[#0B1E38]">
            {isBn ? `অর্ডার #${order.orderId}` : `Order #${order.orderId}`}
          </span>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0B1E38] px-5 py-4 text-white shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-2.5 py-0.5 text-[11px] font-black text-white">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {getLocalizedOrderStatus(order.status, lang)}
          </span>
          <h1 className="mt-1.5 text-xl font-black tracking-tight sm:text-2xl">
            {isBn ? `অর্ডার #${order.orderId}` : `Order #${order.orderId}`}
          </h1>
          <p className="text-xs text-slate-300">
            {order.dateISO || ensureEnglishText(order.date || '')}
          </p>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-semibold text-slate-300">{t.total}</div>
          <div className="text-2xl font-black text-[#F97316] tabular-nums">
            ৳ {formatLocalizedNumber(order.total, lang)}
          </div>
        </div>
      </div>

      {/cancel|বাতিল/i.test(order.status || '') && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-3 rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-red-900 shadow-xs"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
            <Ban className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-black text-red-800">
              {isBn
                ? 'অ্যাডমিন কর্তৃক অর্ডারটি বাতিল করা হয়েছে (Order Cancelled by Admin)'
                : 'Order Cancelled by Admin'}
            </h2>
            <p className="mt-1 text-xs font-bold text-red-700">
              {isBn ? 'কারণ: ' : 'Reason: '}
              {order.cancelReason || (isBn ? 'প্রশাসনিক কারণে বাতিল করা হয়েছে।' : 'Cancelled by store administrator.')}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Timeline */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="mb-4 text-sm font-black text-[#0B1E38]">{t.deliveryTimeline}</h2>
          <div className="space-y-4">
            {TIMELINE_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isCompleted = idx < activeStep;
              const isCurrent = idx === activeStep;
              const isActive = isCompleted || isCurrent;
              return (
                <div key={step.en} className="relative flex gap-3">
                  {idx < TIMELINE_STEPS.length - 1 && (
                    <span
                      className={`absolute left-[15px] top-8 h-7 w-0.5 ${
                        isCompleted ? 'bg-[#F97316]' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                      isCurrent
                        ? 'border-[#F97316] bg-[#F97316] text-white shadow-sm'
                        : isCompleted
                          ? 'border-[#0B1E38] bg-[#0B1E38] text-white'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="pt-0.5">
                    <div
                      className={`text-xs font-extrabold ${
                        isActive ? 'text-[#0B1E38]' : 'text-slate-400'
                      }`}
                    >
                      {isBn ? step.bn : step.en}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isBn ? step.bnDesc : step.enDesc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Items, Summary, Address */}
        <div className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-black text-[#0B1E38]">{t.orderItems}</h2>
            <div className="divide-y divide-slate-100">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.cartKey || item.id}-${idx}`}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-6 w-6 text-slate-400" />
                    )}
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0B1E38] px-1 text-[10px] font-black text-white tabular-nums">
                      {formatLocalizedNumber(item.qty, lang)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-extrabold text-[#0B1E38]">
                      {isBn ? item.title : ensureEnglishText(item.title)}
                    </div>
                    {item.variantSummary && (
                      <div className="mt-0.5 text-[11px] font-semibold text-[#F97316]">
                        {getLocalizedVariantText(item.variantSummary, lang)}
                      </div>
                    )}
                    <div className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">
                      ৳ {formatLocalizedNumber(item.price, lang)} × {formatLocalizedNumber(item.qty, lang)}
                    </div>
                  </div>
                  <div className="shrink-0 text-sm font-black text-[#0B1E38] tabular-nums">
                    ৳ {formatLocalizedNumber(item.price * item.qty, lang)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-black text-[#0B1E38]">{t.orderSummary}</h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{t.subtotal}</span>
                <span className="font-bold text-[#0B1E38] tabular-nums">
                  ৳ {formatLocalizedNumber(order.subtotal, lang)}
                </span>
              </div>
              {order.voucherDiscount && order.voucherDiscount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    {t.voucherDiscountLabel}
                    {order.voucherCode ? ` (${order.voucherCode})` : ''}
                  </span>
                  <span className="font-bold tabular-nums">
                    - ৳ {formatLocalizedNumber(order.voucherDiscount, lang)}
                  </span>
                </div>
              ) : null}
              {order.socialFollowDiscount && order.socialFollowDiscount > 0 ? (
                <div className="flex justify-between text-[#C2410C]">
                  <span>
                    {t.socialFollowDiscountLabel}
                    {order.socialFollowDiscountPercent
                      ? ` (${formatLocalizedNumber(order.socialFollowDiscountPercent, lang)}%)`
                      : ''}
                  </span>
                  <span className="font-bold tabular-nums">
                    - ৳ {formatLocalizedNumber(order.socialFollowDiscount, lang)}
                  </span>
                </div>
              ) : null}
              {order.discount > 0 &&
                !(order.voucherDiscount && order.voucherDiscount > 0) &&
                !(order.socialFollowDiscount && order.socialFollowDiscount > 0) && (
                  <div className="flex justify-between text-emerald-700">
                    <span>
                      {t.discount}
                      {order.voucherCode ? ` (${order.voucherCode})` : ''}
                    </span>
                    <span className="font-bold tabular-nums">
                      - ৳ {formatLocalizedNumber(order.discount, lang)}
                    </span>
                  </div>
                )}
              {typeof order.weightKg === 'number' && order.weightKg > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>{isBn ? 'মোট ওজন' : 'Total Weight'}</span>
                  <span className="font-bold text-[#0B1E38] tabular-nums">
                    {order.weightKg} kg
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>{t.shippingFee}</span>
                <span
                  className={`font-bold tabular-nums ${
                    order.deliveryCharge === 0 ? 'text-emerald-600' : 'text-[#0B1E38]'
                  }`}
                >
                  {order.deliveryCharge === 0
                    ? isBn
                      ? 'ফ্রি (৳ ০)'
                      : 'FREE (৳ 0)'
                    : `৳ ${formatLocalizedNumber(order.deliveryCharge, lang)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-black text-[#0B1E38]">
                <span>{t.total}</span>
                <span className="text-[#F97316] tabular-nums">
                  ৳ {formatLocalizedNumber(order.total, lang)}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-1 text-[11px] text-slate-500">
                <span>{t.paymentMethod}</span>
                <span className="text-right font-bold text-[#0B1E38]">
                  {formatCleanPaymentText(order, lang)}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-black text-[#0B1E38]">
              <MapPin className="h-4 w-4 text-[#F97316]" />
              {t.deliveryAddress}
            </h2>
            <div className="space-y-1 text-xs text-slate-600">
              <div className="font-extrabold text-[#0B1E38]">{order.customerName}</div>
              <div className="font-mono font-bold text-[#0B1E38]">
                {formatLocalizedNumber(order.phone, lang)}
              </div>
              {(order.city || order.zone || order.area) && (
                <div className="font-semibold text-slate-700">
                  {[order.area, order.zone, order.city]
                    .filter(Boolean)
                    .map((s) => (isBn ? s : ensureEnglishText(String(s))))
                    .join(', ')}
                </div>
              )}
              <div>{isBn ? order.address : ensureEnglishText(order.address)}</div>
              {order.email && (
                <div className="pt-1 text-slate-600">
                  <strong className="text-[#0B1E38]">{isBn ? 'ইমেইল / অন্যান্য ঠিকানা:' : 'Email / Other Address:'}</strong>{' '}
                  {order.email}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="no-print mt-6 flex flex-wrap items-center justify-end gap-3">
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            {t.sendViaWhatsApp}
          </a>
        )}
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" />
          {t.printOrder}
        </button>
        <button
          type="button"
          onClick={onContinueShopping}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#10294b]"
        >
          {t.continueShopping}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

