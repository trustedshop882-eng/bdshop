import React from 'react';
import { Lock, MapPin, PackageCheck, Phone, ShieldCheck, Truck, Unlock, User } from 'lucide-react';
import { AppLanguage, CustomerProfile, StoreSettings } from '../types';
import { resolveSiteUrl, sanitizeHttpUrl } from '../utils/helpers';
import { getTranslations } from '../utils/i18n';
import { formatLocalizedNumber, getLocalizedSettingText } from '../utils/localize';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  settings: StoreSettings;
  lang: AppLanguage;
  customer: CustomerProfile | null;
  isAdminLoggedIn: boolean;
  onAdminClick: () => void;
  onAccountClick: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  lang,
  customer,
  isAdminLoggedIn,
  onAdminClick,
  onAccountClick,
}) => {
  const t = getTranslations(lang);
  const siteUrl = resolveSiteUrl(settings);
  const qrSrc = settings.qrImage
    ? settings.qrImage
    : siteUrl
      ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=${encodeURIComponent(siteUrl)}`
      : '';

  const freeThreshold = Math.max(0, Math.round(Number(settings.freeDeliveryMinAmount) || 1000));
  const localizedThreshold = formatLocalizedNumber(freeThreshold, lang);
  const rawAddress = getLocalizedSettingText(settings, 'shopAddress', lang).trim();
  const localizedAddress =
    !rawAddress || rawAddress === 'ঢাকা, বাংলাদেশ' || rawAddress === 'Dhaka, Bangladesh'
      ? 'Trusted Shop, Oxygen, Chattogram'
      : rawAddress;
  const localizedFooterText = getLocalizedSettingText(settings, 'footerText', lang);
  const displayPhone = settings.waNumber
    ? formatLocalizedNumber(settings.waNumber, lang)
    : settings.merchantNumber
      ? formatLocalizedNumber(settings.merchantNumber, lang)
      : '';
  const facebookUrl = sanitizeHttpUrl(settings.facebookUrl);
  const youtubeUrl = sanitizeHttpUrl(settings.youtubeUrl);

  return (
    <footer className="mt-12 bg-[#0B1E38] px-4 py-10 text-slate-200">
      <div className="mx-auto max-w-[1200px]">
        {/* Trust Highlights */}
        <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xs font-extrabold text-white">{t.trustAuthenticTitle}</h3>
              <p className="mt-0.5 text-[11px] text-slate-300">{t.trustAuthenticDesc}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <PackageCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xs font-extrabold text-white">{t.trustPackagingTitle}</h3>
              <p className="mt-0.5 text-[11px] text-slate-300">{t.trustPackagingDesc}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <Truck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xs font-extrabold text-white">{t.trustDeliveryTitle}</h3>
              <p className="mt-0.5 text-[11px] text-slate-300">{t.trustDeliveryDesc}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 text-center">
          {settings.footerImage ? (
            <img
              src={settings.footerImage}
              alt="Footer Banner"
              referrerPolicy="no-referrer"
              className="max-h-32 max-w-full rounded-xl object-contain"
            />
          ) : null}

          <div className="max-w-xl">
            <div className="text-lg font-black tracking-tight">
              <span className="text-white">{lang === 'bn' ? 'ট্রাস্টেড' : 'Trusted'}</span>{' '}
              <span className="text-[#F97316]">{lang === 'bn' ? 'শপ' : 'Shop'}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {lang === 'bn'
                ? `ট্রাস্টেড শপে আপনাকে স্বাগতম! ${localizedThreshold} টাকার উপরে ক্রয় করলে পাচ্ছেন সারা বাংলাদেশে ফ্রি ডেলিভারি সুবিধা।`
                : `Welcome to Trusted Shop! Orders over ৳${localizedThreshold} qualify for free delivery all over Bangladesh.`}
            </p>

            {(localizedAddress || displayPhone) && (
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                {localizedAddress && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#F97316]" />
                    {localizedAddress}
                  </span>
                )}
                {displayPhone && (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="h-3.5 w-3.5 text-[#F97316]" />
                    {displayPhone}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onAccountClick}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#ea580c]"
            >
              <User className="h-4 w-4" />
              <span>{customer ? `${t.accountBtn}: ${customer.name}` : t.loginCreateAccount}</span>
            </button>
            <PWAInstallButton variant="footer" lang={lang} />
          </div>

          {/* Follow Us Section (Facebook & YouTube) */}
          <div className="mt-1 flex flex-col items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
              {t.followUs}
            </span>
            <div className="flex items-center gap-2.5">
              <a
                href={facebookUrl || 'https://www.facebook.com'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow us on Facebook"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white" aria-hidden="true">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
                </svg>
                <span>Facebook</span>
              </a>
              <a
                href={youtubeUrl || 'https://www.youtube.com'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Subscribe on YouTube"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF0000] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white" aria-hidden="true">
                  <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                </svg>
                <span>YouTube</span>
              </a>
            </div>
          </div>

          {qrSrc ? (
            <div className="inline-flex flex-col items-center rounded-2xl bg-white p-2.5 text-[#0B1E38] shadow-md">
              <img
                src={qrSrc}
                alt="Website QR Code"
                referrerPolicy="no-referrer"
                className="h-22 w-22 object-contain"
              />
              <span className="mt-1 text-[10px] font-extrabold text-[#0B1E38]">
                {t.scanToVisit}
              </span>
            </div>
          ) : null}

          <div className="relative flex w-full items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-400">
            {/* Secret Left Red Circular Dot Button */}
            <button
              type="button"
              onClick={onAdminClick}
              aria-label="System indicator"
              title=""
              className="group -ml-2 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full p-2 transition active:scale-90 focus:outline-none"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-red-600 shadow-xs transition duration-200 group-hover:scale-125 group-active:scale-95" />
            </button>

            {/* Copyright & Store Attribution */}
            <p className="px-2 text-center text-xs text-slate-400">{localizedFooterText}</p>

            {/* Secret Right Red Circular Dot Button */}
            <button
              type="button"
              onClick={onAdminClick}
              aria-label="System status"
              title=""
              className="group -mr-2 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full p-2 transition active:scale-90 focus:outline-none"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-red-600 shadow-xs transition duration-200 group-hover:scale-125 group-active:scale-95" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

