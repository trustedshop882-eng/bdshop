import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AppLanguage } from '../types';

interface PWAInstallButtonProps {
  variant?: 'header' | 'footer' | 'compact' | 'admin';
  lang?: AppLanguage;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'footer',
  lang = 'en',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  // In Header, only show when native prompt or iOS Safari is available to keep navbar clean
  if (variant === 'header' && !isInstallable && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  const isBn = lang === 'bn';

  const buttonClass =
    variant === 'header'
      ? 'inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-400/60 bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-500 sm:text-sm'
      : variant === 'admin'
        ? 'inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-300/60 bg-emerald-50 px-2 py-1 text-[11px] font-extrabold text-emerald-700 transition hover:bg-emerald-600 hover:text-white'
        : variant === 'compact'
          ? 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#F97316] px-3 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#ea580c]'
          : 'inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#F97316] bg-[#F97316] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#ea580c]';

  const buttonLabel =
    variant === 'header'
      ? isBn
        ? 'ইনস্টল'
        : 'Install'
      : variant === 'admin'
        ? 'Admin App'
        : variant === 'compact'
          ? isBn
            ? 'ডাউনলোড অ্যাপ'
            : 'Download App'
          : isBn
            ? 'অ্যাপ ইনস্টল করুন'
            : 'Download App';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        <Download className={variant === 'admin' ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
        <span>{buttonLabel}</span>
      </button>

      {showGuideModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 text-left"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-[#F97316]" />
                <h3 className="text-base font-bold text-[#0B1E38]">
                  {isIOS
                    ? isBn
                      ? 'iPhone / Safari-তে অ্যাপ ইনস্টল'
                      : 'Install on iPhone / Safari'
                    : isBn
                      ? 'অ্যাপ ইনস্টল নির্দেশিকা'
                      : 'Install App Instructions'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
                className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              isBn ? (
                <ol className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                  <li>
                    ১. Safari ব্রাউজারের নিচে বা উপরে থাকা{' '}
                    <strong className="inline-flex items-center gap-1 text-slate-900">
                      <Share className="inline h-3.5 w-3.5 text-blue-600" /> Share
                    </strong>{' '}
                    বাটনে ট্যাপ করুন।
                  </li>
                  <li>
                    ২. নিচের দিকে স্ক্রল করে{' '}
                    <strong className="text-slate-900">&quot;Add to Home Screen&quot;</strong> সিলেক্ট করুন।
                  </li>
                  <li>
                    ৩. ডানপাশে উপরে <strong className="text-slate-900">&quot;Add&quot;</strong> চাপলেই
                    আপনার হোম স্ক্রিনে <strong>ট্রাস্টেড শপ</strong> অ্যাপ যুক্ত হয়ে যাবে।
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                  <li>
                    1. Tap the{' '}
                    <strong className="inline-flex items-center gap-1 text-slate-900">
                      <Share className="inline h-3.5 w-3.5 text-blue-600" /> Share
                    </strong>{' '}
                    button in Safari.
                  </li>
                  <li>
                    2. Scroll down and select{' '}
                    <strong className="text-slate-900">&quot;Add to Home Screen&quot;</strong>.
                  </li>
                  <li>
                    3. Tap <strong className="text-slate-900">&quot;Add&quot;</strong> in the top right
                    to install <strong>Trusted Shop</strong> on your home screen.
                  </li>
                </ol>
              )
            ) : isBn ? (
              <ol className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                <li>
                  ১. Android Chrome বা Edge ব্রাউজারে ওয়েবসাইটটি খুলুন (উপরের{' '}
                  <strong className="text-slate-900">⋮</strong> মেনু)।
                </li>
                <li>
                  ২. <strong className="text-slate-900">&quot;Install app&quot;</strong> বা{' '}
                  <strong className="text-slate-900">&quot;Add to Home screen&quot;</strong> অপশনে
                  ট্যাপ করুন।
                </li>
                <li>
                  ৩. কনফার্ম করলেই আপনার ফোনের হোম স্ক্রিনে <strong>ট্রাস্টেড শপ</strong> ইনস্টল হয়ে
                  যাবে।
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                <li>
                  1. Open this site in Android Chrome or Edge (tap the{' '}
                  <strong className="text-slate-900">⋮</strong> menu).
                </li>
                <li>
                  2. Select <strong className="text-slate-900">&quot;Install app&quot;</strong> or{' '}
                  <strong className="text-slate-900">&quot;Add to Home screen&quot;</strong>.
                </li>
                <li>
                  3. Confirm to add <strong>Trusted Shop</strong> to your home screen.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 w-full cursor-pointer rounded-xl bg-[#0B1E38] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#132d52]"
            >
              {isBn ? 'বুঝেছি, ঠিক আছে' : 'Got it'}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};

