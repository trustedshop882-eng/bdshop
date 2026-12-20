import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgePercent,
  Bell,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdminNotificationItem,
  AffiliateAccount,
  AffiliateWithdrawalRequest,
  ChatSettings,
  ChatThread,
  StoreSettings,
  WeightSlab,
} from '../types';
import {
  apiAdminGetAffiliates,
  apiAdminGetMessages,
  apiAdminMarkNotificationsRead,
  apiAdminProcessWithdrawal,
  apiAdminReplyMessage,
  apiAdminUpdateAffiliateStatus,
} from '../utils/apiExtended';
import {
  DEFAULT_WEIGHT_SLABS,
  compressImageClient,
  getEffectiveWeightSlabs,
} from '../utils/helpers';
import { getDefaultCategoryPhoto } from './CategoryIconStrip';

/* ---------- 1. Admin Delivery Charges Card (Weight-Based Slabs) ---------- */
export const AdminDeliveryChargesCard: React.FC<{
  settings: StoreSettings;
  onSave: (partial: Partial<StoreSettings>) => Promise<void>;
  onBack?: () => void;
}> = ({ settings, onSave, onBack }) => {
  const [inside, setInside] = useState(String(settings.insideCharge ?? 60));
  const [outside, setOutside] = useState(String(settings.outsideCharge ?? 120));
  const [freeMin, setFreeMin] = useState(String(settings.freeDeliveryMinAmount ?? 1000));
  const [defaultBaseWeight, setDefaultBaseWeight] = useState(
    String(settings.defaultBaseWeightKg ?? 0.5)
  );
  const [extraKgInside, setExtraKgInside] = useState(String(settings.extraKgInsideCharge ?? 20));
  const [extraKgOutside, setExtraKgOutside] = useState(String(settings.extraKgOutsideCharge ?? 30));
  const [slabs, setSlabs] = useState<WeightSlab[]>(() => getEffectiveWeightSlabs(settings));
  const [postOfficeEnabled, setPostOfficeEnabled] = useState(settings.postOfficeEnabled !== false);
  const [postOfficeUpTo1Kg, setPostOfficeUpTo1Kg] = useState(
    String(settings.postOfficeUpTo1KgCharge ?? 30)
  );
  const [postOffice1To6Kg, setPostOffice1To6Kg] = useState(
    String(settings.postOffice1To6KgCharge ?? 60)
  );
  const [postOfficeExtraKg, setPostOfficeExtraKg] = useState(
    String(settings.postOfficeExtraKgCharge ?? 15)
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSlabs(getEffectiveWeightSlabs(settings));
    setPostOfficeEnabled(settings.postOfficeEnabled !== false);
    setPostOfficeUpTo1Kg(String(settings.postOfficeUpTo1KgCharge ?? 30));
    setPostOffice1To6Kg(String(settings.postOffice1To6KgCharge ?? 60));
    setPostOfficeExtraKg(String(settings.postOfficeExtraKgCharge ?? 15));
  }, [settings]);

  const updateSlab = (index: number, patch: Partial<WeightSlab>) => {
    setSlabs((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const handleAddSlab = () => {
    const lastMax = slabs.length > 0 ? slabs[slabs.length - 1].maxWeightKg : 0;
    setSlabs((prev) => [
      ...prev,
      {
        id: `slab_${Date.now().toString(36)}_${prev.length}`,
        minWeightKg: lastMax,
        maxWeightKg: Number((lastMax + 1).toFixed(2)),
        insideCharge: Math.max(0, Math.round(Number(inside) || 60)),
        outsideCharge: Math.max(0, Math.round(Number(outside) || 120)),
      },
    ]);
  };

  const handleRemoveSlab = (index: number) => {
    if (slabs.length <= 1) return;
    setSlabs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleResetSlabs = () => {
    setSlabs(DEFAULT_WEIGHT_SLABS.map((s) => ({ ...s })));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const cleanedSlabs: WeightSlab[] = slabs
      .map((s, idx) => ({
        id: s.id || `slab_${idx + 1}`,
        minWeightKg: Math.max(0, Number(s.minWeightKg) || 0),
        maxWeightKg: Math.max(0.1, Number(s.maxWeightKg) || 0.5),
        insideCharge: Math.max(0, Math.round(Number(s.insideCharge) || 0)),
        outsideCharge: Math.max(0, Math.round(Number(s.outsideCharge) || 0)),
      }))
      .sort((a, b) => a.minWeightKg - b.minWeightKg || a.maxWeightKg - b.maxWeightKg);

    const firstSlab = cleanedSlabs[0];
    await onSave({
      insideLabel: 'Inside Chattogram',
      insideLabelEn: 'Inside Chattogram',
      insideLabelBn: 'চট্টগ্রামের ভেতরে',
      outsideLabel: 'Outside Chattogram',
      outsideLabelEn: 'Outside Chattogram',
      outsideLabelBn: 'চট্টগ্রামের বাইরে',
      insideCharge: Math.max(0, Math.round(Number(inside) || firstSlab?.insideCharge || 60)),
      outsideCharge: Math.max(0, Math.round(Number(outside) || firstSlab?.outsideCharge || 120)),
      freeDeliveryMinAmount: Math.max(0, Math.round(Number(freeMin) || 0)),
      defaultBaseWeightKg: Math.max(0.1, Number(defaultBaseWeight) || 0.5),
      extraKgInsideCharge: Math.max(0, Math.round(Number(extraKgInside) || 20)),
      extraKgOutsideCharge: Math.max(0, Math.round(Number(extraKgOutside) || 30)),
      weightSlabs: cleanedSlabs,
      postOfficeEnabled,
      postOfficeUpTo1KgCharge: Math.max(0, Math.round(Number(postOfficeUpTo1Kg) || 0)),
      postOffice1To6KgCharge: Math.max(0, Math.round(Number(postOffice1To6Kg) || 0)),
      postOfficeExtraKgCharge: Math.max(0, Math.round(Number(postOfficeExtraKg) || 0)),
      postofficeCharge: Math.max(0, Math.round(Number(postOfficeUpTo1Kg) || 30)),
    });
    setSaving(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        )}
        <div>
          <h2 className="text-lg font-black text-[#0B1E38]">Delivery Management &amp; Weight Slabs</h2>
          <p className="text-xs text-slate-500">
            Configure automatic weight-based delivery charges (Inside/Outside City) &amp; free delivery threshold
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-[#0B1E38]">
              <Truck className="h-3.5 w-3.5 text-[#F85606]" />
              Base Inside City (৳)
            </label>
            <input
              type="number"
              min={0}
              value={inside}
              onChange={(e) => setInside(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-black text-[#0B1E38] outline-none focus:border-[#F85606]"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-[#0B1E38]">
              <Truck className="h-3.5 w-3.5 text-[#0B1E38]" />
              Base Outside City (৳)
            </label>
            <input
              type="number"
              min={0}
              value={outside}
              onChange={(e) => setOutside(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-black text-[#0B1E38] outline-none focus:border-[#F85606]"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-emerald-700">
              Free Delivery Min Order (৳)
            </label>
            <input
              type="number"
              min={0}
              value={freeMin}
              onChange={(e) => setFreeMin(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-black text-emerald-700 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-[#0B1E38]">
              Default Base Weight (kg)
            </label>
            <input
              type="number"
              min={0.1}
              step="0.1"
              value={defaultBaseWeight}
              onChange={(e) => setDefaultBaseWeight(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-black text-[#0B1E38] outline-none focus:border-[#F85606]"
            />
          </div>
        </div>

        {/* Dynamic Weight-Slab Table */}
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[#0B1E38]">Weight-Based Charge Slabs</h3>
              <p className="text-[11px] text-slate-500">
                Checkout calculates Total Weight = Σ (Product Weight × Quantity) and matches the slab below.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleResetSlabs}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:text-[#0B1E38]"
              >
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={handleAddSlab}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#0B1E38] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#143056]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Slab
              </button>
            </div>
          </div>

          {/* Mobile-Friendly Card Layout (<640px) */}
          <div className="space-y-2.5 sm:hidden">
            {slabs.map((slab, idx) => (
              <div
                key={`slab-mobile-${idx}`}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#0B1E38]/10 px-2 py-0.5 text-[10px] font-black text-[#0B1E38]">
                    Slab #{idx + 1} ({slab.minWeightKg}–{slab.maxWeightKg} kg)
                  </span>
                  <button
                    type="button"
                    disabled={slabs.length <= 1}
                    onClick={() => handleRemoveSlab(idx)}
                    aria-label="Remove weight slab"
                    className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">
                      Min (kg)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={slab.minWeightKg}
                      onChange={(e) => updateSlab(idx, { minWeightKg: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold text-[#0B1E38]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">
                      Max (kg)
                    </span>
                    <input
                      type="number"
                      min={0.1}
                      step="0.1"
                      value={slab.maxWeightKg}
                      onChange={(e) => updateSlab(idx, { maxWeightKg: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold text-[#0B1E38]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-0.5 block text-[10px] font-bold uppercase text-[#F85606]">
                      Inside City (৳)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={slab.insideCharge}
                      onChange={(e) => updateSlab(idx, { insideCharge: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-black text-[#F85606]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-0.5 block text-[10px] font-bold uppercase text-[#0B1E38]">
                      Outside City (৳)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={slab.outsideCharge}
                      onChange={(e) => updateSlab(idx, { outsideCharge: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-black text-[#0B1E38]"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Layout (sm+) */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white sm:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Min (kg)</th>
                  <th className="px-3 py-2.5">Max (kg)</th>
                  <th className="px-3 py-2.5">Inside City (৳)</th>
                  <th className="px-3 py-2.5">Outside City (৳)</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slabs.map((slab, idx) => (
                  <tr key={`slab-${idx}`}>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        value={slab.minWeightKg}
                        onChange={(e) => updateSlab(idx, { minWeightKg: Number(e.target.value) })}
                        className="w-20 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-bold text-[#0B1E38]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0.1}
                        step="0.1"
                        value={slab.maxWeightKg}
                        onChange={(e) => updateSlab(idx, { maxWeightKg: Number(e.target.value) })}
                        className="w-20 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-bold text-[#0B1E38]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={slab.insideCharge}
                        onChange={(e) => updateSlab(idx, { insideCharge: Number(e.target.value) })}
                        className="w-24 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-black text-[#F85606]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={slab.outsideCharge}
                        onChange={(e) => updateSlab(idx, { outsideCharge: Number(e.target.value) })}
                        className="w-24 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-black text-[#0B1E38]"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        disabled={slabs.length <= 1}
                        onClick={() => handleRemoveSlab(idx)}
                        aria-label="Remove weight slab"
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-black text-[#0B1E38]">
                Per Extra KG — Inside City (৳/kg)
              </label>
              <input
                type="number"
                min={0}
                value={extraKgInside}
                onChange={(e) => setExtraKgInside(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-[#F85606]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black text-[#0B1E38]">
                Per Extra KG — Outside City (৳/kg)
              </label>
              <input
                type="number"
                min={0}
                value={extraKgOutside}
                onChange={(e) => setExtraKgOutside(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-[#0B1E38]"
              />
            </div>
          </div>
        </div>

        {/* Post Office Delivery (Bangladesh Post) Settings Card */}
        <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[#0B1E38]">
                Post Office Delivery (Bangladesh Post)
              </h3>
              <p className="text-[11px] text-slate-600">
                Checkout automatically enforces Cash on Delivery (COD) whenever a customer chooses Post Office delivery.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-black text-[#0B1E38]">
              <input
                type="checkbox"
                checked={postOfficeEnabled}
                onChange={(e) => setPostOfficeEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#0B1E38]"
              />
              <span>{postOfficeEnabled ? 'Enabled' : 'Disabled'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-black text-[#0B1E38]">
                Up to 1 kg Charge (৳)
              </label>
              <input
                type="number"
                min={0}
                value={postOfficeUpTo1Kg}
                onChange={(e) => setPostOfficeUpTo1Kg(e.target.value)}
                className="w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-black text-[#0B1E38] outline-none focus:border-[#0B1E38]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black text-[#0B1E38]">
                Above 1 kg up to 6 kg Charge (৳)
              </label>
              <input
                type="number"
                min={0}
                value={postOffice1To6Kg}
                onChange={(e) => setPostOffice1To6Kg(e.target.value)}
                className="w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-black text-[#0B1E38] outline-none focus:border-[#0B1E38]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black text-[#0B1E38]">
                Per Extra KG above 6 kg (৳)
              </label>
              <input
                type="number"
                min={0}
                value={postOfficeExtraKg}
                onChange={(e) => setPostOfficeExtraKg(e.target.value)}
                className="w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-black text-[#0B1E38] outline-none focus:border-[#0B1E38]"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#F85606] px-5 py-2.5 text-xs font-black text-white shadow-sm hover:bg-[#e14b04]"
        >
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
};

/* ---------- 2. Admin Category Photos Manager ---------- */
export const AdminCategoryIconsManager: React.FC<{
  categories: string[];
  settings: StoreSettings;
  onSave: (partial: Partial<StoreSettings>) => Promise<void>;
  onBack?: () => void;
}> = ({ categories, settings, onSave, onBack }) => {
  const [images, setImages] = useState<Record<string, string>>(settings.categoryImages || {});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    setImages(settings.categoryImages || {});
  }, [settings.categoryImages]);

  const handleUpload = async (cat: string, file: File) => {
    setUploadStatus((prev) => ({ ...prev, [cat]: 'Compressing...' }));
    try {
      const { dataUrl, sizeKB } = await compressImageClient(file, {
        maxDimension: 600,
        maxBytes: 98 * 1024,
        initialQuality: 0.82,
      });
      setImages((prev) => ({ ...prev, [cat]: dataUrl }));
      setUploadStatus((prev) => ({ ...prev, [cat]: `Compressed (${sizeKB} KB)` }));
    } catch {
      setUploadStatus((prev) => ({ ...prev, [cat]: 'Failed to process image' }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave({ categoryImages: images });
    setSaving(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
          )}
          <div>
            <h2 className="text-lg font-black text-[#0B1E38]">Category Circular Photos</h2>
            <p className="text-xs text-slate-500">
              Upload a real photo (auto-compressed under 100 KB) or paste an image URL for any category circle
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F85606] px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-[#e14b04] disabled:opacity-60"
        >
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Category Photos'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const val = images[cat] || '';
          const defaultPhoto = getDefaultCategoryPhoto(cat);
          const previewSrc = val || defaultPhoto || '';
          const statusMsg = uploadStatus[cat];
          return (
            <div key={cat} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 bg-gradient-to-br from-orange-50 to-slate-100 shadow-xs">
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt={cat}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <Sparkles className="h-5 w-5 text-[#F85606]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-black text-[#0B1E38]">{cat}</p>
                  <p className="text-[10px] font-bold text-slate-500">
                    {val
                      ? 'Custom Photo Active'
                      : defaultPhoto
                        ? 'Default Realistic Photo'
                        : 'Auto Fallback Icon'}
                  </p>
                  {statusMsg ? (
                    <p
                      className={`mt-0.5 text-[10px] font-bold ${
                        statusMsg.startsWith('Failed') ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {statusMsg}
                    </p>
                  ) : null}
                </div>
              </div>
              <input
                type="url"
                value={val.startsWith('data:') ? '' : val}
                onChange={(e) => {
                  setImages((prev) => ({ ...prev, [cat]: e.target.value }));
                  setUploadStatus((prev) => ({ ...prev, [cat]: '' }));
                }}
                placeholder="Paste image URL (or upload below)"
                className="mt-2.5 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] outline-none focus:border-[#F85606]"
              />
              <div className="mt-2 flex items-center gap-1.5">
                <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0B1E38] px-2 py-1.5 text-[10px] font-black text-white transition hover:bg-[#16315a]">
                  <ImageIcon className="h-3 w-3" /> Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload(cat, f);
                      e.target.value = '';
                    }}
                  />
                </label>
                {val && (
                  <button
                    type="button"
                    onClick={() => {
                      setImages((prev) => {
                        const copy = { ...prev };
                        delete copy[cat];
                        return copy;
                      });
                      setUploadStatus((prev) => ({ ...prev, [cat]: '' }));
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-[10px] font-black text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" /> Reset
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- 3. Admin Affiliate Manager & Payouts ---------- */
export const AdminAffiliateManager: React.FC<{
  adminToken: string;
  settings: StoreSettings;
  onSaveSettings: (partial: Partial<StoreSettings>) => Promise<void>;
  onBack?: () => void;
}> = ({ adminToken, settings, onSaveSettings, onBack }) => {
  const [affiliates, setAffiliates] = useState<AffiliateAccount[]>([]);
  const [withdrawals, setWithdrawals] = useState<AffiliateWithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(false);

  const [enabled, setEnabled] = useState(settings.affiliateEnabled !== false);
  const [defComm, setDefComm] = useState(String(settings.affiliateDefaultCommission ?? 10));
  const [minW, setMinW] = useState(String(settings.affiliateMinWithdraw ?? 200));
  const [autoApp, setAutoApp] = useState(settings.affiliateAutoApprove !== false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiAdminGetAffiliates(adminToken);
    if (res?.ok) {
      setAffiliates(res.affiliates || []);
      setWithdrawals(res.withdrawals || []);
    }
    setLoading(false);
  }, [adminToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      affiliateEnabled: enabled,
      affiliateDefaultCommission: Math.max(0, Math.min(80, Number(defComm) || 10)),
      affiliateMinWithdraw: Math.max(50, Math.round(Number(minW) || 200)),
      affiliateAutoApprove: autoApp,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  const handleStatus = async (memberId: string, status: 'approved' | 'rejected') => {
    const res = await apiAdminUpdateAffiliateStatus(memberId, status, adminToken);
    if (res.ok && res.account) {
      setAffiliates((prev) => prev.map((a) => (a.memberId === memberId ? res.account! : a)));
    }
  };

  const handlePayout = async (id: string, status: 'Paid' | 'Rejected') => {
    const res = await apiAdminProcessWithdrawal(id, status, adminToken);
    if (res.ok && res.withdrawal) {
      setWithdrawals((prev) => prev.map((w) => (w.id === id ? res.withdrawal! : w)));
      void load();
    }
  };

  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'Pending');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
          )}
          <div>
            <h2 className="text-lg font-black text-[#0B1E38]">Affiliate Program & Payouts</h2>
            <p className="text-xs text-slate-500">
              Global commission rate, member approvals & bKash/Nagad withdrawal requests
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-3 py-2 text-xs font-extrabold text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Master Toggle Switch */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 shadow-xs transition ${
          enabled
            ? 'border-emerald-300 bg-emerald-50/70'
            : 'border-slate-300 bg-slate-100/80'
        }`}
      >
        <div>
          <p className="text-sm font-black text-[#0B1E38]">
            Enable Reseller / Affiliate Program
          </p>
          <p className="text-xs font-medium text-slate-600">
            {enabled
              ? 'ON — Customers can see My Affiliates, share products, and earn commission.'
              : 'OFF — All reseller/affiliate links, tabs & modals are completely hidden from the storefront.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={async () => {
            const next = !enabled;
            setEnabled(next);
            await onSaveSettings({ affiliateEnabled: next });
            setSaved(true);
            window.setTimeout(() => setSaved(false), 1800);
          }}
          className={`relative inline-flex h-8 w-16 shrink-0 cursor-pointer items-center rounded-full p-1 transition ${
            enabled ? 'bg-emerald-600' : 'bg-slate-400'
          }`}
        >
          <span
            className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${
              enabled ? 'translate-x-8' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="flex items-center gap-2 text-xs font-black text-[#0B1E38]">
          <BadgePercent className="h-4 w-4 text-[#F85606]" />
          Affiliate Program Settings
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold">
            <span>Auto Approve</span>
            <input type="checkbox" checked={autoApp} onChange={(e) => setAutoApp(e.target.checked)} className="h-4 w-4 accent-[#F85606]" />
          </label>
          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-500">Default Commission %</label>
            <input
              type="number"
              min={0}
              max={80}
              value={defComm}
              onChange={(e) => setDefComm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-500">Min Withdrawal (৳)</label>
            <input
              type="number"
              min={50}
              value={minW}
              onChange={(e) => setMinW(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-black"
            />
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F85606] px-4 py-2 text-xs font-black text-white"
        >
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          {saved ? 'Saved!' : 'Save Affiliate Settings'}
        </button>
      </form>

      {/* Withdrawal Requests */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-black text-[#0B1E38]">
            <Wallet className="h-4 w-4 text-[#F85606]" />
            Withdrawal Requests ({pendingWithdrawals.length} pending)
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {withdrawals.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-400">No withdrawal requests yet.</p>
          ) : (
            withdrawals.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <p className="font-black text-[#0B1E38]">
                    {w.customerName} ({w.memberId}) —{' '}
                    <span className="text-[#F85606]">৳{w.amount}</span>
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {w.method}: <span className="font-mono font-bold text-[#0B1E38]">{w.phone}</span> •{' '}
                    {new Date(w.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {w.status === 'Pending' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handlePayout(w.id, 'Paid')}
                        className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-black text-white"
                      >
                        Mark Paid
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePayout(w.id, 'Rejected')}
                        className="cursor-pointer rounded-lg bg-rose-100 px-3 py-1.5 text-[11px] font-black text-rose-700"
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                        w.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {w.status}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Affiliates List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-4 py-3 text-xs font-black text-[#0B1E38]">
          Registered Affiliates ({affiliates.length})
        </div>
        <div className="divide-y divide-slate-100">
          {affiliates.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-400">No affiliates registered yet.</p>
          ) : (
            affiliates.map((a) => (
              <div key={a.memberId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <p className="font-black text-[#0B1E38]">
                    {a.customerName}{' '}
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">
                      {a.memberId}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Clicks: {a.clicks} • Credited: {a.creditedOrders} • Balance:{' '}
                    <strong className="text-emerald-700">৳{a.availableBalance}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                      a.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : a.status === 'rejected'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {a.status}
                  </span>
                  {a.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleStatus(a.memberId, 'approved')}
                      className="cursor-pointer rounded-lg bg-[#0B1E38] px-2.5 py-1 text-[10px] font-black text-white"
                    >
                      Approve
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------- 4. Admin Messages Hub ---------- */
export const AdminMessagesHub: React.FC<{
  adminToken: string;
  onBack?: () => void;
}> = ({ adminToken, onBack }) => {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'orders' | 'affiliate' | 'chats'>('all');
  const [activeThread, setActiveThread] = useState<ChatThread | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const res = await apiAdminGetMessages(adminToken);
    if (res?.ok) {
      setThreads(res.threads || []);
      setNotifications(res.notifications || []);
      if (activeThread) {
        const updated = (res.threads || []).find((t) => t.threadId === activeThread.threadId);
        if (updated) setActiveThread(updated);
      }
    }
  }, [adminToken, activeThread]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  const handleMarkAllRead = async () => {
    await apiAdminMarkNotificationsRead(adminToken);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    setSending(true);
    const res = await apiAdminReplyMessage(activeThread.threadId, replyText.trim(), adminToken);
    setSending(false);
    if (res.ok && res.thread) {
      setReplyText('');
      setActiveThread(res.thread);
      setThreads((prev) => prev.map((t) => (t.threadId === res.thread!.threadId ? res.thread! : t)));
    }
  };

  const filteredNotifs = notifications.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'orders') return n.type === 'order';
    if (filter === 'affiliate') return n.type === 'affiliate_withdrawal' || n.type === 'affiliate_signup';
    return false;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
          )}
          <h2 className="text-lg font-black text-[#0B1E38]">Messages & Alerts</h2>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0B1E38]"
          >
            Mark All Read
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="cursor-pointer rounded-xl bg-[#0B1E38] px-3 py-1.5 text-[11px] font-extrabold text-white"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'orders', label: 'Orders' },
            { id: 'affiliate', label: 'Affiliate Payouts' },
            { id: 'chats', label: 'Customer Chats' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              filter === t.id ? 'bg-[#F85606] text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeThread ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between bg-[#0B1E38] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveThread(null)}
                className="cursor-pointer rounded-full bg-white/10 p-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <div>
                <p className="text-xs font-black">{activeThread.customerName}</p>
                <p className="text-[10px] text-slate-300">{activeThread.customerPhone || 'Customer'}</p>
              </div>
            </div>
            <button type="button" onClick={() => setActiveThread(null)} className="cursor-pointer p-1">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto bg-[#F8FAFC] p-3.5">
            {activeThread.messages.map((m) => (
              <div key={m.id} className={`flex ${m.senderRole === 'admin' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs ${
                    m.senderRole === 'admin'
                      ? 'bg-[#0B1E38] text-white'
                      : 'border border-slate-200 bg-white text-[#0B1E38]'
                  }`}
                >
                  <p>{m.text}</p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={handleReply} className="flex gap-2 border-t border-slate-200 p-3">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write reply..."
              className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#F85606]"
            />
            <button
              type="submit"
              disabled={sending}
              className="flex cursor-pointer items-center gap-1 rounded-xl bg-[#F85606] px-4 py-2 text-xs font-black text-white"
            >
              <Send className="h-3.5 w-3.5" /> Reply
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-3">
          {filter !== 'chats' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 text-xs font-black text-[#0B1E38]">
                <Bell className="h-4 w-4 text-[#F85606]" /> Notifications
              </div>
              <div className="divide-y divide-slate-100">
                {filteredNotifs.length === 0 ? (
                  <p className="p-5 text-center text-xs text-slate-400">No notifications.</p>
                ) : (
                  filteredNotifs.slice(0, 20).map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 text-xs ${n.read ? 'bg-white' : 'bg-orange-50/50'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-[#0B1E38]">{n.title}</span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(n.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {(filter === 'all' || filter === 'chats') && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 text-xs font-black text-[#0B1E38]">
                <MessageCircle className="h-4 w-4 text-blue-600" /> Customer Chats ({threads.length})
              </div>
              <div className="divide-y divide-slate-100">
                {threads.length === 0 ? (
                  <p className="p-5 text-center text-xs text-slate-400">No customer chats yet.</p>
                ) : (
                  threads.map((th) => (
                    <button
                      key={th.threadId}
                      type="button"
                      onClick={() => setActiveThread(th)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-black text-[#0B1E38]">{th.customerName}</p>
                        <p className="truncate text-[11px] text-slate-500">{th.lastMessage}</p>
                      </div>
                      {th.unreadAdmin > 0 && (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white">
                          {th.unreadAdmin}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------- 5. Admin Chat Settings Card (for Me Tab) ---------- */
export const AdminChatSettingsCard: React.FC<{
  settings: StoreSettings;
  onSave: (partial: Partial<StoreSettings>) => Promise<void>;
  onBack?: () => void;
}> = ({ settings, onSave, onBack }) => {
  const initial: ChatSettings = settings.chatSettings || {
    workTime: '09:00 - 22:00',
    agentOnline: true,
    quickReplies: [
      'Thank you for contacting Trusted Shop!',
      'Inside Chattogram delivery is ৳60 (1-2 days).',
      'Outside Chattogram delivery is ৳120 (3-5 days).',
    ],
    autoReplyEnabled: true,
    autoReplyText: 'Hi! Thanks for messaging Trusted Shop. We will reply shortly.',
    floatingAlertEnabled: true,
    pushReminderEnabled: true,
  };
  const [cs, setCs] = useState<ChatSettings>(initial);
  const [quickDraft, setQuickDraft] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({ chatSettings: cs });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        )}
        <h2 className="text-lg font-black text-[#0B1E38]">Chat Settings</h2>
      </div>
      <form onSubmit={handleSave} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Work Time</label>
            <input
              type="text"
              value={cs.workTime}
              onChange={(e) => setCs({ ...cs, workTime: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
            />
          </div>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold">
            <span>Agent Online Status</span>
            <input
              type="checkbox"
              checked={cs.agentOnline}
              onChange={(e) => setCs({ ...cs, agentOnline: e.target.checked })}
              className="h-4 w-4 accent-emerald-600"
            />
          </label>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold">
          <span>Auto-Reply Enabled</span>
          <input
            type="checkbox"
            checked={cs.autoReplyEnabled}
            onChange={(e) => setCs({ ...cs, autoReplyEnabled: e.target.checked })}
            className="h-4 w-4 accent-[#F85606]"
          />
        </label>
        <textarea
          rows={2}
          value={cs.autoReplyText}
          onChange={(e) => setCs({ ...cs, autoReplyText: e.target.value })}
          className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
        />

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-[11px] font-bold">
            <span>Floating Alert</span>
            <input
              type="checkbox"
              checked={cs.floatingAlertEnabled}
              onChange={(e) => setCs({ ...cs, floatingAlertEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#F85606]"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-[11px] font-bold">
            <span>Push Reminder</span>
            <input
              type="checkbox"
              checked={cs.pushReminderEnabled}
              onChange={(e) => setCs({ ...cs, pushReminderEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#F85606]"
            />
          </label>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Quick Replies</label>
          <div className="mb-2 space-y-1.5">
            {cs.quickReplies.map((q, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-xs">
                <span className="truncate">{q}</span>
                <button
                  type="button"
                  onClick={() =>
                    setCs({ ...cs, quickReplies: cs.quickReplies.filter((_, idx) => idx !== i) })
                  }
                  className="cursor-pointer text-rose-500"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={quickDraft}
              onChange={(e) => setQuickDraft(e.target.value)}
              placeholder="Add quick reply..."
              className="flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (!quickDraft.trim()) return;
                setCs({ ...cs, quickReplies: [...cs.quickReplies, quickDraft.trim()] });
                setQuickDraft('');
              }}
              className="cursor-pointer rounded-lg bg-[#0B1E38] px-3 py-1.5 text-xs font-black text-white"
            >
              Add
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F85606] px-5 py-2.5 text-xs font-black text-white"
        >
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          {saved ? 'Saved!' : 'Save Chat Settings'}
        </button>
      </form>
    </div>
  );
};
