import React from 'react';
import {
  ChevronRight,
  Cpu,
  Glasses,
  Heart,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageCircle,
  Package,
  PencilRuler,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  User,
  Wallet,
  Watch,
  X,
} from 'lucide-react';
import { AppLanguage, CustomerProfile, StoreSettings } from '../types';
import { getTranslations } from '../utils/i18n';
import { normalizeWhatsAppNumber } from '../utils/helpers';
import { getLocalizedCategory } from '../utils/localize';

export type CustomerAccountTab = 'profile' | 'dashboard' | 'orders' | 'wishlist';

export function getCategoryIcon(categoryName: string): React.ReactNode {
  const s = String(categoryName || '').toLowerCase();
  if (s.includes('মোবাইল') || s.includes('mobile') || s.includes('phone')) return <Smartphone className="h-4 w-4" />;
  if (s.includes('ইলেকট্রনিক্স') || s.includes('electronic') || s.includes('gadget')) return <Cpu className="h-4 w-4" />;
  if (s.includes('ফ্যাশন') || s.includes('fashion') || s.includes('watch') || s.includes('shoe')) return <Watch className="h-4 w-4" />;
  if (s.includes('পোশাক') || s.includes('cloth') || s.includes('apparel') || s.includes('shirt')) return <Shirt className="h-4 w-4" />;
  if (s.includes('হোম') || s.includes('home') || s.includes('decor')) return <Home className="h-4 w-4" />;
  if (s.includes('চশমা') || s.includes('glass') || s.includes('sun')) return <Glasses className="h-4 w-4" />;
  if (s.includes('মানিব্যাগ') || s.includes('wallet') || s.includes('bag')) return <Wallet className="h-4 w-4" />;
  if (s.includes('পার্সোনাল') || s.includes('personal') || s.includes('care')) return <Sparkles className="h-4 w-4" />;
  if (s.includes('অফিস') || s.includes('office') || s.includes('stationery')) return <PencilRuler className="h-4 w-4" />;
  if (s.includes('বেল্ট') || s.includes('belt')) return <Tag className="h-4 w-4" />;
  return <ShoppingBag className="h-4 w-4" />;
}

