import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgePercent,
  Camera,
  ChevronRight,
  CreditCard,
  Globe,
  Heart,
  HelpCircle,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  ShoppingCart,
  Star,
  Trash2,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerAddress,
  CustomerProfile,
  Product,
  ProductReview,
  PublicTrackedOrder,
} from '../types';
import {
  BD_DIVISIONS,
  getAreasForThana,
  getThanasForDivision,
} from '../data/bdLocations';
import { fsSaveReview } from '../lib/firestoreStore';
import {
  apiGetCustomerOrders,
  apiSubmitReview,
  compressImageClient,
  getProductPricing,
  normalizeBdPhone,
} from '../utils/helpers';
import {
  apiCustomerChangePassword,
  apiSaveCustomerAddresses,
  apiUpdateCustomerExtras,
} from '../utils/apiExtended';
import { getTranslations } from '../utils/i18n';
import { formatLocalizedNumber, getLocalizedProductTitle } from '../utils/localize';
import { CustomerAccountTab } from './CustomerDrawer';

type AccountSubView =
  | 'main'
  | 'settings'
  | 'account_info'
  | 'addresses'
  | 'orders'
  | 'wishlist';

interface CustomerAccountModalProps {
  open: boolean;
  initialTab: CustomerAccountTab;
  initialSubView?: AccountSubView;
  lang: AppLanguage;
  customer: CustomerProfile | null;
  customerToken: string;
  products: Product[];
  reviews?: ProductReview[];
  recentlyViewedIds?: number[];
  onClose: () => void;
  onTabChange: (tab: CustomerAccountTab) => void;
  onLanguageChange?: (lang: AppLanguage) => void;
  onCustomerUpdated: (customer: CustomerProfile) => void;
  onToggleWishlist: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onOpenAffiliates?: () => void;
  affiliateEnabled?: boolean;
  onOpenMessages?: () => void;
  onReviewCreated: (review: ProductReview, updatedProduct?: Product, reviews?: ProductReview[]) => void;
  onLogout: () => void;
}

