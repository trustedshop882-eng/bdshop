import React, { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Package,
  Search,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { AppLanguage, PublicTrackedOrder } from '../types';
import {
  apiTrackOrdersByPhone,
  getOrderTimelineStep,
  toEnDigits,
} from '../utils/helpers';
import { getTranslations } from '../utils/i18n';
import {
  ensureEnglishText,
  formatLocalizedNumber,
  getLocalizedVariantText,
  getTrackingStatusMessage,
} from '../utils/localize';

interface VerifyOrderModalProps {
  isOpen: boolean;
  lang?: AppLanguage;
  onClose: () => void;
}

const TIMELINE_STEPS = [
  { en: 'Order Placed', bn: 'অর্ডার প্লেসড', icon: Clock },
  { en: 'Order Accepted', bn: 'অর্ডার গৃহীত', icon: CheckCircle2 },
  { en: 'Processing', bn: 'প্রসেসিং', icon: Package },
  { en: 'In Transit', bn: 'কুরিয়ারে পাঠানো হয়েছে', icon: Truck },
  { en: 'Delivered', bn: 'ডেলিভারড', icon: ShieldCheck },
];

export const VerifyOrderModal: React.FC<VerifyOrderModalProps> = ({
  isOpen,
  lang = 'en',
  onClose,
}) => {
  const t = getTranslations(lang);
  const isBn = lang === 'bn';
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [orders, setOrders] = useState<PublicTrackedOrder[]>([]);

  if (!isOpen) return null;

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSearched(false);
    const cleaned = toEnDigits(phoneInput).trim();
    if (!cleaned) {
      setError(
        isBn
          ? 'অনুগ্রহ করে আপনার ১১ ডিজিটের মোবাইল নম্বর দিন।'
          : 'Please enter your 11-digit mobile number.'
      );
      return;
    }

    setLoading(true);
    const res = await apiTrackOrdersByPhone(cleaned);
    setLoading(false);
    if (!res.ok) {
      setError(
        isBn
          ? res.error || 'অর্ডার তথ্য আনা যায়নি।'
          : ensureEnglishText(res.error || 'Could not load order details.')
      );
      setOrders([]);
      return;
    }
    setSearched(true);
    setOrders(res.orders || []);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E38]/60 p-3 backdrop-blur-xs sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-100 bg-[#0B1E38] px-4 py-3.5 text-white">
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
              <h2 className="text-sm font-black tracking-wide sm:text-base">
                {t.verifyModalTitle}
              </h2>
              <p className="text-[11px] text-slate-300">
                {t.verifyModalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <form onSubmit={handleTrack} className="space-y-3">
            <label className="block text-xs font-bold text-[#0B1E38]">
              {t.verifyPhoneLabel}
            </label>
            <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] focus-within:border-[#0B1E38] focus-within:ring-2 focus-within:ring-[#0B1E38]/15">
              <span className="flex items-center gap-1.5 border-r border-slate-200 bg-white px-3 text-xs font-extrabold text-[#0B1E38]">
                <span>BD</span>
                <span>+88</span>
              </span>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full bg-transparent px-3 py-3 text-sm font-bold text-[#0B1E38] outline-none placeholder:font-normal placeholder:text-slate-400"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B1E38] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#10294b] disabled:opacity-60"
            >
              <Search className="h-4 w-4 text-[#F97316]" />
              <span>{loading ? t.checkingOrders : t.trackOrderBtn}</span>
            </button>
          </form>

          {searched && orders.length === 0 && (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 text-center">
              <Package className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              <p className="text-sm font-bold text-[#0B1E38]">
                {t.verifyNoOrders}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t.verifyNoOrdersHint}
              </p>
            </div>
          )}

          {orders.length > 0 && (
            <div className="mt-5 space-y-4">
              {orders.map((order) => {
                const activeStep = getOrderTimelineStep(order.status);
                const statusMsg = getTrackingStatusMessage(
                  order.status,
                  lang,
                  order.pathaoConsignmentId
                );

                return (
                  <div
                    key={order.orderId}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
                      <div>
                        <div className="font-mono text-xs font-black text-[#0B1E38]">
                          #{order.orderId}
                        </div>
                        <div className="text-[11px] font-medium text-slate-500">
                          {order.dateISO || ensureEnglishText(order.date || '')}
                        </div>
                      </div>
                      <span className="rounded-full bg-[#F97316]/10 px-3 py-1 text-[11px] font-extrabold text-[#F97316] tabular-nums">
                        ৳ {formatLocalizedNumber(order.total, lang)}
                      </span>
                    </div>

                    <div className="p-4">
                      {/cancel|বাতিল/i.test(order.status || '') ? (
                        <div className="mb-4 flex items-start gap-2.5 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-red-900">
                          <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-black text-red-800">
                              {isBn
                                ? 'অ্যাডমিন কর্তৃক অর্ডারটি বাতিল করা হয়েছে'
                                : 'Order Cancelled by Admin'}
                            </div>
                            <div className="mt-0.5 text-[11px] font-bold text-red-700">
                              {isBn ? 'কারণ: ' : 'Reason: '}
                              {order.cancelReason ||
                                (isBn ? 'প্রশাসনিক কারণে বাতিল করা হয়েছে।' : 'Cancelled by store administrator.')}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="mb-4 rounded-xl border border-[#0B1E38]/10 bg-white p-3 text-xs font-bold leading-relaxed text-[#0B1E38]">
                          {statusMsg}
                        </div>
                      )}

                      {order.pathaoConsignmentId && (
                        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                          <span className="font-bold text-emerald-800">
                            {isBn ? 'পাঠাও কনসাইনমেন্ট আইডি' : 'Pathao Consignment ID'}
                          </span>
                          <span className="font-mono font-black text-emerald-900">
                            {order.pathaoConsignmentId}
                          </span>
                        </div>
                      )}

                      <div className="space-y-2.5 pl-1">
                        {TIMELINE_STEPS.map((step, idx) => {
                          const Icon = step.icon;
                          const isCompleted = idx < activeStep;
                          const isCurrent = idx === activeStep;
                          const isActive = isCompleted || isCurrent;
                          return (
                            <div key={step.en} className="relative flex items-center gap-3">
                              {idx < TIMELINE_STEPS.length - 1 && (
                                <span
                                  className={`absolute left-[13px] top-7 h-4 w-0.5 ${
                                    isCompleted ? 'bg-[#F97316]' : 'bg-slate-200'
                                  }`}
                                />
                              )}
                              <span
                                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                                  isCurrent
                                    ? 'border-[#F97316] bg-[#F97316] text-white'
                                    : isCompleted
                                      ? 'border-[#0B1E38] bg-[#0B1E38] text-white'
                                      : 'border-slate-200 bg-white text-slate-400'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              <span
                                className={`text-xs font-bold ${
                                  isActive ? 'text-[#0B1E38]' : 'text-slate-400'
                                }`}
                              >
                                {isBn ? step.bn : step.en}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-4 border-t border-slate-200 pt-3">
                        <div className="space-y-1 text-[11px] text-slate-600">
                          {order.items.map((item, idx) => (
                            <div key={`${item.id}-${idx}`} className="flex justify-between gap-2">
                              <span className="font-semibold text-[#0B1E38]">
                                {isBn ? item.title : ensureEnglishText(item.title)}
                                {item.variantSummary
                                  ? ` (${getLocalizedVariantText(item.variantSummary, lang)})`
                                  : ''}{' '}
                                × {formatLocalizedNumber(item.qty, lang)}
                              </span>
                              <span className="shrink-0 font-bold tabular-nums">
                                ৳ {formatLocalizedNumber(item.price * item.qty, lang)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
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
};