interface CustomerDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: AppLanguage;
  settings: StoreSettings;
  categories: string[];
  activeCategory: string;
  customer: CustomerProfile | null;
  onSelectCategory: (cat: string) => void;
  onOpenAccountTab: (tab: CustomerAccountTab) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const CustomerDrawer: React.FC<CustomerDrawerProps> = ({
  open,
  onClose,
  lang,
  settings,
  categories,
  activeCategory,
  customer,
  onSelectCategory,
  onOpenAccountTab,
  onOpenAuth,
  onLogout,
}) => {
  if (!open) return null;
  const t = getTranslations(lang);
  const waDigits = normalizeWhatsAppNumber(settings.waNumber);
  const contactHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        lang === 'bn'
          ? `আসসালামু আলাইকুম, ${settings.shopName} সম্পর্কে জানতে চাই।`
          : `Hello, I need assistance with ${settings.shopName}.`
      )}`
    : '#';

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-[#0B1E38]/55 backdrop-blur-[1px]"
      />

      {/* Slide-out panel */}
      <aside
        className="animate-drawer-in relative z-10 flex h-full w-[82%] max-w-[330px] flex-col bg-white shadow-2xl"
        aria-label={t.menu}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#0B1E38] px-4 py-4 text-white">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-white font-black shadow-xs">
              {customer ? customer.name.charAt(0).toUpperCase() : <User className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-black leading-tight">
                {customer ? `${t.welcomePrefix} ${customer.name}` : t.welcomeGuest}
              </p>
              <p className="truncate text-[11px] font-medium text-slate-300">
                {customer ? customer.phone || customer.email || '' : settings.shopName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          {/* Categories section */}
          <p className="px-2 pb-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
            {t.categoriesMenu}
          </p>
          <div className="space-y-0">
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                onClose();
              }}
              className={`mb-2 flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-extrabold transition active:scale-[0.98] ${
                activeCategory === 'all'
                  ? 'border-[#0B1E38] bg-[#0B1E38] text-white shadow-xs'
                  : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#0B1E38] hover:border-[#CBD5E1] hover:bg-slate-200/70'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    activeCategory === 'all'
                      ? 'bg-[#F97316] text-white'
                      : 'bg-white text-[#0B1E38] shadow-xs ring-1 ring-slate-200/80'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <span>{t.allCategories}</span>
              </span>
              <ChevronRight className={`h-4 w-4 ${activeCategory === 'all' ? 'text-[#F97316]' : 'text-slate-400'}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('__free_delivery__');
                onClose();
              }}
              className={`mb-2 flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-extrabold transition active:scale-[0.98] ${
                activeCategory === '__free_delivery__'
                  ? 'border-emerald-700 bg-emerald-600 text-white shadow-xs'
                  : 'border-emerald-200 bg-emerald-50/90 text-emerald-800 hover:bg-emerald-100/80'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    activeCategory === '__free_delivery__'
                      ? 'bg-white text-emerald-700'
                      : 'bg-emerald-600 text-white shadow-xs'
                  }`}
                >
                  <Tag className="h-4 w-4" />
                </span>
                <span>{lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}</span>
              </span>
              <ChevronRight className={`h-4 w-4 ${activeCategory === '__free_delivery__' ? 'text-white' : 'text-emerald-600'}`} />
            </button>
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat);
                    onClose();
                  }}
                  className={`mb-2 flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-extrabold transition active:scale-[0.98] ${
                    isActive
                      ? 'border-[#0B1E38] bg-[#0B1E38] text-white shadow-xs'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0B1E38] hover:border-[#CBD5E1] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isActive
                          ? 'bg-[#F97316] text-white'
                          : 'bg-orange-50 text-[#0B1E38] ring-1 ring-orange-200/60'
                      }`}
                    >
                      {getCategoryIcon(cat)}
                    </span>
                    <span className="truncate">{getLocalizedCategory(cat, lang)}</span>
                  </span>
                  <ChevronRight className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#F97316]' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>

          {/* Account section */}
          <p className="mt-4 px-2 pb-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
            {t.accountSection}
          </p>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white">
            {[
              { id: 'profile' as const, label: t.profile, icon: <User className="h-4 w-4 text-[#0B1E38]" /> },
              {
                id: 'dashboard' as const,
                label: t.dashboard,
                icon: <LayoutDashboard className="h-4 w-4 text-[#0B1E38]" />,
              },
              { id: 'orders' as const, label: t.myOrders, icon: <Package className="h-4 w-4 text-[#F97316]" /> },
              { id: 'wishlist' as const, label: t.myWishlist, icon: <Heart className="h-4 w-4 text-rose-500" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  if (customer) {
                    onOpenAccountTab(item.id);
                  } else {
                    onOpenAuth();
                  }
                }}
                className="flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-50"
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </div>

          {/* Others section */}
          <p className="mt-4 px-2 pb-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
            {t.othersSection}
          </p>
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
            <a
              href={contactHref}
              target={waDigits ? '_blank' : undefined}
              rel={waDigits ? 'noopener noreferrer' : undefined}
              onClick={onClose}
              className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-50"
            >
              <span className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                {t.contactUs}
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </a>
          </div>
        </div>

        {/* Bottom sticky button */}
        <div className="border-t border-slate-100 bg-white p-3">
          {customer ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B1E38] py-3 text-xs font-black text-white shadow-sm transition hover:bg-[#122b4f]"
            >
              <LogOut className="h-4 w-4 text-[#F97316]" />
              {t.logout}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B1E38] py-3 text-xs font-black text-white shadow-sm transition hover:bg-[#122b4f]"
            >
              <LogIn className="h-4 w-4 text-[#F97316]" />
              {t.loginCreateAccount}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};
