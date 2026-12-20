import React from 'react';
import { ArrowLeft, CheckCircle2, Eye, MapPin, MessageCircle, Smartphone, X } from 'lucide-react';
import { AppLanguage, Order } from '../types';
import { getTranslations } from '../utils/i18n';
import { ensureEnglishText, formatLocalizedNumber } from '../utils/localize';
import { PWAInstallButton } from './PWAInstallButton';

interface OrderSuccessModalProps {
  order: Order | null;
  lang?: AppLanguage;
  savedRemotely: boolean;
  whatsappUrl?: string;
  onViewOrderDetails: (order: Order) => void;
  onClose: () => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  lang = 'en',
  savedRemotely,
  whatsappUrl,
  onViewOrderDetails,
  onClose,
}) => {
  if (!order) return null;
  const t = getTranslations(lang);
  const isBn = lang === 'bn';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E38]/70 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 text-center shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38] hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.back}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-[#0B1E38] transition hover:bg-[#0B1E38] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <span className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </span>

        <h3 className="text-xl font-black text-[#0B1E38]">{t.orderPlacedTitle}</h3>
        <p className="mt-1 text-xs font-medium text-slate-500">
          {isBn
            ? `ধন্যবাদ ${order.customerName}! ${t.orderPlacedSubtitle}`
            : `Thank you ${order.customerName}! ${t.orderPlacedSubtitle}`}
        </p>

        <div className="my-4 rounded-2xl border border-[#0B1E38]/10 bg-[#F8FAFC] py-3">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            {t.orderNumber}
          </div>
          <div className="mt-0.5 font-mono text-xl font-black text-[#0B1E38]">
            #{order.orderId}
          </div>
        </div>

        <div className="space-y-1.5 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3.5 text-left text-xs text-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-500">{t.total}:</span>
            <strong className="text-base font-black text-[#F97316] tabular-nums">
              ৳ {formatLocalizedNumber(order.total, lang)}
            </strong>
          </div>
          <div className="flex items-start gap-1.5 border-t border-slate-200/70 pt-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B1E38]" />
            <span className="break-words text-slate-700">
              {[order.area, order.zone, order.city]
                .filter(Boolean)
                .map((s) => (isBn ? s : ensureEnglishText(String(s))))
                .join(', ')}
              {order.city ? ' — ' : ''}
              {isBn ? order.address : ensureEnglishText(order.address)}
            </span>
          </div>
        </div>

        <p className="mt-2.5 text-[11px] text-slate-500">
          {savedRemotely ? t.savedNotice : t.offlineNotice}
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => onViewOrderDetails(order)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0B1E38] px-4 py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#10294b]"
          >
            <Eye className="h-4 w-4 text-[#F97316]" />
            <span>{t.viewOrderDetails}</span>
          </button>

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25d366] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#1ebe5d]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>{t.sendViaWhatsApp}</span>
            </a>
          ) : null}

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-orange-200 bg-orange-50/70 p-3 text-left">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1E38] text-[#F97316]">
                <Smartphone className="h-4.5 w-4.5" />
              </span>
              <p className="text-[11px] font-bold leading-snug text-[#0B1E38]">
                {isBn
                  ? 'যেকোনো সময় অর্ডার ট্র্যাক করতে আমাদের অ্যাপ সেভ করুন!'
                  : 'Save our app to track your order anytime'}
              </p>
            </div>
            <div className="shrink-0">
              <PWAInstallButton variant="compact" lang={lang} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-50"
          >
            {t.continueShopping}
          </button>
        </div>
      </div>
    </div>
  );
};

