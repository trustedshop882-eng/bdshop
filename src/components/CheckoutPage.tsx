import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  CartItem,
  CustomerAddress,
  CustomerProfile,
  DeliveryMethod,
  Order,
  PaymentMethod,
  Product,
  StoreSettings,
  Voucher,
} from '../types';
import {
  BD_DIVISIONS,
  getAreasForThana,
  getThanasForDivision,
  isInsideCityDelivery,
} from '../data/bdLocations';
import {
  apiCaptureLead,
  calculatePostOfficeDeliveryCharge,
  calculateWeightBasedDeliveryCharge,
  evaluateFreeDelivery,
  getOrCreateVisitorId,
  localISO,
  normalizeBdPhone,
  sanitizeHttpUrl,
  toEnDigits,
} from '../utils/helpers';
import { getStoredAffiliateRef, setStoredAffiliateRef } from '../utils/apiExtended';
import { getTranslations } from '../utils/i18n';
import {
  ensureEnglishText,
  formatLocalizedNumber,
  getLocalizedProductTitle,
  getLocalizedSettingText,
  getLocalizedVariantText,
} from '../utils/localize';

interface CheckoutPageProps {
  cart: CartItem[];
  products: Product[];
  settings: StoreSettings;
  vouchers: Voucher[];
  lang: AppLanguage;
  customer?: CustomerProfile | null;
  selectedCartKeys?: string[];
  onUpdateCartQty?: (cartKey: string, delta: number) => void;
  onOpenAddressBook?: () => void;
  onEditCart: () => void;
  onBackHome: () => void;
  onPlaceOrder: (order: Order) => Promise<void>;
}