export const CustomerAccountModal: React.FC<CustomerAccountModalProps> = ({
  open,
  initialTab,
  initialSubView,
  lang,
  customer,
  customerToken,
  products,
  reviews = [],
  recentlyViewedIds = [],
  onClose,
  onTabChange,
  onLanguageChange,
  onCustomerUpdated,
  onToggleWishlist,
  onAddToCart,
  onOpenProduct,
  onOpenAffiliates,
  affiliateEnabled = true,
  onOpenMessages,
  onReviewCreated,
  onLogout,
}) => {
  const [subView, setSubView] = useState<AccountSubView>('main');
  const [orderFilter, setOrderFilter] = useState<'all' | 'to_pay' | 'order_confirmed' | 'shipment' | 'to_receive' | 'to_review' | 'returns'>('all');
  const [orders, setOrders] = useState<PublicTrackedOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Account Info form
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pGender, setPGender] = useState<'' | 'Male' | 'Female' | 'Other'>('');
  const [pBirthday, setPBirthday] = useState('');
  const [pQuickLogin, setPQuickLogin] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password form
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  // Address Book state
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [aLabel, setALabel] = useState<'HOME' | 'OFFICE' | 'OTHER'>('HOME');
  const [aName, setAName] = useState('');
  const [aPhone, setAPhone] = useState('');
  const [aCity, setACity] = useState('Chattogram');
  const [aZone, setAZone] = useState(() => getThanasForDivision('Chattogram')[0] || '');
  const [aArea, setAArea] = useState('');
  const [aStreet, setAStreet] = useState('');
  const [aDefault, setADefault] = useState(true);
  const [addrMsg, setAddrMsg] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  // Review composer state
  const [reviewTarget, setReviewTarget] = useState<{
    productId: number;
    productTitle: string;
    orderId: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialSubView) {
      setSubView(initialSubView);
    } else if (initialTab === 'orders') {
      setSubView('orders');
    } else if (initialTab === 'wishlist') {
      setSubView('wishlist');
    } else if (initialTab === 'profile') {
      setSubView('account_info');
    } else {
      setSubView('main');
    }
    setReviewTarget(null);
    setEditingAddrId(null);
  }, [initialTab, initialSubView, open]);

  useEffect(() => {
    if (customer) {
      setPName(customer.name || '');
      setPPhone(customer.phone || '');
      setPEmail(customer.email || '');
      setPGender((customer.gender as '' | 'Male' | 'Female' | 'Other') || '');
      setPBirthday(customer.birthday || '');
      setPQuickLogin(Boolean(customer.quickLoginEnabled));
    }
  }, [customer]);

  useEffect(() => {
    if (!open || !customerToken) return;
    setLoadingOrders(true);
    void apiGetCustomerOrders(customerToken).then((list) => {
      if (list) setOrders(list);
      setLoadingOrders(false);
    });
  }, [open, customerToken]);

  const zones = useMemo(() => getThanasForDivision(aCity), [aCity]);
  const areas = useMemo(() => getAreasForThana(aCity, aZone), [aCity, aZone]);

  if (!open || !customer) return null;
  const t = getTranslations(lang);
  const isBn = lang === 'bn';

  const wishlistProducts = products.filter((p) =>
    (customer.wishlistProductIds || []).includes(p.id)
  );
  const recentlyViewedProducts = recentlyViewedIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 8);
  const savedAddresses = customer.addresses || [];

  const countByBucket = {
    to_pay: orders.filter((o) => String(o.status).toLowerCase() === 'unpaid').length,
    order_confirmed: orders.filter((o) =>
      ['new', 'নতুন', 'pending', 'to ship', 'confirmed', 'order confirmed', 'processing', 'প্রসেসিং'].includes(
        String(o.status).toLowerCase()
      )
    ).length,
    shipment: orders.filter((o) =>
      ['shipment', 'shipping', 'shipped', 'in transit', 'out for delivery', 'sent to pathao'].includes(
        String(o.status).toLowerCase()
      )
    ).length,
    to_receive: orders.filter((o) =>
      ['shipment', 'shipping', 'shipped', 'in transit', 'out for delivery', 'sent to pathao'].includes(
        String(o.status).toLowerCase()
      )
    ).length,
    to_review: orders.filter((o) =>
      ['delivered', 'ডেলিভার্ড', 'সম্পন্ন'].includes(String(o.status).toLowerCase())
    ).length,
    returns: orders.filter((o) =>
      ['cancelled', 'cancellation', 'returned', 'failed delivery', 'রিটার্ন / ক্যানসেল্ড'].includes(
        String(o.status).toLowerCase()
      )
    ).length,
  };

  const activeParcel = orders.find((o) =>
    ['new', 'pending', 'to ship', 'order confirmed', 'shipment', 'shipping', 'shipped', 'confirmed', 'out for delivery'].includes(
      String(o.status).toLowerCase()
    )
  );

  const filteredOrders = orders.filter((o) => {
    const s = String(o.status).toLowerCase();
    if (orderFilter === 'all') return true;
    if (orderFilter === 'to_pay') return s === 'unpaid';
    if (orderFilter === 'order_confirmed') {
      return ['new', 'নতুন', 'pending', 'to ship', 'confirmed', 'order confirmed', 'processing', 'প্রসেসিং'].includes(s);
    }
    if (orderFilter === 'shipment' || orderFilter === 'to_receive') {
      return ['shipment', 'shipping', 'shipped', 'in transit', 'out for delivery', 'sent to pathao'].includes(s);
    }
    if (orderFilter === 'to_review') return ['delivered', 'ডেলিভার্ড', 'সম্পন্ন'].includes(s);
    if (orderFilter === 'returns') {
      return ['cancelled', 'cancellation', 'returned', 'failed delivery', 'রিটার্ন / ক্যানসেল্ড'].includes(s);
    }
    return true;
  });

  const handleBack = () => {
    if (reviewTarget) {
      setReviewTarget(null);
      return;
    }
    if (editingAddrId !== null) {
      setEditingAddrId(null);
      return;
    }
    if (subView === 'account_info' || subView === 'addresses') {
      setSubView('settings');
      return;
    }
    if (subView !== 'main') {
      setSubView('main');
      onTabChange('dashboard');
      return;
    }
    onClose();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    const res = await apiUpdateCustomerExtras(
      {
        name: pName.trim(),
        phone: pPhone.trim(),
        email: pEmail.trim(),
        gender: pGender,
        birthday: pBirthday,
        quickLoginEnabled: pQuickLogin,
      },
      customerToken
    );
    setSavingProfile(false);
    if (!res.ok || !res.customer) {
      setProfileErr(isBn ? 'প্রোফাইল আপডেট করা যায়নি।' : 'Could not update profile.');
      return;
    }
    onCustomerUpdated(res.customer);
    setProfileMsg(t.profileUpdated);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPwd.length < 6) {
      setPwdMsg({
        text: isBn ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'New password must be at least 6 characters.',
        ok: false,
      });
      return;
    }
    setSavingPwd(true);
    const res = await apiCustomerChangePassword(curPwd, newPwd, customerToken);
    setSavingPwd(false);
    if (!res.ok) {
      setPwdMsg({
        text:
          res.error === 'WRONG_PASSWORD'
            ? isBn
              ? 'বর্তমান পাসওয়ার্ড সঠিক নয়।'
              : 'Current password is incorrect.'
            : isBn
              ? 'পাসওয়ার্ড পরিবর্তন করা যায়নি।'
              : 'Could not change password.',
        ok: false,
      });
      return;
    }
    setCurPwd('');
    setNewPwd('');
    setPwdMsg({
      text: isBn ? 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!' : 'Password updated successfully!',
      ok: true,
    });
  };

  const openNewAddress = () => {
    setEditingAddrId('__new__');
    setALabel('HOME');
    setAName(customer.name || '');
    setAPhone(customer.phone || '');
    setACity('Chattogram');
    const z = getThanasForDivision('Chattogram')[0] || '';
    setAZone(z);
    setAArea(getAreasForThana('Chattogram', z)[0] || '');
    setAStreet('');
    setADefault(savedAddresses.length === 0);
    setAddrMsg('');
  };

  const openEditAddress = (addr: CustomerAddress) => {
    setEditingAddrId(addr.id);
    setALabel(addr.label);
    setAName(addr.fullName);
    setAPhone(addr.phone);
    setACity(addr.city);
    setAZone(addr.zone);
    setAArea(addr.area);
    setAStreet(addr.address);
    setADefault(Boolean(addr.isDefault));
    setAddrMsg('');
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const normPhone = normalizeBdPhone(aPhone);
    if (!/^01\d{9}$/.test(normPhone)) {
      setAddrMsg(isBn ? 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।' : 'Enter a valid 11-digit BD phone number.');
      return;
    }
    const newItem: CustomerAddress = {
      id: editingAddrId === '__new__' ? `addr_${Date.now()}` : editingAddrId!,
      label: aLabel,
      fullName: aName.trim(),
      phone: normPhone,
      city: aCity,
      zone: aZone,
      area: aArea,
      address: aStreet.trim(),
      isDefault: aDefault,
    };
    let nextList =
      editingAddrId === '__new__'
        ? [...savedAddresses, newItem]
        : savedAddresses.map((x) => (x.id === newItem.id ? newItem : x));
    if (aDefault) {
      nextList = nextList.map((x) => ({ ...x, isDefault: x.id === newItem.id }));
    }
    setSavingAddr(true);
    const res = await apiSaveCustomerAddresses(nextList, customerToken);
    setSavingAddr(false);
    if (res.ok && res.customer) {
      onCustomerUpdated(res.customer);
      setEditingAddrId(null);
      setAddrMsg('');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const nextList = savedAddresses.filter((x) => x.id !== id);
    const res = await apiSaveCustomerAddresses(nextList, customerToken);
    if (res.ok && res.customer) {
      onCustomerUpdated(res.customer);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setReviewErr('');
    const remaining = Math.max(0, 3 - photos.length);
    if (remaining <= 0) {
      setReviewErr(isBn ? 'সর্বোচ্চ ৩টি ছবি যোগ করা যাবে।' : 'Maximum 3 photos allowed.');
      e.target.value = '';
      return;
    }
    for (const f of files.slice(0, remaining)) {
      try {
        const { dataUrl } = await compressImageClient(f, {
          maxDimension: 800,
          maxBytes: 120 * 1024,
          initialQuality: 0.82,
        });
        setPhotos((prev) => (prev.length < 3 ? [...prev, dataUrl] : prev));
      } catch {
        setReviewErr(
          isBn ? 'ছবিটি প্রসেস করা যায়নি (সর্বোচ্চ ১২০ KB)।' : 'Could not compress photo under 120 KB.'
        );
      }
    }
    e.target.value = '';
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewMsg('');
    setReviewErr('');
    setSubmittingReview(true);
    const res = await apiSubmitReview(
      {
        productId: reviewTarget.productId,
        orderId: reviewTarget.orderId,
        rating,
        comment: comment.trim(),
        photos,
      },
      customerToken
    );
    setSubmittingReview(false);
    if (!res.ok || !res.review) {
      setReviewErr(isBn ? 'রিভিউ জমা দেওয়া যায়নি।' : 'Could not submit review.');
      return;
    }
    void fsSaveReview(res.review);
    onReviewCreated(res.review, res.product, res.reviews);
    setReviewMsg(t.reviewSubmitted);
    setComment('');
    setPhotos([]);
    setRating(5);
    setReviewTarget(null);
  };

  const headerTitle = reviewTarget
    ? t.writeReview
    : editingAddrId !== null
      ? editingAddrId === '__new__'
        ? isBn
          ? 'নতুন ঠিকানা'
          : 'Add Address'
        : isBn
          ? 'ঠিকানা সম্পাদনা'
          : 'Edit Address'
      : subView === 'settings'
        ? isBn
          ? 'সেটিংস'
          : 'Settings'
        : subView === 'account_info'
          ? isBn
            ? 'অ্যাকাউন্ট তথ্য'
            : 'Account Information'
          : subView === 'addresses'
            ? isBn
              ? 'আমার ঠিকানা'
              : 'My Address'
            : subView === 'orders'
              ? t.myOrders
              : subView === 'wishlist'
                ? t.myWishlist
                : customer.name;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E38]/65 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#F8FAFC] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between bg-[#0B1E38] px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBack}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="truncate text-sm font-black">{headerTitle}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {subView === 'main' && (
              <button
                type="button"
                onClick={() => setSubView('settings')}
                aria-label="Settings"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <Settings className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4">
          {reviewMsg && (
            <p className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              {reviewMsg}
            </p>
          )}

          {reviewTarget ? (
            <form onSubmit={handleSubmitReview} className="space-y-4 rounded-2xl bg-white p-4">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">{t.writeReview}</p>
                <p className="mt-0.5 text-sm font-black text-[#0B1E38]">{reviewTarget.productTitle}</p>
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} type="button" onClick={() => setRating(s)} className="cursor-pointer">
                    <Star
                      className={`h-8 w-8 ${
                        s <= rating ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={3}
                maxLength={800}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t.reviewCommentPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none focus:border-[#0B1E38]"
              />
              <div className="flex flex-wrap items-center gap-2">
                {photos.map((ph, idx) => (
                  <div key={idx} className="relative h-14 w-14 overflow-hidden rounded-xl border">
                    <img src={ph} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-white"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
                {photos.length < 3 && (
                  <label className="flex h-14 w-14 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-slate-500">
                    <Camera className="h-4 w-4" />
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoUpload} />
                  </label>
                )}
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                {isBn
                  ? `সর্বোচ্চ ৩টি ছবি (প্রতিটি স্বয়ংক্রিয়ভাবে ≤ ১২০ KB হবে) • (${formatLocalizedNumber(photos.length, lang)}/৩)`
                  : `Up to 3 photos (auto-compressed ≤ 120 KB each) • (${photos.length}/3)`}
              </p>
              {reviewErr && <p className="text-xs font-bold text-rose-600">{reviewErr}</p>}
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full cursor-pointer rounded-xl bg-[#F85606] py-3 text-sm font-black text-white"
              >
                {submittingReview ? '...' : t.submitReview}
              </button>
            </form>
          ) : subView === 'main' ? (
            /* Daraz-style Customer Account Dashboard */
            <div className="space-y-3">
              {/* Profile Header Card */}
              <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#0B1E38] to-[#16335b] p-4 text-white">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F85606] text-lg font-black">
                    {customer.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-base font-black">{customer.name}</p>
                    <p className="text-[11px] text-slate-300">
                      {customer.phone || customer.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSubView('wishlist')}
                  className="flex cursor-pointer flex-col items-center rounded-xl bg-white/10 px-3 py-1.5 text-[10px] font-bold hover:bg-white/20"
                >
                  <Heart className="h-4 w-4 text-rose-400" />
                  <span>{wishlistProducts.length}</span>
                </button>
              </div>

              {/* My Orders 5-Icon Status Row */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#0B1E38]">{t.myOrders}</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter('all');
                      setSubView('orders');
                    }}
                    className="inline-flex cursor-pointer items-center text-[11px] font-bold text-[#F85606]"
                  >
                    {isBn ? 'সব অর্ডার' : 'View All Orders'}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {[
                    { id: 'to_pay' as const, label: isBn ? 'পেমেন্ট বাকি' : 'To Pay', icon: Wallet, count: countByBucket.to_pay },
                    { id: 'order_confirmed' as const, label: isBn ? 'কনফার্মড' : 'Order Confirmed', icon: Package, count: countByBucket.order_confirmed },
                    { id: 'shipment' as const, label: isBn ? 'শিপমেন্ট' : 'Shipment', icon: Truck, count: countByBucket.shipment },
                    { id: 'to_review' as const, label: isBn ? 'রিভিউ দিন' : 'To Review', icon: Star, count: countByBucket.to_review },
                    { id: 'returns' as const, label: isBn ? 'রিটার্ন' : 'Returns', icon: RotateCcw, count: countByBucket.returns },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setOrderFilter(item.id);
                          setSubView('orders');
                        }}
                        className="relative flex cursor-pointer flex-col items-center gap-1 rounded-xl p-1.5 text-center transition hover:bg-slate-50"
                      >
                        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-[#F85606]">
                          <Icon className="h-4 w-4" />
                          {item.count > 0 && (
                            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-black text-white">
                              {item.count}
                            </span>
                          )}
                        </span>
                        <span className="line-clamp-2 text-[9px] font-extrabold leading-tight text-[#0B1E38]">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Active Parcel Card */}
                {activeParcel && (
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter('all');
                      setSubView('orders');
                    }}
                    className="mt-3 flex w-full cursor-pointer items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-left"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <Truck className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-black text-emerald-900">
                        {isBn ? 'সক্রিয় পার্সেল' : 'Active Parcel'} #{activeParcel.orderId}
                      </p>
                      <p className="truncate text-[10px] font-semibold text-emerald-700">
                        {activeParcel.status} • ৳{activeParcel.total}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-emerald-700" />
                  </button>
                )}
              </div>

              {/* Utility Shortcuts */}
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:grid-cols-5">
                {[
                  ...(affiliateEnabled
                    ? [
                        {
                          label: isBn ? 'মাই অ্যাফিলিয়েটস' : 'My Affiliates',
                          icon: BadgePercent,
                          color: 'bg-orange-50 text-[#F85606]',
                          action: () => {
                            if (onOpenAffiliates) {
                              onClose();
                              onOpenAffiliates();
                            }
                          },
                        },
                      ]
                    : []),
                  {
                    label: isBn ? 'ঠিকানা' : 'Address Book',
                    icon: MapPin,
                    color: 'bg-blue-50 text-blue-600',
                    action: () => setSubView('addresses'),
                  },
                  {
                    label: isBn ? 'মেসেজ / চ্যাট' : 'Customer Care',
                    icon: MessageCircle,
                    color: 'bg-emerald-50 text-emerald-600',
                    action: () => {
                      if (onOpenMessages) {
                        onClose();
                        onOpenMessages();
                      }
                    },
                  },
                  {
                    label: isBn ? 'উইশলিস্ট' : 'Wishlist',
                    icon: Heart,
                    color: 'bg-rose-50 text-rose-500',
                    action: () => setSubView('wishlist'),
                  },
                  {
                    label: isBn ? 'সেটিংস' : 'Settings',
                    icon: Settings,
                    color: 'bg-slate-100 text-[#0B1E38]',
                    action: () => setSubView('settings'),
                  },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={s.action}
                      className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 transition hover:bg-slate-50"
                    >
                      <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${s.color}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-center text-[10px] font-extrabold leading-tight text-[#0B1E38]">
                        {s.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Recently Viewed */}
              {recentlyViewedProducts.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                  <h3 className="mb-2.5 text-xs font-black text-[#0B1E38]">
                    {isBn ? 'সম্প্রতি দেখা পণ্য' : 'Recently Viewed'}
                  </h3>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {recentlyViewedProducts.map((p) => {
                      const { effectivePrice } = getProductPricing(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenProduct(p);
                          }}
                          className="w-24 shrink-0 cursor-pointer rounded-xl border border-slate-100 bg-[#F8FAFC] p-1.5 text-left"
                        >
                          <div className="aspect-square overflow-hidden rounded-lg bg-white">
                            {p.images?.[0] ? (
                              <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <span className="flex h-full items-center justify-center text-xl">
                                {p.emoji || '🎁'}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-[10px] font-bold text-[#0B1E38]">
                            {getLocalizedProductTitle(p, lang)}
                          </p>
                          <p className="text-[11px] font-black text-[#F85606] tabular-nums">
                            ৳{effectivePrice}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : subView === 'settings' ? (
            /* < Settings Menu */
            <div className="space-y-3">
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {[
                  {
                    label: isBn ? 'অ্যাকাউন্ট তথ্য' : 'Account Information',
                    icon: User,
                    onClick: () => setSubView('account_info'),
                  },
                  {
                    label: isBn ? 'ঠিকানা বই (Address Book)' : 'Address Book',
                    icon: MapPin,
                    onClick: () => setSubView('addresses'),
                  },
                  {
                    label: isBn ? 'মেসেজ ও সাপোর্ট' : 'Messages',
                    icon: MessageCircle,
                    onClick: () => {
                      if (onOpenMessages) {
                        onClose();
                        onOpenMessages();
                      }
                    },
                  },
                  {
                    label: isBn ? 'দেশ: বাংলাদেশ' : 'Country: Bangladesh',
                    icon: Globe,
                    onClick: () => {},
                  },
                  {
                    label: isBn ? 'ভাষা: বাংলা (English এ বদলান)' : 'Language: English (Switch to বাংলা)',
                    icon: Globe,
                    onClick: () => onLanguageChange?.(lang === 'bn' ? 'en' : 'bn'),
                  },
                  {
                    label: isBn ? 'অ্যাকাউন্ট নিরাপত্তা' : 'Account Security',
                    icon: Shield,
                    onClick: () => {
                      setShowPwdForm(true);
                      setSubView('account_info');
                    },
                  },
                  {
                    label: isBn ? 'পেমেন্ট অপশন' : 'Payment Options',
                    icon: CreditCard,
                    onClick: () => {},
                  },
                  {
                    label: isBn ? 'সহায়তা কেন্দ্র' : 'Help Center & Policies',
                    icon: HelpCircle,
                    onClick: () => {},
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <button
                      key={row.label}
                      type="button"
                      onClick={row.onClick}
                      className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-extrabold text-[#0B1E38] hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-[#F85606]" />
                        {row.label}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3 text-xs font-black text-rose-600 shadow-xs hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                {t.logout}
              </button>
            </div>
          ) : subView === 'account_info' ? (
            /* < Account Information */
            <div className="space-y-3">
              <form
                onSubmit={handleSaveProfile}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">{t.fullName}</label>
                  <input
                    type="text"
                    required
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#F85606]"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">{t.mobileOptionalNote}</label>
                    <input
                      type="tel"
                      value={pPhone}
                      onChange={(e) => setPPhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#F85606]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">{t.emailOptionalNote}</label>
                    <input
                      type="email"
                      value={pEmail}
                      onChange={(e) => setPEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#F85606]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                      {isBn ? 'লিঙ্গ' : 'Gender'}
                    </label>
                    <select
                      value={pGender}
                      onChange={(e) => setPGender(e.target.value as '' | 'Male' | 'Female' | 'Other')}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold outline-none"
                    >
                      <option value="">{isBn ? 'নির্বাচন করুন' : 'Select'}</option>
                      <option value="Male">{isBn ? 'পুরুষ' : 'Male'}</option>
                      <option value="Female">{isBn ? 'মহিলা' : 'Female'}</option>
                      <option value="Other">{isBn ? 'অন্যান্য' : 'Other'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                      {isBn ? 'জন্মদিন' : 'Birthday'}
                    </label>
                    <input
                      type="date"
                      value={pBirthday}
                      onChange={(e) => setPBirthday(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold outline-none"
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5">
                  <span className="text-xs font-extrabold text-[#0B1E38]">
                    {isBn ? 'কুইক লগইন চালু রাখুন' : 'Enable Quick Login'}
                  </span>
                  <input
                    type="checkbox"
                    checked={pQuickLogin}
                    onChange={(e) => setPQuickLogin(e.target.checked)}
                    className="h-4 w-4 accent-[#F85606]"
                  />
                </label>
                {profileMsg && <p className="text-xs font-bold text-emerald-700">{profileMsg}</p>}
                {profileErr && <p className="text-xs font-bold text-rose-600">{profileErr}</p>}
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full cursor-pointer rounded-xl bg-[#0B1E38] py-3 text-xs font-black text-white"
                >
                  {savingProfile ? '...' : t.saveProfile}
                </button>
              </form>

              {/* Change Password Section */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <button
                  type="button"
                  onClick={() => setShowPwdForm((v) => !v)}
                  className="flex w-full cursor-pointer items-center justify-between text-xs font-black text-[#0B1E38]"
                >
                  <span className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-[#F85606]" />
                    {isBn ? 'পাসওয়ার্ড পরিবর্তন করুন' : 'Change Password'}
                  </span>
                  <ChevronRight className={`h-4 w-4 transition ${showPwdForm ? 'rotate-90' : ''}`} />
                </button>
                {showPwdForm && (
                  <form onSubmit={handleChangePassword} className="mt-3 space-y-2.5">
                    <input
                      type="password"
                      required
                      value={curPwd}
                      onChange={(e) => setCurPwd(e.target.value)}
                      placeholder={isBn ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#F85606]"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      placeholder={isBn ? 'নতুন পাসওয়ার্ড (ন্যূনতম ৬ অক্ষর)' : 'New Password (min 6 chars)'}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#F85606]"
                    />
                    {pwdMsg && (
                      <p className={`text-xs font-bold ${pwdMsg.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {pwdMsg.text}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={savingPwd}
                      className="w-full cursor-pointer rounded-xl bg-[#F85606] py-2.5 text-xs font-black text-white"
                    >
                      {savingPwd ? '...' : isBn ? 'পাসওয়ার্ড আপডেট করুন' : 'Update Password'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          ) : subView === 'addresses' ? (
            /* < My Address */
            editingAddrId !== null ? (
              <form
                onSubmit={handleSaveAddress}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex gap-2">
                  {(['HOME', 'OFFICE', 'OTHER'] as const).map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setALabel(lbl)}
                      className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-black ${
                        aLabel === lbl ? 'bg-[#0B1E38] text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  placeholder={isBn ? 'সম্পূর্ণ নাম *' : 'Full Name *'}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold outline-none"
                />
                <input
                  type="tel"
                  required
                  value={aPhone}
                  onChange={(e) => setAPhone(e.target.value)}
                  placeholder="01XXXXXXXXX *"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={aCity}
                    onChange={(e) => {
                      const nc = e.target.value;
                      setACity(nc);
                      const nz = getThanasForDivision(nc)[0] || '';
                      setAZone(nz);
                      setAArea(getAreasForThana(nc, nz)[0] || '');
                    }}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-2 py-2 text-[11px] font-bold"
                  >
                    {BD_DIVISIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={aZone}
                    onChange={(e) => {
                      const nz = e.target.value;
                      setAZone(nz);
                      setAArea(getAreasForThana(aCity, nz)[0] || '');
                    }}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-2 py-2 text-[11px] font-bold"
                  >
                    {zones.map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                  <select
                    value={aArea}
                    onChange={(e) => setAArea(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-2 py-2 text-[11px] font-bold"
                  >
                    {areas.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  value={aStreet}
                  onChange={(e) => setAStreet(e.target.value)}
                  placeholder={isBn ? 'বাসা নং, রোড নং, বিস্তারিত ঠিকানা *' : 'House/flat, road, street address *'}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none"
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#0B1E38]">
                  <input
                    type="checkbox"
                    checked={aDefault}
                    onChange={(e) => setADefault(e.target.checked)}
                    className="h-4 w-4 accent-[#F85606]"
                  />
                  {isBn ? 'ডিফল্ট শিপিং ঠিকানা হিসেবে সেট করুন' : 'Set as default shipping & billing address'}
                </label>
                {addrMsg && <p className="text-xs font-bold text-rose-600">{addrMsg}</p>}
                <button
                  type="submit"
                  disabled={savingAddr}
                  className="w-full cursor-pointer rounded-xl bg-[#F85606] py-3 text-xs font-black text-white"
                >
                  {savingAddr ? '...' : isBn ? 'ঠিকানা সংরক্ষণ করুন' : 'Save Address'}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={openNewAddress}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#F85606]/50 bg-orange-50/40 py-3 text-xs font-black text-[#F85606]"
                >
                  <Plus className="h-4 w-4" />
                  {isBn ? 'নতুন ঠিকানা যোগ করুন' : 'Add address'}
                </button>
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-black text-[#0B1E38]">{addr.fullName}</span>
                          <span className="text-[11px] font-bold text-slate-500">{addr.phone}</span>
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-black text-blue-700">
                            {addr.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {addr.address}, {addr.area ? `${addr.area}, ` : ''}{addr.zone}, {addr.city}
                        </p>
                        {addr.isDefault && (
                          <span className="mt-1.5 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                            {isBn ? 'ডিফল্ট শিপিং ঠিকানা' : 'Default shipping & billing address'}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditAddress(addr)}
                          className="cursor-pointer rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-black text-[#0B1E38]"
                        >
                          {isBn ? 'এডিট' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="cursor-pointer rounded-lg bg-rose-50 p-1.5 text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : subView === 'orders' ? (
            <div className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'all' as const, label: 'All' },
                  { id: 'to_pay' as const, label: 'To Pay' },
                  { id: 'order_confirmed' as const, label: 'Order Confirmed' },
                  { id: 'shipment' as const, label: 'Shipment' },
                  { id: 'to_receive' as const, label: 'To Receive' },
                  { id: 'to_review' as const, label: 'To Review' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOrderFilter(f.id)}
                    className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-extrabold ${
                      orderFilter === f.id
                        ? 'bg-[#F85606] text-white'
                        : 'border border-slate-200 bg-white text-[#0B1E38]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {loadingOrders ? (
                <p className="py-8 text-center text-xs font-bold text-slate-500">
                  {isBn ? 'অর্ডার লোড হচ্ছে...' : 'Loading orders...'}
                </p>
              ) : filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white py-10 text-center">
                  <Package className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-2 text-sm font-black text-[#0B1E38]">{t.noPastOrders}</p>
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <div key={order.orderId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] px-3.5 py-2 text-xs">
                      <span className="font-black text-[#0B1E38]">#{order.orderId}</span>
                      <span className="text-[10px] font-semibold text-slate-500">{order.date}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-black text-white ${
                          /cancel|বাতিল/i.test(order.status || '') ? 'bg-red-600' : 'bg-[#0B1E38]'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    {/cancel|বাতিল/i.test(order.status || '') && (
                      <div className="border-b border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                        <div className="font-black text-red-800">
                          {isBn
                            ? 'অ্যাডমিন কর্তৃক অর্ডারটি বাতিল করা হয়েছে (Order Cancelled by Admin)'
                            : 'Order Cancelled by Admin'}
                        </div>
                        <div className="mt-0.5 text-[11px] font-bold text-red-700">
                          {isBn ? 'কারণ: ' : 'Reason: '}
                          {order.cancelReason ||
                            (isBn ? 'প্রশাসনিক কারণে বাতিল করা হয়েছে।' : 'Cancelled by store administrator.')}
                        </div>
                      </div>
                    )}
                    <div className="divide-y divide-slate-100 p-3">
                      {order.items.map((item, idx) => {
                        const isDeliveredOrder =
                          String(order.status || '').trim().toLowerCase() === 'delivered';
                        const alreadyReviewed = reviews.some(
                          (r) =>
                            Number(r.productId) === Number(item.id) &&
                            ((r.orderId && r.orderId === order.orderId) ||
                              (customer?.customerId && r.customerId === customer.customerId))
                        );
                        return (
                          <div key={idx} className="flex items-center justify-between gap-2 py-1.5">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-extrabold text-[#0B1E38]">{item.title}</p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                ৳{formatLocalizedNumber(item.price, lang)} × {formatLocalizedNumber(item.qty, lang)}
                              </p>
                            </div>
                            {isDeliveredOrder &&
                              (alreadyReviewed ? (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                                  <Star className="h-3 w-3 fill-emerald-500 text-emerald-500" />
                                  {isBn ? 'রিভিউ দেওয়া হয়েছে' : 'Reviewed'}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReviewTarget({
                                      productId: item.id,
                                      productTitle: item.title,
                                      orderId: order.orderId,
                                    })
                                  }
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#F85606] px-2.5 py-1 text-[10px] font-black text-white"
                                >
                                  <Star className="h-3 w-3 fill-white" />
                                  {t.writeReview}
                                </button>
                              ))}
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-xs font-black">
                      <span>{t.total}</span>
                      <span className="text-[#F85606] tabular-nums">
                        ৳{formatLocalizedNumber(order.total, lang)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : wishlistProducts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-10 text-center">
              <Heart className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm font-black text-[#0B1E38]">{t.wishlistEmpty}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {wishlistProducts.map((p) => {
                const { effectivePrice } = getProductPricing(p);
                return (
                  <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProduct(p);
                      }}
                      className="h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#F8FAFC]"
                    >
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-2xl">{p.emoji || '🎁'}</span>
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-[#0B1E38]">
                        {getLocalizedProductTitle(p, lang)}
                      </p>
                      <p className="mt-0.5 text-xs font-black text-[#F85606] tabular-nums">
                        ৳{effectivePrice}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAddToCart(p)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0B1E38] px-2.5 py-1 text-[10px] font-extrabold text-white"
                        >
                          <ShoppingCart className="h-3 w-3" />
                          {t.addToCart}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(p)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-rose-50 text-rose-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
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
