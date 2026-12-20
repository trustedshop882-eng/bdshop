import React, { useState } from 'react';
import { Gift, Truck, X } from 'lucide-react';
import { AppLanguage } from '../types';
import { formatLocalizedNumber } from '../utils/localize';

interface WelcomeOfferWidgetProps {
  freeDeliveryMinAmount: number;
  lang?: AppLanguage;
}

const DISMISS_SESSION_KEY = 'ts_welcome_offer_dismissed';

export const WelcomeOfferWidget: React.FC<WelcomeOfferWidgetProps> = ({
  freeDeliveryMinAmount,
  lang = 'en',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const amount = Math.max(0, Math.round(Number(freeDeliveryMinAmount) || 1000));
  const localizedAmount = formatLocalizedNumber(amount, lang);
  const isBn = lang === 'bn';

  if (isDismissed) return null;

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(false);
    setIsDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="fixed bottom-[140px] right-3.5 z-40 flex flex-col items-end gap-2.5 sm:right-5 md:bottom-[76px]">
      {isOpen && (
        <div
          role="dialog"
          aria-label={isBn ? 'ফ্রি ডেলিভারি অফার' : 'Free delivery welcome offer'}
          className="relative w-[300px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#0B1E38]/10 bg-white shadow-2xl shadow-[#0B1E38]/15"
        >
          <div className="flex items-center justify-between bg-[#0B1E38] px-4 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F97316] text-white">
                <Truck className="h-4 w-4" />
              </span>
              <span className="text-xs font-extrabold tracking-wide">
                {isBn ? 'ফ্রি ডেলিভারি অফার' : 'Free Delivery Offer'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close offer'}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="p-4">
            <p className="text-[13px] font-semibold leading-relaxed text-[#0B1E38]">
              {isBn ? (
                <>
                  ট্রাস্টেড শপে আপনাকে স্বাগতম! আমাদের এখানে পাচ্ছেন আপনার গৃহস্থলীর প্রয়োজনীয় পণ্য একদম আকর্ষণীয় মূল্যে।{' '}
                  <span className="font-black text-[#F97316] tabular-nums">{localizedAmount}</span> টাকার উপরে ক্রয় করলে পাচ্ছেন সারা বাংলাদেশে ফ্রি ডেলিভারি ব্যবস্থা!
                </>
              ) : (
                <>
                  Welcome to Trusted Shop! Shop everyday essentials at great prices. Orders over{' '}
                  <span className="font-black text-[#F97316] tabular-nums">৳{localizedAmount}</span>{' '}
                  enjoy free delivery across Bangladesh!
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="mt-3 w-full cursor-pointer rounded-xl bg-[#F97316] px-3 py-2 text-xs font-extrabold text-white transition hover:bg-[#ea580c]"
            >
              {isBn ? 'ঠিক আছে, শপিং শুরু করি' : 'Start Shopping'}
            </button>
          </div>
        </div>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-label={isBn ? 'ফ্রি ডেলিভারি অফার দেখুন' : 'Open free delivery welcome offer'}
          className="group relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#0B1E38] text-white shadow-lg shadow-[#0B1E38]/25 transition hover:scale-105 hover:bg-[#10294b]"
        >
          {!isOpen && (
            <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-[#F97316]/25" />
          )}
          <Gift className="relative h-5 w-5 text-[#F97316] transition group-hover:scale-110" />
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isBn ? 'অফার বাটন লুকান' : 'Dismiss offer button'}
          title={isBn ? 'বন্ধ করুন' : 'Hide for this session'}
          className="absolute -top-1.5 -right-1.5 z-10 flex h-4.5 w-4.5 cursor-pointer items-center justify-center rounded-full border border-white bg-slate-800 text-white shadow-xs transition hover:scale-110 hover:bg-rose-600"
        >
          <X className="h-2.5 w-2.5 stroke-[3]" />
        </button>
      </div>
    </div>
  );
};