function getEstimatedDeliveryWindow(isInside: boolean, isBn: boolean): string {
  const now = new Date();
  const minDays = isInside ? 1 : 3;
  const maxDays = isInside ? 2 : 5;
  const d1 = new Date(now.getTime() + minDays * 86400000);
  const d2 = new Date(now.getTime() + maxDays * 86400000);
  const fmt = (d: Date) =>
    d.toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' });
  return `${fmt(d1)} - ${fmt(d2)}`;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  cart,
  products,
  settings,
  vouchers,
  lang,
  customer,
  selectedCartKeys,
  onUpdateCartQty,
  onOpenAddressBook,
  onEditCart,
  onBackHome,
  onPlaceOrder,
}) => {
  const t = getTranslations(lang);
  const isBn = lang === 'bn';

  const savedAddresses = useMemo(() => customer?.addresses || [], [customer?.addresses]);
  const defaultSavedAddr: CustomerAddress | undefined = useMemo(
    () => savedAddresses.find((a) => a.isDefault) || savedAddresses[0],
    [savedAddresses]
  );

  const [fullName, setFullName] = useState(defaultSavedAddr?.fullName || customer?.name || '');
  const [phone, setPhone] = useState(defaultSavedAddr?.phone || customer?.phone || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [addressLabel, setAddressLabel] = useState<'HOME' | 'OFFICE' | 'OTHER'>(
    defaultSavedAddr?.label || 'HOME'
  );
  const [city, setCity] = useState(defaultSavedAddr?.city || 'Chattogram');
  const [zone, setZone] = useState(() => {
    const initialCity = defaultSavedAddr?.city || 'Chattogram';
    return defaultSavedAddr?.zone || getThanasForDivision(initialCity)[0] || '';
  });
  const [area, setArea] = useState(() => {
    const initialCity = defaultSavedAddr?.city || 'Chattogram';
    const initialZone = defaultSavedAddr?.zone || getThanasForDivision(initialCity)[0] || '';
    return defaultSavedAddr?.area || getAreasForThana(initialCity, initialZone)[0] || '';
  });
  const [address, setAddress] = useState(defaultSavedAddr?.address || '');
  const [editingAddress, setEditingAddress] = useState(() => !defaultSavedAddr?.address);
  const [showAddressPicker, setShowAddressPicker] = useState(false);

  const [selectedDeliveryOption, setSelectedDeliveryOption] = useState<'courier' | 'postoffice'>('courier');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [copiedMerchant, setCopiedMerchant] = useState(false);

  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [affiliateCode, setAffiliateCode] = useState(() => getStoredAffiliateRef());
  const [voucherMsg, setVoucherMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [fbClicked, setFbClicked] = useState(false);
  const [ytClicked, setYtClicked] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync default address when customer logs in or updates address book
  useEffect(() => {
    if (defaultSavedAddr && !address.trim()) {
      setFullName(defaultSavedAddr.fullName || customer?.name || '');
      setPhone(defaultSavedAddr.phone || customer?.phone || '');
      setAddressLabel(defaultSavedAddr.label || 'HOME');
      setCity(defaultSavedAddr.city || 'Chattogram');
      setZone(defaultSavedAddr.zone || getThanasForDivision(defaultSavedAddr.city || 'Chattogram')[0] || '');
      setArea(defaultSavedAddr.area || '');
      setAddress(defaultSavedAddr.address || '');
      setEditingAddress(false);
    } else if (customer && !fullName.trim() && customer.name) {
      setFullName(customer.name);
      if (!phone.trim() && customer.phone) setPhone(customer.phone);
      if (!email.trim() && customer.email) setEmail(customer.email);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultSavedAddr?.id, customer?.customerId]);

  const activeCart = useMemo(() => {
    if (selectedCartKeys && selectedCartKeys.length > 0) {
      const set = new Set(selectedCartKeys);
      const filtered = cart.filter((i) => set.has(i.cartKey || String(i.id)));
      return filtered.length > 0 ? filtered : cart;
    }
    return cart;
  }, [cart, selectedCartKeys]);

  const zones = useMemo(() => getThanasForDivision(city), [city]);
  const areas = useMemo(() => getAreasForThana(city, zone), [city, zone]);

  const applySavedAddress = (addr: CustomerAddress) => {
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setAddressLabel(addr.label || 'HOME');
    setCity(addr.city);
    setZone(addr.zone);
    setArea(addr.area);
    setAddress(addr.address);
    setEditingAddress(false);
    setShowAddressPicker(false);
  };

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const nextZones = getThanasForDivision(nextCity);
    const firstZone = nextZones[0] || '';
    setZone(firstZone);
    const nextAreas = getAreasForThana(nextCity, firstZone);
    setArea(nextAreas[0] || '');
  };

  const handleZoneChange = (nextZone: string) => {
    setZone(nextZone);
    const nextAreas = getAreasForThana(city, nextZone);
    setArea(nextAreas[0] || '');
  };

  const productById = useMemo(() => {
    const map = new Map<number, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const enrichedCart = useMemo(
    () =>
      activeCart.map((item) => {
        const prod = productById.get(item.id);
        return {
          ...item,
          displayTitle: prod
            ? getLocalizedProductTitle(prod, lang)
            : isBn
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
    [activeCart, productById, lang, isBn, settings.defaultBaseWeightKg]
  );

  const subtotal = useMemo(
    () => enrichedCart.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 1), 0),
    [enrichedCart]
  );

  const voucherDiscount = useMemo(() => {
    if (!appliedVoucher) return 0;
    const raw =
      appliedVoucher.type === 'percentage'
        ? Math.round((subtotal * appliedVoucher.value) / 100)
        : Math.round(appliedVoucher.value);
    return Math.min(subtotal, Math.max(0, raw));
  }, [appliedVoucher, subtotal]);

  const socialFollowEnabled = Boolean(settings.socialFollowDiscountEnabled);
  const socialFollowPercent = Math.max(
    0,
    Math.min(
      50,
      Math.round(
        typeof settings.socialFollowDiscountPercent === 'number' &&
          Number.isFinite(settings.socialFollowDiscountPercent)
          ? settings.socialFollowDiscountPercent
          : 5
      )
    )
  );
  const socialFollowUnlocked = socialFollowEnabled && fbClicked && ytClicked && socialFollowPercent > 0;
  const socialFollowDiscount = useMemo(() => {
    if (!socialFollowUnlocked) return 0;
    const raw = Math.round((subtotal * socialFollowPercent) / 100);
    return Math.min(Math.max(0, subtotal - voucherDiscount), Math.max(0, raw));
  }, [socialFollowUnlocked, subtotal, socialFollowPercent, voucherDiscount]);

  const discount = Math.min(subtotal, voucherDiscount + socialFollowDiscount);
  const fbLink = sanitizeHttpUrl(settings.facebookUrl) || 'https://www.facebook.com';
  const ytLink = sanitizeHttpUrl(settings.youtubeUrl) || 'https://www.youtube.com';

  const freeDeliveryCheck = useMemo(
    () => evaluateFreeDelivery(enrichedCart, subtotal, settings),
    [enrichedCart, subtotal, settings]
  );

  const totalQty = enrichedCart.reduce((sum, i) => sum + (Number(i.qty) || 1), 0);
  const totalWeightKg = useMemo(
    () =>
      Number(
        enrichedCart
          .reduce(
            (sum, i) => sum + (Number(i.weightKg) || settings.defaultBaseWeightKg || 0.5) * (Number(i.qty) || 1),
            0
          )
          .toFixed(2)
      ),
    [enrichedCart, settings.defaultBaseWeightKg]
  );

  const postOfficeEnabled = settings.postOfficeEnabled !== false;
  const isPostOffice = postOfficeEnabled && selectedDeliveryOption === 'postoffice';
  const isInside = isInsideCityDelivery(city);
  const deliveryMethod: DeliveryMethod = isPostOffice
    ? 'postoffice'
    : isInside
      ? 'inside'
      : 'outside';
  const insideLabelLocalized = getLocalizedSettingText(settings, 'insideLabel', lang);
  const outsideLabelLocalized = getLocalizedSettingText(settings, 'outsideLabel', lang);
  const postOfficeLabelLocalized = isBn
    ? 'পোস্ট অফিস ডেলিভারি (বাংলাদেশ পোস্ট)'
    : 'Post Office Delivery (Bangladesh Post)';
  const areaZoneLabel = isPostOffice
    ? postOfficeLabelLocalized
    : isInside
      ? insideLabelLocalized
      : outsideLabelLocalized;
  const weightSlabCalc = useMemo(
    () => calculateWeightBasedDeliveryCharge(totalWeightKg, isInside, settings),
    [totalWeightKg, isInside, settings]
  );
  const postOfficeCalc = useMemo(
    () => calculatePostOfficeDeliveryCharge(totalWeightKg, settings),
    [totalWeightKg, settings]
  );
  const standardCharge = isPostOffice ? postOfficeCalc.charge : weightSlabCalc.charge;
  const isPostOfficeFree = isPostOffice && subtotal >= 500;
  const isDeliveryFree = freeDeliveryCheck.isFree || isPostOfficeFree;
  const deliveryCharge = isDeliveryFree ? 0 : standardCharge;
  const deliveryLabel = isDeliveryFree
    ? isPostOffice
      ? 'Free Delivery (Post Office)'
      : `Free Delivery (${getLocalizedSettingText(settings, isInside ? 'insideLabel' : 'outsideLabel', 'en')})`
    : isPostOffice
      ? `Post Office Delivery (Bangladesh Post • ${totalWeightKg} kg)`
      : `Standard (${getLocalizedSettingText(settings, isInside ? 'insideLabel' : 'outsideLabel', 'en')} • ${totalWeightKg} kg)`;

  useEffect(() => {
    if (isPostOffice && paymentMethod === 'COD') {
      setPaymentMethod('bKash');
    }
  }, [isPostOffice, paymentMethod]);

  const total = Math.max(0, subtotal - discount + deliveryCharge);
  const freeProgressPct =
    isDeliveryFree || freeDeliveryCheck.threshold <= 0
      ? 100
      : Math.min(100, Math.max(4, Math.round((subtotal / freeDeliveryCheck.threshold) * 100)));

  const effectivePaymentMethod: PaymentMethod =
    isPostOffice && paymentMethod === 'COD' ? 'bKash' : paymentMethod;
  const isDigitalPayment =
    effectivePaymentMethod === 'bKash' ||
    effectivePaymentMethod === 'Nagad' ||
    effectivePaymentMethod === 'bKash/Nagad';
  const merchantNo = settings.merchantNumber || '01854999250';
  const estWindow = isPostOffice
    ? isBn
      ? '৩–৫ কর্মদিবস'
      : '3–5 business days'
    : getEstimatedDeliveryWindow(isInside, isBn);

  const leadSessionRef = useRef(`lead_${getOrCreateVisitorId()}`);
  useEffect(() => {
    const hasSignal =
      fullName.trim().length >= 2 || phone.trim().length >= 5 || email.trim().includes('@');
    if (!hasSignal || enrichedCart.length === 0) return;

    const timer = window.setTimeout(() => {
      const interestedProduct = enrichedCart
        .slice(0, 3)
        .map((i) => i.title)
        .join(', ');
      apiCaptureLead({
        sessionId: leadSessionRef.current,
        name: fullName.trim(),
        phone: toEnDigits(phone).trim(),
        email: email.trim(),
        interestedProduct,
        status: 'Did Not Complete Order',
      });
    }, 900);

    return () => window.clearTimeout(timer);
  }, [fullName, phone, email, enrichedCart]);

  const handleCopyMerchant = async () => {
    try {
      await navigator.clipboard.writeText(merchantNo);
      setCopiedMerchant(true);
      window.setTimeout(() => setCopiedMerchant(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;

    // Support affiliate referral code (starts with TS and >= 5 chars)
    const found = vouchers.find((v) => v.code.toUpperCase() === code);
    if (found) {
      setAppliedVoucher(found);
      const desc = found.description
        ? isBn
          ? found.description
          : ensureEnglishText(found.description)
        : found.type === 'percentage'
          ? `${formatLocalizedNumber(found.value, lang)}% ${t.offSuffix}`
          : `৳ ${formatLocalizedNumber(found.value, lang)} ${t.offSuffix}`;
      setVoucherMsg({
        text: isBn ? `${found.code} প্রযোজ্য হয়েছে! (${desc})` : `${found.code} applied! (${desc})`,
        ok: true,
      });
      return;
    }

    if (/^TS[A-Z0-9]{3,16}$/.test(code)) {
      setAffiliateCode(code);
      setStoredAffiliateRef(code);
      setVoucherMsg({
        text: isBn
          ? `অ্যাফিলিয়েট রেফারেল কোড ${code} যুক্ত হয়েছে!`
          : `Affiliate referral code ${code} applied!`,
        ok: true,
      });
      return;
    }

    setAppliedVoucher(null);
    setVoucherMsg({
      text: isBn ? 'সঠিক ভাউচার বা রেফারেল কোড নয়।' : 'Invalid voucher or referral code.',
      ok: false,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (enrichedCart.length === 0) {
      setErrorMsg(isBn ? 'আপনার কার্ট খালি রয়েছে।' : 'Your cart is empty.');
      return;
    }
    if (!fullName.trim()) {
      setEditingAddress(true);
      setErrorMsg(isBn ? 'অনুগ্রহ করে আপনার সম্পূর্ণ নাম লিখুন।' : 'Please enter your full name.');
      return;
    }
    const normPhone = normalizeBdPhone(phone);
    if (!/^01\d{9}$/.test(normPhone)) {
      setEditingAddress(true);
      setErrorMsg(
        isBn
          ? 'অনুগ্রহ করে সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
          : 'Please enter a valid 11-digit mobile number (e.g. 017XXXXXXXX).'
      );
      return;
    }
    if (!city.trim() || !zone.trim()) {
      setEditingAddress(true);
      setErrorMsg(
        isBn
          ? 'অনুগ্রহ করে শহর (বিভাগ) এবং থানা নির্বাচন করুন।'
          : 'Please select a City (Division) and Thana.'
      );
      return;
    }
    if (!address.trim() || address.trim().length < 4) {
      setEditingAddress(true);
      setErrorMsg(
        isBn ? 'অনুগ্রহ করে সম্পূর্ণ বাসার ঠিকানা লিখুন।' : 'Please enter your full home address.'
      );
      return;
    }
    if (isDigitalPayment) {
      const normSender = normalizeBdPhone(senderNumber);
      if (!normSender || normSender.length < 11 || !trxId.trim()) {
        setErrorMsg(
          isPostOffice
            ? 'পোস্ট অফিসের মাধ্যমে ডেলিভারি নিতে হলে সম্পূর্ণ টাকা বিকাশ বা নগদের মাধ্যমে অগ্রিম পরিশোধ করে সঠিক প্রেরকের নম্বর ও TrxID দিন।'
            : isBn
              ? 'ডিজিটাল পেমেন্টের জন্য সঠিক প্রেরকের নম্বর ও TrxID দিন।'
              : 'Please provide a valid sender number and TrxID for digital payment.'
        );
        return;
      }
    }

    const now = new Date();
    const randomCode = Math.random().toString(36).slice(2, 10).toUpperCase();
    const order: Order = {
      orderId: randomCode,
      timestamp: now.getTime(),
      dateISO: localISO(now),
      date: now.toLocaleString('en-US'),
      customerName: fullName.trim(),
      phone: normPhone,
      ...(email.trim() ? { email: email.trim() } : {}),
      city: city.trim(),
      zone: zone.trim(),
      area: area.trim(),
      address: address.trim(),
      items: enrichedCart.map(({ displayTitle: _dt, ...rest }) => rest),
      paymentMethod: effectivePaymentMethod,
      senderNumber: isDigitalPayment ? senderNumber.trim() : '',
      trxId: isDigitalPayment ? trxId.trim() : '',
      deliveryMethod,
      deliveryLabel,
      freeDeliveryApplied: isDeliveryFree,
      weightKg: totalWeightKg,
      subtotal,
      discount,
      ...(voucherDiscount > 0 ? { voucherDiscount } : {}),
      ...(socialFollowDiscount > 0
        ? { socialFollowDiscount, socialFollowDiscountPercent: socialFollowPercent }
        : {}),
      deliveryCharge,
      total,
      voucherCode: appliedVoucher?.code || '',
      ...(affiliateCode ? { affiliateRefCode: affiliateCode } : {}),
      status: 'To Ship',
      subStatus: 'to_pack',
    };

    setSubmitting(true);
    try {
      await apiCaptureLead({
        sessionId: leadSessionRef.current,
        name: order.customerName,
        phone: order.phone,
        email: order.email,
        interestedProduct: enrichedCart.map((i) => i.title).join(', '),
        status: 'Ordered',
      });
      await onPlaceOrder(order);
    } finally {
      setSubmitting(false);
    }
  };

  if (enrichedCart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 text-center">
        <div className="mb-4 flex justify-start">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] shadow-xs hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.back}</span>
          </button>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-xs">
          <ShoppingBag className="mx-auto mb-3 h-12 w-12 text-slate-300" />
          <h2 className="text-lg font-black text-[#0B1E38]">{t.cartEmpty}</h2>
          <p className="mt-1 text-xs text-slate-500">{t.cartEmptyHint}</p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-5 cursor-pointer rounded-xl bg-[#F85606] px-6 py-3 text-xs font-extrabold text-white transition hover:bg-[#ea580c]"
          >
            {t.continueShopping}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-1 pb-24 pt-2 sm:px-4 sm:pb-10 sm:pt-5">
      {/* Top Bar */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] shadow-xs transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.back}</span>
          </button>
          <h1 className="text-base font-black tracking-tight text-[#0B1E38] sm:text-xl">
            {t.checkout}
          </h1>
        </div>
        <button
          type="button"
          onClick={onEditCart}
          className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#F85606] hover:bg-orange-50"
        >
          {t.editCart}
        </button>
      </div>

      <form id="checkout-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-3 lg:col-span-7">
          {/* 1. Daraz-Style Delivery Address Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="h-1 bg-gradient-to-r from-[#0B1E38] via-[#F85606] to-amber-400" />
            <div className="p-4">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[#F85606]">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {!editingAddress && address.trim() ? (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-black text-[#0B1E38]">
                            {fullName || (isBn ? 'কাস্টমার' : 'Customer')}
                          </span>
                          <span className="text-xs font-bold text-slate-500 tabular-nums">
                            {phone}
                          </span>
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-black uppercase text-blue-700">
                            {addressLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600">
                          {address}
                          {area ? `, ${area}` : ''}
                          {zone ? `, ${zone}` : ''}
                          {city ? `, ${city}` : ''}
                        </p>
                        <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          <Truck className="h-3 w-3" />
                          <span>
                            {areaZoneLabel}:{' '}
                            {freeDeliveryCheck.isFree
                              ? isBn
                                ? 'ফ্রি (৳০)'
                                : 'FREE (৳0)'
                              : `৳${formatLocalizedNumber(deliveryCharge, lang)}`}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-sm font-black text-[#0B1E38]">
                        {isBn ? 'ডেলিভারি ঠিকানা যোগ করুন' : 'Enter Delivery Address'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {savedAddresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAddressPicker((v) => !v)}
                      className="cursor-pointer rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-extrabold text-[#0B1E38] hover:bg-slate-50"
                    >
                      {isBn ? 'সংরক্ষিত' : 'Saved'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingAddress((v) => !v)}
                    className="cursor-pointer rounded-lg bg-orange-50 px-2.5 py-1 text-[11px] font-black text-[#F85606] hover:bg-orange-100"
                  >
                    {editingAddress ? (isBn ? 'সম্পন্ন' : 'DONE') : isBn ? 'পরিবর্তন' : 'EDIT'}
                  </button>
                </div>
              </div>

              {/* Saved Address Picker */}
              {showAddressPicker && savedAddresses.length > 0 && (
                <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-500">
                      {isBn ? 'সংরক্ষিত ঠিকানা বেছে নিন' : 'Choose Saved Address'}
                    </span>
                    {onOpenAddressBook && (
                      <button
                        type="button"
                        onClick={onOpenAddressBook}
                        className="cursor-pointer text-[10px] font-extrabold text-[#F85606]"
                      >
                        {isBn ? '+ নতুন ঠিকানা' : '+ Manage Addresses'}
                      </button>
                    )}
                  </div>
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-[#F85606]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-[#0B1E38]">{addr.fullName}</span>
                          <span className="text-[11px] font-bold text-slate-500">{addr.phone}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-black text-[#0B1E38]">
                            {addr.label}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-600">
                          {addr.address}, {addr.zone}, {addr.city}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] font-black text-[#F85606]">
                        {isInsideCityDelivery(addr.city)
                          ? `৳${settings.insideCharge || 60}`
                          : `৳${settings.outsideCharge || 120}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Inline Editable Form */}
              {editingAddress && (
                <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3.5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={isBn ? 'আপনার সম্পূর্ণ নাম *' : 'Full Name *'}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#F85606] focus:bg-white"
                    />
                    <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] focus-within:border-[#F85606] focus-within:bg-white">
                      <span className="flex items-center border-r border-slate-200 bg-white px-2.5 text-[11px] font-black text-[#0B1E38]">
                        +88
                      </span>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01XXXXXXXXX *"
                        className="w-full bg-transparent px-2.5 py-2 text-xs font-semibold text-[#0B1E38] outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      required
                      value={city}
                      onChange={(e) => handleCityChange(e.target.value)}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-2 py-2 text-[11px] font-bold text-[#0B1E38] outline-none focus:border-[#F85606]"
                    >
                      {BD_DIVISIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      required
                      value={zone}
                      onChange={(e) => handleZoneChange(e.target.value)}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-2 py-2 text-[11px] font-bold text-[#0B1E38] outline-none focus:border-[#F85606]"
                    >
                      {zones.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold text-slate-600">
                      {isBn ? 'গ্রাম / ইউনিয়ন / পৌরসভা / এলাকা' : 'Village / Union / Paurashava / Area'}
                    </label>
                    <input
                      type="text"
                      list="bd-area-suggestions"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder={
                        isBn
                          ? 'গ্রাম, ইউনিয়ন, পৌরসভা বা এলাকার নাম লিখুন/বাছুন'
                          : 'Select or type village, union, paurashava, or area'
                      }
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0B1E38] outline-none focus:border-[#F85606] focus:bg-white"
                    />
                    <datalist id="bd-area-suggestions">
                      {areas.map((a) => (
                        <option key={a} value={a} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold text-slate-600">
                      {isBn ? 'অন্যান্য / সম্পূর্ণ ঠিকানা ও নোট *' : 'Other / Complete Address & Notes *'}
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={
                        isBn
                          ? 'বাসা/ফ্ল্যাট নং, রোড নং, পোস্ট অফিস বা ল্যান্ডমার্ক লিখুন *'
                          : 'House/flat no., road no., post office, landmark, or delivery notes *'
                      }
                      className="w-full resize-none rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0B1E38] outline-none focus:border-[#F85606] focus:bg-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(['HOME', 'OFFICE', 'OTHER'] as const).map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setAddressLabel(lbl)}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-black transition ${
                            addressLabel === lbl
                              ? 'bg-[#0B1E38] text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      maxLength={180}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isBn ? 'ইমেইল / ল্যান্ডমার্ক (ঐচ্ছিক)' : 'Email / Landmark (optional)'}
                      className="min-w-[160px] flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-medium text-[#0B1E38] outline-none focus:border-[#F85606]"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 2. Order Item Card with Trusted Shop Badge & Quantity Stepper */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0B1E38] text-white">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#F97316]" />
                </span>
                <span className="text-xs font-black text-[#0B1E38]">
                  {settings.shopName || 'Trusted Shop'}
                </span>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                {isBn ? `সম্ভাব্য ডেলিভারি: ${estWindow}` : `Est. ${estWindow}`}
              </span>
            </div>

            <div className="space-y-3">
              {enrichedCart.map((item, idx) => {
                const key = item.cartKey || String(item.id);
                return (
                  <div
                    key={`${key}-${idx}`}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-2.5"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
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
                      <p className="line-clamp-2 text-xs font-extrabold text-[#0B1E38]">
                        {item.displayTitle}
                      </p>
                      {item.variantSummary && (
                        <p className="mt-0.5 inline-block rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-[#F85606]">
                          {getLocalizedVariantText(item.variantSummary, lang)}
                        </p>
                      )}
                      {item.isFreeDelivery && (
                        <span className="ml-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-black text-emerald-700">
                          {t.freeDelivery}
                        </span>
                      )}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-[#F85606] tabular-nums">
                          ৳{formatLocalizedNumber(item.price, lang)}
                        </span>
                        {onUpdateCartQty ? (
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(key, -1)}
                              aria-label="Decrease quantity"
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#0B1E38] hover:bg-slate-100"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[18px] text-center text-xs font-black tabular-nums">
                              {formatLocalizedNumber(item.qty, lang)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(key, 1)}
                              aria-label="Increase quantity"
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#0B1E38] hover:bg-slate-100"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-bold text-slate-500 tabular-nums">
                            Qty: {formatLocalizedNumber(item.qty, lang)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Delivery Method Selector: Courier vs Post Office (Bangladesh Post) */}
            {postOfficeEnabled && (
              <div className="mt-3 space-y-2">
                <div className="text-[11px] font-black uppercase tracking-wide text-[#0B1E38]">
                  {isBn ? 'ডেলিভারি মাধ্যম নির্বাচন করুন' : 'Select Delivery Method'}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDeliveryOption('courier')}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 p-2.5 text-left transition ${
                      !isPostOffice
                        ? 'border-[#F85606] bg-orange-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#0B1E38]">
                        {isInside
                          ? isBn
                            ? 'সিটি কুরিয়ার (Inside City)'
                            : 'Inside City Courier'
                          : isBn
                            ? 'হোম ডেলিভারি কুরিয়ার (Outside City)'
                            : 'Outside City Courier'}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500">
                        {isBn ? `ওজন: ${totalWeightKg} kg` : `Weight: ${totalWeightKg} kg`}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-black text-[#F85606] tabular-nums">
                      {freeDeliveryCheck.isFree
                        ? isBn
                          ? 'ফ্রি'
                          : 'FREE'
                        : `৳${formatLocalizedNumber(weightSlabCalc.charge, lang)}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDeliveryOption('postoffice');
                      if (paymentMethod === 'COD') {
                        setPaymentMethod('bKash');
                      }
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 p-2.5 text-left transition ${
                      isPostOffice
                        ? 'border-[#0B1E38] bg-sky-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#0B1E38]">
                        {isBn ? 'পোস্ট অফিস ডেলিভারি (বাংলাদেশ পোস্ট)' : 'Post Office Delivery (Bangladesh Post)'}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500">
                        {isBn
                          ? `ওজন: ${totalWeightKg} kg • অগ্রিম বিকাশ/নগদ`
                          : `Weight: ${totalWeightKg} kg • Advance bKash/Nagad`}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-black text-[#0B1E38] tabular-nums">
                      {isDeliveryFree
                        ? isBn
                          ? 'ফ্রি'
                          : 'FREE'
                        : `৳${formatLocalizedNumber(postOfficeCalc.charge, lang)}`}
                    </span>
                  </button>
                </div>

                {isPostOffice && (
                  <div className="rounded-xl border border-pink-300 bg-pink-50 px-3 py-2.5 text-xs font-bold leading-relaxed text-pink-950">
                    পোস্ট অফিসের মাধ্যমে ডেলিভারি নিতে হলে সম্পূর্ণ টাকা বিকাশ বা নগদের মাধ্যমে অগ্রিম পরিশোধ করতে হবে।{' '}
                    <span className="font-semibold text-pink-900">
                      (Full advance payment via bKash or Nagad is required for Post Office delivery.)
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Delivery info bar with Smart Chattogram Badge */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Truck className={`h-4 w-4 shrink-0 ${isPostOffice ? 'text-[#0B1E38]' : isInside ? 'text-emerald-600' : 'text-[#0B1E38]'}`} />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 font-extrabold text-[#0B1E38]">
                    <span>{isPostOffice ? 'Bangladesh Post Office' : t.standardDelivery}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                        isPostOffice
                          ? 'bg-pink-100 text-pink-900'
                          : isInside
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {isPostOffice
                        ? isBn
                          ? 'বিকাশ/নগদ অগ্রিম পেমেন্ট'
                          : 'Advance bKash / Nagad Required'
                        : isInside
                          ? isBn
                            ? 'চট্টগ্রাম সিটিতে ২৪ ঘণ্টায় দ্রুত ডেলিভারি'
                            : 'Fast 24-Hour Delivery in Chattogram City'
                          : isBn
                            ? 'সারা দেশে ২–৩ দিনে হোম ডেলিভারি'
                            : '2–3 Days Nationwide Home Delivery'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] font-semibold text-slate-500">
                    {areaZoneLabel} • {isBn ? `সম্ভাব্য ${estWindow}` : `Receive by ${estWindow}`} • {isBn ? 'মোট ওজন:' : 'Total Weight:'}{' '}
                    <strong className="text-[#0B1E38]">{totalWeightKg} kg</strong>
                  </div>
                </div>
              </div>
              <div className="font-black text-[#0B1E38] tabular-nums">
                {isDeliveryFree ? (
                  <span className="text-emerald-600">{isBn ? 'ফ্রি' : 'FREE'}</span>
                ) : (
                  `৳${formatLocalizedNumber(deliveryCharge, lang)}`
                )}
              </div>
            </div>
            {freeDeliveryCheck.threshold > 0 && (
              <div className={`mt-2 rounded-xl px-3 py-2 text-[11px] font-bold ${freeDeliveryCheck.isFree ? 'bg-emerald-50 text-emerald-800' : 'bg-orange-50 text-[#0B1E38]'}`}>
                {freeDeliveryCheck.isFree ? (
                  <span>{t.freeDeliveryApplied}</span>
                ) : (
                  <span>
                    {t.freeDeliveryHintPrefix}
                    <span className="font-black text-[#F85606] tabular-nums">
                      {formatLocalizedNumber(freeDeliveryCheck.remaining, lang)}
                    </span>
                    {t.freeDeliveryHintSuffix}
                  </span>
                )}
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      freeDeliveryCheck.isFree ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#F97316] to-amber-500'
                    }`}
                    style={{ width: `${freeProgressPct}%` }}
                  />
                </div>
              </div>
            )}
          </section>

          {/* 3. Payment Method Radio (COD default, bKash, Nagad) */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-wide text-[#0B1E38]">
              <Wallet className="h-4 w-4 text-[#F85606]" />
              {t.paymentMethod}
            </h2>

            <div className="space-y-2">
              {[
                ...(isPostOffice
                  ? []
                  : [
                      {
                        id: 'COD' as PaymentMethod,
                        title: t.cashOnDelivery,
                        sub: isBn ? 'পণ্য হাতে পেয়ে টাকা পরিশোধ করুন' : 'Pay in cash when parcel arrives',
                        badge: isBn ? 'জনপ্রিয়' : 'Recommended',
                        color: 'bg-[#0B1E38]',
                      },
                    ]),
                {
                  id: 'bKash' as PaymentMethod,
                  title: 'bKash',
                  sub: isBn ? 'বিকাশ সেন্ড মানি / পেমেন্ট' : 'bKash Send Money / Payment',
                  badge: 'bKash',
                  color: 'bg-[#E2136E]',
                },
                {
                  id: 'Nagad' as PaymentMethod,
                  title: 'Nagad',
                  sub: isBn ? 'নগদ সেন্ড মানি / পেমেন্ট' : 'Nagad Send Money / Payment',
                  badge: 'Nagad',
                  color: 'bg-[#F6821F]',
                },
              ].map((opt) => {
                const active = effectivePaymentMethod === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 p-3 transition ${
                      active
                        ? 'border-[#F85606] bg-orange-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-lg px-2 py-1 text-[10px] font-black text-white ${opt.color}`}
                      >
                        {opt.badge}
                      </span>
                      <div>
                        <div className="text-xs font-black text-[#0B1E38]">{opt.title}</div>
                        <div className="text-[11px] font-medium text-slate-500">{opt.sub}</div>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={active}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="h-4 w-4 accent-[#F85606]"
                    />
                  </label>
                );
              })}
              {isPostOffice && (
                <p className="rounded-xl border border-pink-200 bg-pink-50/80 px-3 py-2 text-[11px] font-semibold text-pink-950">
                  পোস্ট অফিসের মাধ্যমে ডেলিভারি নিতে হলে সম্পূর্ণ টাকা বিকাশ বা নগদের মাধ্যমে অগ্রিম পরিশোধ করতে হবে। (Full advance payment via bKash or Nagad is required for Post Office delivery.)
                </p>
              )}
            </div>

            {isDigitalPayment && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-[#F85606]/30 bg-orange-50/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0B1E38]">
                    {paymentMethod} {isBn ? 'মার্চেন্ট নম্বর:' : 'Number:'}{' '}
                    <span className="font-mono text-sm font-black text-[#F85606]">
                      {merchantNo}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyMerchant}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0B1E38] shadow-xs hover:bg-slate-50"
                  >
                    {copiedMerchant ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span className="text-emerald-700">{isBn ? 'কপি হয়েছে' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>{isBn ? 'কপি' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="tel"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder={isBn ? 'প্রেরকের নম্বর (01XXXXXXXXX)' : 'Sender Number (01XXXXXXXXX)'}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#F85606]"
                  />
                  <input
                    type="text"
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder={isBn ? 'ট্রানজ্যাকশন আইডি (TrxID)' : 'Transaction ID (TrxID)'}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#F85606]"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Voucher, Summary & Place Order */}
        <div className="lg:col-span-5">
          <section className="sticky top-20 space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            {/* Voucher & Affiliate Code */}
            <div>
              <h2 className="mb-2 flex items-center gap-1.5 text-xs font-black text-[#0B1E38]">
                <Tag className="h-3.5 w-3.5 text-[#F85606]" />
                {isBn ? 'ভাউচার ও রেফারেল কোড' : 'Voucher & Code'}
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value)}
                  placeholder={isBn ? 'ভাউচার বা TS রেফারেল কোড' : 'Enter voucher or referral code'}
                  className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold uppercase text-[#0B1E38] outline-none focus:border-[#F85606]"
                />
                <button
                  type="button"
                  onClick={handleApplyVoucher}
                  className="cursor-pointer rounded-xl bg-[#0B1E38] px-4 py-2 text-xs font-black text-white hover:bg-[#132c4f]"
                >
                  {isBn ? 'প্রয়োগ' : 'Apply'}
                </button>
              </div>
              {voucherMsg && (
                <div
                  className={`mt-1.5 text-[11px] font-bold ${
                    voucherMsg.ok ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {voucherMsg.text}
                </div>
              )}
              {affiliateCode && (
                <div className="mt-1.5 flex items-center justify-between rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-extrabold text-indigo-700">
                  <span>
                    {isBn ? 'অ্যাফিলিয়েট রেফারেল:' : 'Affiliate Ref:'} {affiliateCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAffiliateCode('')}
                    className="cursor-pointer text-indigo-400 hover:text-indigo-700"
                    aria-label="Remove referral code"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Order Summary */}
            <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>
                  {t.subtotal} ({formatLocalizedNumber(totalQty, lang)}{' '}
                  {isBn ? 'টি পণ্য' : totalQty === 1 ? 'item' : 'items'})
                </span>
                <span className="font-bold text-[#0B1E38] tabular-nums">
                  ৳{formatLocalizedNumber(subtotal, lang)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isBn ? 'মোট ওজন (Total Weight)' : 'Total Weight'}</span>
                <span className="font-bold text-[#0B1E38] tabular-nums">
                  {totalWeightKg} kg
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  {t.shippingFee}
                  {weightSlabCalc.extraKg > 0
                    ? isBn
                      ? ` (+${weightSlabCalc.extraKg} কেজি অতিরিক্ত)`
                      : ` (+${weightSlabCalc.extraKg} extra kg)`
                    : ''}
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    freeDeliveryCheck.isFree ? 'text-emerald-600' : 'text-[#0B1E38]'
                  }`}
                >
                  {freeDeliveryCheck.isFree
                    ? isBn
                      ? 'ফ্রি (৳০)'
                      : 'FREE (৳0)'
                    : `৳${formatLocalizedNumber(deliveryCharge, lang)}`}
                </span>
              </div>
              {voucherDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    {t.voucherDiscountLabel}
                    {appliedVoucher?.code ? ` (${appliedVoucher.code})` : ''}
                  </span>
                  <span className="font-bold tabular-nums">
                    -৳{formatLocalizedNumber(voucherDiscount, lang)}
                  </span>
                </div>
              )}
              {socialFollowDiscount > 0 && (
                <div className="flex justify-between text-[#C2410C]">
                  <span>
                    {t.socialFollowDiscountLabel} ({formatLocalizedNumber(socialFollowPercent, lang)}%)
                  </span>
                  <span className="font-bold tabular-nums">
                    -৳{formatLocalizedNumber(socialFollowDiscount, lang)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-black text-[#0B1E38]">
                <span>{t.total}</span>
                <span className="text-[#F85606] tabular-nums">
                  ৳{formatLocalizedNumber(total, lang)}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {errorMsg}
              </div>
            )}

            {/* Admin-Controlled Social Follow Discount Prompt */}
            {socialFollowEnabled && (
              <div className="rounded-2xl border border-[#F97316]/35 bg-[#FFF7ED] p-3">
                <p className="text-[11px] font-extrabold leading-relaxed text-[#0B1E38]">
                  {isBn
                    ? `Facebook ফলো ও YouTube সাবস্ক্রাইব করে পান অতিরিক্ত ${formatLocalizedNumber(socialFollowPercent, lang)}% ডিসকাউন্ট!`
                    : `Follow us on Facebook & subscribe on YouTube for an extra ${socialFollowPercent}% off!`}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <a
                    href={fbLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setFbClicked(true)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold transition ${
                      fbClicked
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#1877F2] text-white hover:brightness-110'
                    }`}
                  >
                    {fbClicked ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
                      </svg>
                    )}
                    <span>{fbClicked ? 'Facebook ✓' : 'Facebook'}</span>
                  </a>
                  <a
                    href={ytLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setYtClicked(true)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold transition ${
                      ytClicked
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#FF0000] text-white hover:brightness-110'
                    }`}
                  >
                    {ytClicked ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                      </svg>
                    )}
                    <span>{ytClicked ? 'YouTube ✓' : 'YouTube'}</span>
                  </a>
                </div>
              </div>
            )}

            {/* Desktop Place Order Button */}
            <div className="hidden lg:block">
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F85606] px-4 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-[#e14b04] disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                <span className="tabular-nums">
                  {submitting
                    ? isBn
                      ? 'অর্ডার সম্পন্ন হচ্ছে...'
                      : 'Placing Order...'
                    : `${isBn ? 'অর্ডার প্লেস করুন' : 'Place Order'} • ৳${formatLocalizedNumber(total, lang)}`}
                </span>
              </button>
            </div>
          </section>
        </div>
      </form>

      {/* Mobile Sticky Bottom Place Order Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-4px_20px_rgba(11,30,56,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold text-slate-500">
              {isBn ? 'সর্বমোট:' : 'Total:'}{' '}
              <span className="text-lg font-black text-[#F85606] tabular-nums">
                ৳{formatLocalizedNumber(total, lang)}
              </span>
            </div>
            <div className="text-[10px] font-semibold text-slate-400">
              {freeDeliveryCheck.isFree
                ? isBn
                  ? 'ফ্রি ডেলিভারি প্রযোজ্য'
                  : 'Free Delivery included'
                : isBn
                  ? `ডেলিভারি চার্জ ৳${formatLocalizedNumber(deliveryCharge, lang)}`
                  : `Incl. ৳${deliveryCharge} shipping`}
            </div>
          </div>
          <button
            type="submit"
            form="checkout-form"
            disabled={submitting}
            className="cursor-pointer rounded-xl bg-[#F85606] px-7 py-3 text-sm font-black text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
          >
            {submitting
              ? isBn
                ? 'অপেক্ষা করুন...'
                : 'Placing...'
              : isBn
                ? 'অর্ডার করুন'
                : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
};
