import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgePercent,
  Check,
  Copy,
  Download,
  Home,
  Link2,
  Package,
  Share2,
  TrendingUp,
  Trophy,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  AffiliateAccount,
  AffiliateWithdrawalRequest,
  AppLanguage,
  CustomerProfile,
  Product,
  StoreSettings,
} from '../types';
import {
  apiGetMyAffiliate,
  apiRegisterAffiliate,
  apiRequestAffiliateWithdrawal,
} from '../utils/apiExtended';
import { getProductPricing, normalizeBdPhone } from '../utils/helpers';
import { formatLocalizedNumber, getLocalizedProductTitle } from '../utils/localize';

interface AffiliateCenterModalProps {
  open: boolean;
  lang: AppLanguage;
  customer: CustomerProfile | null;
  customerToken: string;
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onOpenAuth: () => void;
}

type AffTab = 'home' | 'product' | 'leaderboard' | 'report' | 'account';

interface LeaderboardRow {
  memberId: string;
  customerName: string;
  ordersCount: number;
  totalEarned: number;
  clicks: number;
}

export const AffiliateCenterModal: React.FC<AffiliateCenterModalProps> = ({
  open,
  lang,
  customer,
  customerToken,
  products,
  settings,
  onClose,
  onOpenAuth,
}) => {
  const [tab, setTab] = useState<AffTab>('home');
  const [account, setAccount] = useState<AffiliateAccount | null>(null);
  const [withdrawals, setWithdrawals] = useState<AffiliateWithdrawalRequest[]>([]);
  const [affOrders, setAffOrders] = useState<
    {
      orderId: string;
      date: string;
      status: string;
      total: number;
      commissionAmount: number;
      commissionStatus: string;
    }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState(false);

  // Promote Offer view state
  const [promoteProduct, setPromoteProduct] = useState<Product | null>(null);
  const [copiedType, setCopiedType] = useState<'' | 'info' | 'link'>('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Withdrawal form
  const [wMethod, setWMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [wPhone, setWPhone] = useState('');
  const [wAmount, setWAmount] = useState('');
  const [wMsg, setWMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [wSubmitting, setWSubmitting] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [copiedAdId, setCopiedAdId] = useState<number | null>(null);

  const isBn = lang === 'bn';
  const defaultComm = Number(settings.affiliateDefaultCommission) || 10;
  const minWithdraw = Number(settings.affiliateMinWithdraw) || 200;

  const loadAffiliate = useCallback(async () => {
    if (!customerToken) return;
    setLoading(true);
    const res = await apiGetMyAffiliate(customerToken);
    if (res?.ok) {
      setAccount(res.account);
      setWithdrawals(res.withdrawals || []);
      setAffOrders(res.orders || []);
    }
    setLoading(false);
  }, [customerToken]);

  useEffect(() => {
    if (open && customerToken) {
      void loadAffiliate();
    }
  }, [open, customerToken, loadAffiliate]);

  useEffect(() => {
    if (!open || tab !== 'leaderboard') return;
    let active = true;
    setLoadingBoard(true);
    fetch('/api/affiliate/leaderboard')
      .then((r) => r.json())
      .then((data: { ok?: boolean; leaderboard?: LeaderboardRow[] }) => {
        if (active && data?.ok) setLeaderboard(data.leaderboard || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingBoard(false);
      });
    return () => {
      active = false;
    };
  }, [open, tab]);

  const activeProducts = useMemo(
    () => products.filter((p) => !p.deletedAt && p.status !== 'Inactive'),
    [products]
  );

  const getCommPercent = (p: Product) =>
    typeof p.commissionPercent === 'number' && p.commissionPercent > 0
      ? p.commissionPercent
      : defaultComm;

  const getShareLink = (p: Product) => {
    const base =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : settings.siteUrl || 'https://trustedshop.com';
    const ref = account?.memberId || 'TS';
    return `${base}/?ref=${encodeURIComponent(ref)}&product=${p.id}`;
  };

  // Draw downloadable promo card PNG on canvas
  useEffect(() => {
    if (!promoteProduct || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 640;
    const h = 420;
    canvas.width = w;
    canvas.height = h;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0B1E38');
    grad.addColorStop(1, '#1A355B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Accent bar
    ctx.fillStyle = '#F85606';
    ctx.fillRect(0, 0, w, 10);

    // Brand label
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(settings.shopName || 'Trusted Shop', 32, 54);
    ctx.fillStyle = '#FDBA74';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('VERIFIED PARTNER OFFER', 32, 78);

    const { effectivePrice, basePrice, hasDiscount } = getProductPricing(promoteProduct);
    const title = getLocalizedProductTitle(promoteProduct, 'en').slice(0, 44);

    // White info card
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(28, 108, w - 56, 232, 18);
    ctx.fill();

    // Product title
    ctx.fillStyle = '#0B1E38';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(title, 52, 165);

    // Price block
    ctx.fillStyle = '#F85606';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(`৳ ${effectivePrice}`, 52, 232);
    if (hasDiscount) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`Reg: ৳ ${basePrice}`, 52, 266);
    }

    // Promo pill
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.roundRect(52, 286, 210, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(
      promoteProduct.isFreeDelivery ? 'FREE DELIVERY OFFER' : 'FAST BD DELIVERY',
      70,
      309
    );

    // Footer referral code
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Order with code: ${account?.memberId || 'TS'}`, 32, 378);
    ctx.fillStyle = '#FB923C';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('100% Authentic • Cash on Delivery', 340, 378);
  }, [promoteProduct, account?.memberId, settings.shopName]);

  if (!open) return null;

  const handleJoin = async () => {
    if (!customerToken) {
      onClose();
      onOpenAuth();
      return;
    }
    setJoining(true);
    const res = await apiRegisterAffiliate(customerToken);
    setJoining(false);
    if (res.ok && res.account) {
      setAccount(res.account);
      setTab('product');
    }
  };

  const handleDownloadCard = () => {
    if (!canvasRef.current || !promoteProduct) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `trusted-shop-offer-${promoteProduct.id}.png`;
    a.click();
  };

  const handleCopy = async (kind: 'info' | 'link', p: Product) => {
    const { effectivePrice } = getProductPricing(p);
    const link = getShareLink(p);
    const text =
      kind === 'link'
        ? link
        : `${getLocalizedProductTitle(p, lang)}\nPrice: ৳${effectivePrice}\nOrder now: ${link}\nReferral Code: ${account?.memberId || ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(''), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyAdAndDownload = async (p: Product) => {
    const { effectivePrice, basePrice, hasDiscount } = getProductPricing(p);
    const link = getShareLink(p);
    const title = getLocalizedProductTitle(p, lang);
    const adText = isBn
      ? `🔥 ${title}\n${hasDiscount ? `আগের দাম: ৳${basePrice}\n` : ''}অফার প্রাইস: ৳${effectivePrice}\n✅ ১০০% অরিজিনাল | সারা বাংলাদেশে হোম ডেলিভারি\n👉 অর্ডার করুন: ${link}`
      : `🔥 ${title}\n${hasDiscount ? `Regular Price: ৳${basePrice}\n` : ''}Offer Price: ৳${effectivePrice}\n✅ 100% Authentic | Home Delivery across BD\n👉 Order Now: ${link}`;
    try {
      await navigator.clipboard.writeText(adText);
    } catch {
      // ignore clipboard errors
    }
    const imgUrl = p.images?.[0];
    if (imgUrl) {
      const a = document.createElement('a');
      a.href = imgUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = `trusted-shop-${p.id}.jpg`;
      a.click();
    }
    setCopiedAdId(p.id);
    window.setTimeout(() => setCopiedAdId((prev) => (prev === p.id ? null : prev)), 2200);
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setWMsg(null);
    const norm = normalizeBdPhone(wPhone);
    const amt = Math.round(Number(wAmount) || 0);
    if (!/^01\d{9}$/.test(norm)) {
      setWMsg({
        text: isBn
          ? 'সঠিক ১১ ডিজিটের বিকাশ/নগদ নম্বর দিন।'
          : 'Enter a valid 11-digit bKash/Nagad number.',
        ok: false,
      });
      return;
    }
    if (amt < minWithdraw) {
      setWMsg({
        text: isBn
          ? `সর্বনিম্ন উত্তোলন ৳${formatLocalizedNumber(minWithdraw, lang)}`
          : `Minimum withdrawal is ৳${minWithdraw}`,
        ok: false,
      });
      return;
    }
    setWSubmitting(true);
    const res = await apiRequestAffiliateWithdrawal(
      { method: wMethod, phone: norm, amount: amt },
      customerToken
    );
    setWSubmitting(false);
    if (!res.ok) {
      const msg =
        res.error === 'INSUFFICIENT_BALANCE'
          ? isBn
            ? 'পর্যাপ্ত ব্যালেন্স নেই।'
            : 'Insufficient available balance.'
          : res.error === 'BELOW_MINIMUM'
            ? isBn
              ? `সর্বনিম্ন ৳${minWithdraw} উত্তোলন করা যাবে।`
              : `Minimum withdrawal amount is ৳${minWithdraw}.`
            : isBn
              ? 'উত্তোলন রিকোয়েস্ট ব্যর্থ হয়েছে।'
              : 'Could not submit withdrawal request.';
      setWMsg({ text: msg, ok: false });
      return;
    }
    if (res.account) setAccount(res.account);
    if (res.withdrawal) setWithdrawals((prev) => [res.withdrawal!, ...prev]);
    setWAmount('');
    setWMsg({
      text: isBn
        ? 'উত্তোলন রিকোয়েস্ট জমা হয়েছে! অ্যাডমিন পেমেন্ট সম্পন্ন করবেন।'
        : 'Withdrawal request submitted! Admin will pay you shortly.',
      ok: true,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E38]/65 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[92vh] max-h-[760px] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#F8FAFC] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-[#0B1E38] to-[#153159] px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (promoteProduct ? setPromoteProduct(null) : onClose())}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-sm font-black">
                {promoteProduct
                  ? isBn
                    ? 'অফার প্রোমোট করুন'
                    : 'Promote Offer'
                  : isBn
                    ? 'মাই অ্যাফিলিয়েটস'
                    : 'My Affiliates'}
              </h2>
              {account && (
                <p className="text-[10px] font-bold text-orange-300">
                  ID: {account.memberId} • {account.status.toUpperCase()}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4">
          {!customer ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-center">
              <BadgePercent className="mb-3 h-12 w-12 text-[#F85606]" />
              <h3 className="text-base font-black text-[#0B1E38]">
                {isBn ? 'অ্যাফিলিয়েট পার্টনার হয়ে আয় করুন!' : 'Earn Commission Sharing Products!'}
              </h3>
              <p className="mt-1.5 max-w-sm text-xs text-slate-500">
                {isBn
                  ? `প্রতিটি সফল বিক্রয়ে পান ${defaultComm}% পর্যন্ত কমিশন এবং সরাসরি বিকাশ/নগদে টাকা তুলুন।`
                  : `Earn up to ${defaultComm}% commission on every delivered order and withdraw directly via bKash or Nagad.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="mt-5 cursor-pointer rounded-xl bg-[#F85606] px-6 py-3 text-xs font-black text-white shadow-md"
              >
                {isBn ? 'লগইন করে শুরু করুন' : 'Login to Join'}
              </button>
            </div>
          ) : loading ? (
            <p className="py-12 text-center text-xs font-bold text-slate-500">
              {isBn ? 'লোড হচ্ছে...' : 'Loading affiliate dashboard...'}
            </p>
          ) : !account ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F85606]">
                <BadgePercent className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-black text-[#0B1E38]">
                {isBn ? 'ট্রাস্টেড শপ অ্যাফিলিয়েট প্রোগ্রাম' : 'Trusted Shop Affiliate Program'}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {isBn
                  ? `যেকোনো পণ্য শেয়ার করুন এবং প্রতিটি ডেলিভারি হওয়া অর্ডারে পান ${defaultComm}% কমিশন। সর্বনিম্ন উত্তোলন ৳${minWithdraw}।`
                  : `Share any product link & earn ${defaultComm}% default commission when orders are delivered. Min payout ৳${minWithdraw}.`}
              </p>
              <button
                type="button"
                disabled={joining}
                onClick={handleJoin}
                className="mt-5 cursor-pointer rounded-xl bg-[#F85606] px-7 py-3 text-sm font-black text-white shadow-md transition hover:bg-[#e14b04] disabled:opacity-60"
              >
                {joining
                  ? isBn
                    ? 'একটিভেট হচ্ছে...'
                    : 'Activating...'
                  : isBn
                    ? 'ফ্রিতে অ্যাফিলিয়েট শুরু করুন'
                    : 'Activate Affiliate Account'}
              </button>
            </div>
          ) : promoteProduct ? (
            /* Promote Offer View */
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
                <canvas
                  ref={canvasRef}
                  className="mx-auto w-full max-w-md rounded-xl border border-slate-100"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-[#0B1E38]">
                      {getLocalizedProductTitle(promoteProduct, lang)}
                    </p>
                    <p className="text-[11px] font-bold text-emerald-700">
                      {isBn ? 'কমিশন:' : 'Earn'}{' '}
                      {formatLocalizedNumber(getCommPercent(promoteProduct), lang)}% (৳
                      {formatLocalizedNumber(
                        Math.round(
                          (getProductPricing(promoteProduct).effectivePrice *
                            getCommPercent(promoteProduct)) /
                            100
                        ),
                        lang
                      )}{' '}
                      / sale)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadCard}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-3.5 py-2 text-xs font-black text-white hover:bg-[#143056]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isBn ? 'কার্ড ডাউনলোড' : 'Save Image'}
                  </button>
                </div>
              </div>

              {/* Share Buttons */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="mb-3 text-xs font-black text-[#0B1E38]">
                  {isBn ? 'শেয়ার করুন ও আয় করুন' : 'Share to Earn'}
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `${getLocalizedProductTitle(promoteProduct, lang)} - Order here: ${getShareLink(promoteProduct)}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-black text-white"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                      getShareLink(promoteProduct)
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3 py-2.5 text-xs font-black text-white"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Facebook
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy('info', promoteProduct)}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-black text-[#0B1E38] hover:bg-slate-200"
                  >
                    {copiedType === 'info' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedType === 'info' ? 'Copied' : isBn ? 'তথ্য কপি' : 'Copy Info'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('link', promoteProduct)}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F85606] px-3 py-2.5 text-xs font-black text-white"
                  >
                    {copiedType === 'link' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    {copiedType === 'link' ? 'Copied' : isBn ? 'লিঙ্ক কপি' : 'Copy Link'}
                  </button>
                </div>
                <div className="mt-3 rounded-xl bg-[#F8FAFC] px-3 py-2 font-mono text-[10px] text-slate-600 break-all">
                  {getShareLink(promoteProduct)}
                </div>
              </div>
            </div>
          ) : tab === 'home' ? (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-gradient-to-br from-[#F85606] to-[#FF8A00] p-4 text-white shadow-sm">
                <p className="text-[11px] font-bold opacity-90">
                  {isBn ? 'উত্তোলনযোগ্য ব্যালেন্স' : 'Available Balance'}
                </p>
                <div className="mt-1 flex items-end justify-between gap-2">
                  <p className="text-3xl font-black tabular-nums">
                    ৳{formatLocalizedNumber(account.availableBalance, lang)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('account')}
                    className="cursor-pointer rounded-xl bg-white px-3.5 py-2 text-xs font-black text-[#F85606] shadow-xs"
                  >
                    {isBn ? 'উত্তোলন করুন' : 'Withdraw'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <p className="text-[10px] font-bold text-slate-500">
                    {isBn ? 'ক্লিক' : 'Clicks'}
                  </p>
                  <p className="mt-1 text-lg font-black text-[#0B1E38] tabular-nums">
                    {formatLocalizedNumber(account.clicks, lang)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <p className="text-[10px] font-bold text-slate-500">
                    {isBn ? 'পেন্ডিং অর্ডার' : 'Pending Orders'}
                  </p>
                  <p className="mt-1 text-lg font-black text-amber-600 tabular-nums">
                    {formatLocalizedNumber(account.pendingOrders, lang)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <p className="text-[10px] font-bold text-slate-500">
                    {isBn ? 'পেন্ডিং আয়' : 'To Earn'}
                  </p>
                  <p className="mt-1 text-lg font-black text-emerald-600 tabular-nums">
                    ৳{formatLocalizedNumber(account.pendingEarnings, lang)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#0B1E38]">
                    {isBn ? 'সেরা কমিশন পণ্যসমূহ' : 'Top Commission Products'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('product')}
                    className="cursor-pointer text-[11px] font-black text-[#F85606]"
                  >
                    {isBn ? 'সব দেখুন' : 'See All'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {activeProducts.slice(0, 4).map((p) => {
                    const { effectivePrice } = getProductPricing(p);
                    const pct = getCommPercent(p);
                    const earn = Math.round((effectivePrice * pct) / 100);
                    return (
                      <div
                        key={p.id}
                        className="overflow-hidden rounded-xl border border-slate-100 bg-[#F8FAFC] p-2"
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-lg bg-white">
                          {p.images?.[0] ? (
                            <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-2xl">
                              {p.emoji || '🎁'}
                            </div>
                          )}
                        </div>
                        <p className="mt-1.5 line-clamp-1 text-[11px] font-extrabold text-[#0B1E38]">
                          {getLocalizedProductTitle(p, lang)}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <div>
                            <div className="text-[10px] font-black text-emerald-700">
                              Comm. {pct}%
                            </div>
                            <div className="text-[11px] font-black text-[#F85606] tabular-nums">
                              +৳{earn}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPromoteProduct(p)}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F85606] text-[9px] font-black text-white shadow-xs"
                          >
                            Earn
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : tab === 'product' ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {activeProducts.map((p) => {
                const { effectivePrice } = getProductPricing(p);
                const pct = getCommPercent(p);
                const earn = Math.round((effectivePrice * pct) / 100);
                return (
                  <div
                    key={p.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xs"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#F8FAFC]">
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-2xl">
                          {p.emoji || '🎁'}
                        </div>
                      )}
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-[#0B1E38]/90 px-2 py-0.5 text-[9px] font-black text-white">
                        Comm. {pct}%
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 min-h-[28px] text-[11px] font-extrabold text-[#0B1E38]">
                      {getLocalizedProductTitle(p, lang)}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-1 pt-2">
                      <div>
                        <p className="text-[10px] font-semibold text-slate-500 tabular-nums">
                          ৳{effectivePrice}
                        </p>
                        <p className="text-xs font-black text-emerald-600 tabular-nums">
                          Earn ৳{earn}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPromoteProduct(p)}
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F85606] text-[10px] font-black text-white shadow-sm hover:bg-[#e14b04]"
                      >
                        Earn
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyAdAndDownload(p)}
                      className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#0B1E38]/15 bg-[#F8FAFC] px-2 py-1.5 text-[10px] font-extrabold text-[#0B1E38] transition hover:bg-[#0B1E38] hover:text-white"
                    >
                      {copiedAdId === p.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          <span>{isBn ? 'কপি ও ডাউনলোড হয়েছে!' : 'Copied & Downloaded!'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span className="truncate">
                            {isBn ? 'অ্যাড টেক্সট ও ছবি নিন' : 'Copy Ad Text & Download Photo'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : tab === 'leaderboard' ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0B1E38] to-[#1a3a66] p-4 text-white">
                <Trophy className="h-7 w-7 shrink-0 text-amber-400" />
                <div>
                  <h3 className="text-sm font-black">
                    {isBn ? 'এই মাসের শীর্ষ রিসেলাররা' : 'Top Resellers This Month'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {isBn ? 'বেশি শেয়ার করুন, বেশি আয় করুন!' : 'Share more products to climb the leaderboard!'}
                  </p>
                </div>
              </div>
              {loadingBoard ? (
                <p className="py-10 text-center text-xs font-bold text-slate-500">
                  {isBn ? 'লিডারবোর্ড লোড হচ্ছে...' : 'Loading leaderboard...'}
                </p>
              ) : leaderboard.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                  {isBn ? 'এখনো কোনো রিসেলার ডেটা নেই।' : 'No active resellers ranked yet.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {leaderboard.map((row, idx) => (
                    <div
                      key={row.memberId}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-black ${
                            idx === 0
                              ? 'bg-amber-400 text-[#0B1E38]'
                              : idx === 1
                                ? 'bg-slate-300 text-[#0B1E38]'
                                : idx === 2
                                  ? 'bg-amber-700/20 text-amber-900'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-black text-[#0B1E38]">{row.customerName}</p>
                          <p className="text-[10px] font-semibold text-slate-500">
                            {row.ordersCount} orders • {row.clicks} clicks
                          </p>
                        </div>
                      </div>
                      <span className="font-black text-emerald-600 tabular-nums">
                        ৳{Math.round(row.totalEarned)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === 'report' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <p className="text-[10px] font-bold text-slate-500">
                    {isBn ? 'পেন্ডিং' : 'Pending'}
                  </p>
                  <p className="text-lg font-black text-amber-600 tabular-nums">
                    {account.pendingOrders}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <p className="text-[10px] font-bold text-slate-500">
                    {isBn ? 'সফল' : 'Credited'}
                  </p>
                  <p className="text-lg font-black text-emerald-600 tabular-nums">
                    {account.creditedOrders}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <p className="text-[10px] font-bold text-slate-500">
                    {isBn ? 'রিটার্ন' : 'Returned'}
                  </p>
                  <p className="text-lg font-black text-rose-500 tabular-nums">
                    {account.returnedOrders}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                <h3 className="mb-2 text-xs font-black text-[#0B1E38]">
                  {isBn ? 'রেফার করা অর্ডারসমূহ' : 'Generated Orders'}
                </h3>
                {affOrders.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    {isBn ? 'এখনো কোনো রেফারেল অর্ডার নেই।' : 'No referred orders yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {affOrders.map((o) => (
                      <div key={o.orderId} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <div className="font-black text-[#0B1E38]">#{o.orderId}</div>
                          <div className="text-[10px] text-slate-500">
                            {o.date} • {o.status}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-black text-emerald-600 tabular-nums">
                            +৳{o.commissionAmount}
                          </div>
                          <div className="text-[10px] font-bold uppercase text-slate-400">
                            {o.commissionStatus}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* My Account & Withdraw Money */
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-black text-[#F85606]">
                      AFFILIATE PARTNER
                    </span>
                    <h3 className="mt-1.5 text-base font-black text-[#0B1E38]">
                      {account.customerName}
                    </h3>
                    <p className="text-xs font-mono font-bold text-slate-500">
                      Member ID: {account.memberId}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-500">
                      {isBn ? 'ব্যালেন্স' : 'Balance'}
                    </p>
                    <p className="text-2xl font-black text-emerald-600 tabular-nums">
                      ৳{account.availableBalance}
                    </p>
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleWithdraw}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-[#F85606]" />
                  <h3 className="text-xs font-black text-[#0B1E38]">
                    {isBn ? 'টাকা উত্তোলন করুন (Withdraw Money)' : 'Withdraw Money'}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-500">
                  {isBn
                    ? `সর্বনিম্ন উত্তোলন: ৳${minWithdraw} (বিকাশ / নগদ)`
                    : `Minimum withdrawal: ৳${minWithdraw} via bKash or Nagad`}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {(['bKash', 'Nagad'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setWMethod(m)}
                      className={`cursor-pointer rounded-xl border-2 py-2.5 text-xs font-black transition ${
                        wMethod === m
                          ? m === 'bKash'
                            ? 'border-[#E2136E] bg-pink-50 text-[#E2136E]'
                            : 'border-[#F6821F] bg-orange-50 text-[#F6821F]'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <input
                  type="tel"
                  required
                  value={wPhone}
                  onChange={(e) => setWPhone(e.target.value)}
                  placeholder={
                    isBn
                      ? `${wMethod} নম্বর (01XXXXXXXXX)`
                      : `${wMethod} Number (01XXXXXXXXX)`
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#F85606]"
                />
                <input
                  type="number"
                  required
                  min={minWithdraw}
                  value={wAmount}
                  onChange={(e) => setWAmount(e.target.value)}
                  placeholder={
                    isBn ? `পরিমাণ (সর্বনিম্ন ৳${minWithdraw})` : `Amount (Min ৳${minWithdraw})`
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#F85606]"
                />
                {wMsg && (
                  <p
                    className={`rounded-xl px-3 py-2 text-xs font-bold ${
                      wMsg.ok
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {wMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={wSubmitting}
                  className="w-full cursor-pointer rounded-xl bg-[#F85606] py-3 text-xs font-black text-white shadow-sm transition hover:bg-[#e14b04] disabled:opacity-60"
                >
                  {wSubmitting
                    ? isBn
                      ? 'জমা হচ্ছে...'
                      : 'Submitting...'
                    : isBn
                      ? 'উত্তোলন রিকোয়েস্ট পাঠান'
                      : 'Request Withdrawal'}
                </button>
              </form>

              {withdrawals.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                  <h4 className="mb-2 text-xs font-black text-[#0B1E38]">
                    {isBn ? 'উত্তোলন ইতিহাস' : 'Withdrawal History'}
                  </h4>
                  <div className="divide-y divide-slate-100">
                    {withdrawals.map((w) => (
                      <div key={w.id} className="flex items-center justify-between py-2 text-xs">
                        <div>
                          <div className="font-black text-[#0B1E38]">
                            {w.method} • {w.phone}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(w.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-black text-[#0B1E38] tabular-nums">৳{w.amount}</div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                              w.status === 'Paid'
                                ? 'bg-emerald-100 text-emerald-700'
                                : w.status === 'Rejected'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {w.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Tab Bar inside Affiliate Center */}
        {account && !promoteProduct && (
          <div className="grid grid-cols-5 border-t border-slate-200 bg-white py-2">
            {[
              { id: 'home' as const, label: isBn ? 'হোম' : 'Home', icon: <Home className="h-4 w-4" /> },
              { id: 'product' as const, label: isBn ? 'পণ্য' : 'Product', icon: <Package className="h-4 w-4" /> },
              { id: 'leaderboard' as const, label: isBn ? 'টপ' : 'Top', icon: <Trophy className="h-4 w-4" /> },
              { id: 'report' as const, label: isBn ? 'রিপোর্ট' : 'Report', icon: <TrendingUp className="h-4 w-4" /> },
              { id: 'account' as const, label: isBn ? 'অ্যাকাউন্ট' : 'Account', icon: <User className="h-4 w-4" /> },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-extrabold ${
                    active ? 'text-[#F85606]' : 'text-slate-500'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
