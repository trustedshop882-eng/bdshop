import React, { useEffect, useRef, useState } from 'react';
import { Globe, Menu, Search, ShoppingCart, User, X } from 'lucide-react';
import { AppLanguage, CustomerProfile, StoreSettings } from '../types';
import { getTranslations } from '../utils/i18n';
import { formatLocalizedNumber } from '../utils/localize';

interface HeaderProps {
  settings: StoreSettings;
  cartCount: number;
  lang: AppLanguage;
  searchQuery: string;
  customer: CustomerProfile | null;
  onSearchChange: (val: string) => void;
  onLanguageChange: (lang: AppLanguage) => void;
  onToggleCart: () => void;
  onVerifyClick: () => void;
  onHomeClick: () => void;
  onOpenDrawer: () => void;
  onAccountClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  cartCount,
  lang,
  searchQuery,
  customer,
  onSearchChange,
  onLanguageChange,
  onToggleCart,
  onVerifyClick,
  onHomeClick,
  onOpenDrawer,
  onAccountClick,
}) => {
  const t = getTranslations(lang);
  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const rawName = (settings.shopName || 'Trusted Shop').trim();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      {/* Row 1: Hamburger + Brand + Quick Icons */}
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-3 py-2 sm:px-5 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {/* Top-left Pickaboo-style hamburger button */}
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label={t.menu}
            title={t.menu}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-[#0B1E38] transition hover:border-[#0B1E38] hover:bg-[#0B1E38] hover:text-white"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Circular Logo Icon Only */}
          <button
            type="button"
            onClick={onHomeClick}
            aria-label={rawName}
            title={rawName}
            className="flex shrink-0 cursor-pointer items-center whitespace-nowrap"
          >
            {settings.shopLogo ? (
              <img
                src={settings.shopLogo}
                alt={rawName}
                referrerPolicy="no-referrer"
                className="h-9 w-9 shrink-0 rounded-full border border-slate-200 bg-white object-cover p-0.5 shadow-xs"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0B1E38] to-[#1e3a5f] text-white shadow-xs">
                <ShoppingCart className="h-4 w-4 text-[#F85606]" />
              </span>
            )}
          </button>
        </div>

        {/* Desktop Inline Search Bar */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="mx-3 hidden max-w-lg flex-1 items-center overflow-hidden rounded-full border-2 border-[#F85606] bg-white pl-3.5 pr-1 py-0.5 shadow-xs md:flex"
        >
          <Search className="h-4 w-4 shrink-0 text-[#F85606]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent px-2 py-1 text-sm font-medium text-[#0B1E38] outline-none placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t.clear}
              className="mr-1.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300"
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="submit"
            className="shrink-0 cursor-pointer rounded-full bg-[#F85606] px-4 py-1.5 text-xs font-black text-white transition hover:bg-[#e04a00]"
          >
            {lang === 'bn' ? 'খুঁজুন' : 'Search'}
          </button>
        </form>

        {/* Right Action Buttons */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Customer Account Button (Desktop) */}
          <button
            type="button"
            onClick={onAccountClick}
            aria-label={t.accountBtn}
            title={customer ? customer.name : t.loginCreateAccount}
            className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-extrabold text-[#0B1E38] transition hover:border-[#0B1E38] sm:flex"
          >
            <User className="h-3.5 w-3.5 text-[#F97316]" />
            <span className="max-w-[90px] truncate">
              {customer ? customer.name.split(' ')[0] : t.login}
            </span>
          </button>

          {/* 3D-Style Order Tracking Button + Compact Track Pill */}
          <button
            type="button"
            onClick={onVerifyClick}
            aria-label={t.verifyYourself}
            title={t.verifyYourself}
            className="group relative flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 text-[#0B1E38] shadow-xs transition hover:border-[#F97316] hover:bg-orange-100/80 active:scale-95 sm:gap-1.5 sm:px-2.5"
          >
            <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
              <svg viewBox="0 0 32 32" className="h-6 w-6 drop-shadow-xs" aria-hidden="true">
                <defs>
                  <linearGradient id="tsBoxFront" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                  <linearGradient id="tsBoxSide" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>
                  <linearGradient id="tsBoxTop" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                  <linearGradient id="tsPinGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF5722" />
                    <stop offset="100%" stopColor="#DC2626" />
                  </linearGradient>
                </defs>
                {/* 3D Parcel Cube */}
                <polygon points="4,13 13,8 22,13 13,18" fill="url(#tsBoxTop)" stroke="#92400E" strokeWidth="0.7" strokeLinejoin="round" />
                <polygon points="4,13 13,18 13,27 4,22" fill="url(#tsBoxFront)" stroke="#92400E" strokeWidth="0.7" strokeLinejoin="round" />
                <polygon points="13,18 22,13 22,22 13,27" fill="url(#tsBoxSide)" stroke="#92400E" strokeWidth="0.7" strokeLinejoin="round" />
                {/* Tape highlight */}
                <polygon points="10.5,9.4 15.5,12.2 15.5,16.5 13,18 8,15.2 8,10.8" fill="#FEF3C7" opacity="0.85" />
                {/* Glossy GPS Location Pin */}
                <path
                  d="M22.5 3.5c-3.1 0-5.6 2.4-5.6 5.4 0 3.9 5.6 9.8 5.6 9.8s5.6-5.9 5.6-9.8c0-3-2.5-5.4-5.6-5.4z"
                  fill="url(#tsPinGrad)"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
                <circle cx="22.5" cy="8.8" r="2.1" fill="#FFFFFF" />
                <ellipse cx="20.8" cy="6.4" rx="1.1" ry="0.6" fill="#FFFFFF" opacity="0.6" transform="rotate(-30 20.8 6.4)" />
              </svg>
              {/* Subtle Live Pulse Dot */}
              <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full border border-white bg-[#F97316]" />
              </span>
            </span>
            <span className="text-[11px] font-black tracking-tight text-[#0B1E38] sm:text-xs">
              Track
            </span>
          </button>

          {/* Cart Button with Live Red Counter */}
          <button
            type="button"
            onClick={onToggleCart}
            aria-label={t.cart}
            title={t.cart}
            className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-[#F8FAFC] text-[#0B1E38] transition hover:border-[#0B1E38]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white shadow-xs tabular-nums">
              {formatLocalizedNumber(cartCount, lang)}
            </span>
          </button>

          {/* Language Toggle Globe Dropdown */}
          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-label={t.language}
              title={t.language}
              className={`flex h-9 cursor-pointer items-center gap-1 rounded-full border px-2 text-[11px] font-black transition sm:px-2.5 ${
                langOpen
                  ? 'border-[#0B1E38] bg-[#0B1E38] text-white'
                  : 'border-slate-200 bg-[#F8FAFC] text-[#0B1E38] hover:border-[#0B1E38]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'বাং' : 'EN'}</span>
            </button>

            {langOpen && (
              <div className="absolute right-0 top-11 z-50 w-36 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    onLanguageChange('en');
                    setLangOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                    lang === 'en' ? 'bg-[#0B1E38] text-white' : 'text-[#0B1E38] hover:bg-slate-100'
                  }`}
                >
                  <span>English</span>
                  {lang === 'en' && <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLanguageChange('bn');
                    setLangOpen(false);
                  }}
                  className={`mt-0.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                    lang === 'bn' ? 'bg-[#0B1E38] text-white' : 'text-[#0B1E38] hover:bg-slate-100'
                  }`}
                >
                  <span>বাংলা</span>
                  {lang === 'bn' && <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Full-Width Search Bar (Daraz-style orange border + solid Search button) */}
      <div className="border-t border-slate-100 bg-white px-3 py-2 md:hidden">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex items-center overflow-hidden rounded-full border-2 border-[#F85606] bg-white pl-3 pr-1 py-0.5 shadow-xs"
        >
          <Search className="h-4 w-4 shrink-0 text-[#F85606]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent px-2 py-1 text-[13px] font-medium text-[#0B1E38] outline-none placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t.clear}
              className="mr-1.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-200 text-slate-600"
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="submit"
            className="shrink-0 cursor-pointer rounded-full bg-[#F85606] px-3.5 py-1.5 text-[11px] font-black text-white transition hover:bg-[#e04a00]"
          >
            {lang === 'bn' ? 'খুঁজুন' : 'Search'}
          </button>
        </form>
      </div>
    </header>
  );
};
