import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ImageOff,
  ImagePlus,
  Loader2,
  Megaphone,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DEFAULT_PROMO_BANNERS } from '../data/defaultPromoBanners';
import { PromoBannerSlide, StoreSettings } from '../types';
import { isValidHttpImageUrl, normalizeImageUrlInput, readImageUnder200KB } from '../utils/helpers';

interface AdminPromoBannersSectionProps {
  settingsDraft: StoreSettings;
  onChangeDraft: (next: StoreSettings) => void;
  onToast: (msg: string) => void;
  onSave?: () => void | Promise<void>;
  isSaving?: boolean;
}

export const AdminPromoBannersSection: React.FC<AdminPromoBannersSectionProps> = ({
  settingsDraft,
  onChangeDraft,
  onToast,
  onSave,
  isSaving = false,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const hasCustomSlides =
    Array.isArray(settingsDraft.promoBanners) && settingsDraft.promoBanners.length > 0;
  const slides: PromoBannerSlide[] = hasCustomSlides
    ? settingsDraft.promoBanners!
    : DEFAULT_PROMO_BANNERS.map((s) => ({ ...s, enabled: s.enabled !== false }));

  const safeActiveIdx = slides.length > 0 ? Math.min(activeSlideIdx, slides.length - 1) : 0;

  const bannerEnabled = settingsDraft.showBanner !== 'no';
  const announcementEnabled = settingsDraft.announcementEnabled !== false;

  const updateSlides = (next: PromoBannerSlide[]) => {
    onChangeDraft({ ...settingsDraft, promoBanners: next });
  };

  const handleLoadDefaults = () => {
    updateSlides(DEFAULT_PROMO_BANNERS.map((s) => ({ ...s, enabled: true })));
    onToast('Default 3 promo slides restored. Click Save to apply.');
  };

  const handleAddEmptySlide = () => {
    const slide: PromoBannerSlide = {
      id: `promo_${Date.now()}`,
      imageUrl: '',
      badgeEn: 'SPECIAL OFFER',
      badgeBn: 'বিশেষ অফার',
      titleEn: 'New Limited Time Offer',
      titleBn: 'নতুন সীমিত সময়ের অফার',
      subtitleEn: 'Add your offer details or upload a background image.',
      subtitleBn: 'অফারের বিস্তারিত লিখুন অথবা ব্যাকগ্রাউন্ড ছবি আপলোড করুন।',
      enabled: true,
    };
    const next = [...slides, slide];
    updateSlides(next);
    setActiveSlideIdx(next.length - 1);
    onToast('New slide added. Customize it and click Save.');
  };

  const handleUploadNew = async (file: File | null) => {
    if (!file) return;
    try {
      const { dataUrl } = await readImageUnder200KB(file);
      const slide: PromoBannerSlide = {
        id: `promo_${Date.now()}`,
        imageUrl: dataUrl,
        badgeEn: 'LIMITED OFFER',
        badgeBn: 'সীমিত সময়ের অফার',
        titleEn: 'New Promotional Deal',
        titleBn: 'নতুন প্রোমোশনাল অফার',
        subtitleEn: 'Instant savings on selected products at Trusted Shop.',
        subtitleBn: 'ট্রাস্টেড শপে সীমিত সময়ের অফার।',
        enabled: true,
      };
      const next = [...slides, slide];
      updateSlides(next);
      setActiveSlideIdx(next.length - 1);
      onToast('Promo banner image uploaded. Click Save to publish.');
    } catch {
      onToast('Please upload an image under 200 KB.');
    }
  };

  const handleReplaceImage = async (idx: number, file: File | null) => {
    if (!file) return;
    try {
      const { dataUrl } = await readImageUnder200KB(file);
      updateSlides(slides.map((s, i) => (i === idx ? { ...s, imageUrl: dataUrl } : s)));
      onToast('Banner image updated. Click Save to publish.');
    } catch {
      onToast('Please upload an image under 200 KB.');
    }
  };

  const handleRemoveImage = (idx: number) => {
    updateSlides(slides.map((s, i) => (i === idx ? { ...s, imageUrl: '' } : s)));
    onToast('Slide background image removed. Click Save to publish.');
  };

  const handleAddUrl = () => {
    const normalized = normalizeImageUrlInput(urlInput);
    if (!isValidHttpImageUrl(normalized)) {
      onToast('Please enter a valid http/https image URL.');
      return;
    }
    const slide: PromoBannerSlide = {
      id: `promo_${Date.now()}`,
      imageUrl: normalized,
      badgeEn: 'LIMITED OFFER',
      badgeBn: 'সীমিত সময়ের অফার',
      titleEn: 'Special Offer',
      titleBn: 'বিশেষ অফার',
      subtitleEn: 'Limited-time savings on Trusted Shop.',
      subtitleBn: 'ট্রাস্টেড শপে বিশেষ ছাড়।',
      enabled: true,
    };
    const next = [...slides, slide];
    updateSlides(next);
    setActiveSlideIdx(next.length - 1);
    setUrlInput('');
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const copy = [...slides];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updateSlides(copy);
    setActiveSlideIdx(target);
  };

  const updateField = (idx: number, patch: Partial<PromoBannerSlide>) => {
    updateSlides(slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  return (
    <div className="space-y-4 rounded-2xl border border-orange-200 bg-orange-50/40 p-4">
      {/* Header & Global Banner Visibility Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-orange-200/80 pb-3">
        <div className="flex items-start gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1E38] text-[#F97316]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-sm font-black text-[#0B1E38]">
              Hero Banner &amp; Offer Slider Settings
            </h4>
            <p className="text-[11px] text-slate-600">
              Manage the scrolling top announcement bar and every rotating offer slide (badge,
              headline, subtitle, image, order, and visibility).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={bannerEnabled}
            onClick={() =>
              onChangeDraft({
                ...settingsDraft,
                showBanner: bannerEnabled ? 'no' : 'yes',
              })
            }
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] shadow-xs"
          >
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                bannerEnabled ? 'bg-[#F97316]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                  bannerEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
                }`}
              />
            </span>
            <span>{bannerEnabled ? 'Banner ON' : 'Banner OFF'}</span>
          </button>

          {onSave ? (
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={isSaving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-3.5 py-1.5 text-xs font-black text-white transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>{isSaving ? 'Saving...' : 'Save Banner & Bar'}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Top Announcement Bar Control */}
      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#F97316]" />
            <h5 className="text-xs font-black text-[#0B1E38]">
              Top Scrolling Announcement Bar
            </h5>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={announcementEnabled}
            onClick={() =>
              onChangeDraft({
                ...settingsDraft,
                announcementEnabled: !announcementEnabled,
              })
            }
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-[#0B1E38]"
          >
            <span
              className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors ${
                announcementEnabled ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                  announcementEnabled ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </span>
            <span>{announcementEnabled ? 'Visible' : 'Hidden'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Announcement Text (English)
            </label>
            <input
              type="text"
              value={settingsDraft.announcementEn || ''}
              onChange={(e) =>
                onChangeDraft({ ...settingsDraft, announcementEn: e.target.value })
              }
              placeholder="Free Delivery on 1000 tk Shipping"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Announcement Text (বাংলা)
            </label>
            <input
              type="text"
              value={settingsDraft.announcementBn || ''}
              onChange={(e) =>
                onChangeDraft({ ...settingsDraft, announcementBn: e.target.value })
              }
              placeholder="১০০০ টাকার বেশি অর্ডারে সারা বাংলাদেশে ফ্রি ডেলিভারি!"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
            />
          </div>
        </div>
      </div>

      {/* Add Slide Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleAddEmptySlide}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F97316] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#ea580c]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Slide</span>
        </button>
        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0B1E38] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#122b4f]">
          <ImagePlus className="h-4 w-4 text-[#F97316]" />
          <span>Upload Slide Image (&lt;200KB)</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleUploadNew(e.target.files?.[0] || null);
              e.target.value = '';
            }}
          />
        </label>
        <div className="flex min-w-[200px] flex-1 gap-1.5">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste banner image URL (https://...)"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0B1E38]"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#0B1E38] hover:border-[#F97316] hover:text-[#F97316]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>URL</span>
          </button>
        </div>
        <button
          type="button"
          onClick={handleLoadDefaults}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#0B1E38]/20 bg-white px-3 py-2 text-[11px] font-extrabold text-[#0B1E38] hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Horizontal Slide Tabs */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {slides.map((s, i) => {
          const isCurrent = i === safeActiveIdx;
          const isOn = s.enabled !== false;
          return (
            <button
              key={s.id || i}
              type="button"
              onClick={() => setActiveSlideIdx(i)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-black transition ${
                isCurrent
                  ? 'border-[#0B1E38] bg-[#0B1E38] text-white shadow-xs'
                  : 'border-slate-200 bg-white text-[#0B1E38] hover:border-[#F97316]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isOn ? 'bg-emerald-400' : 'bg-slate-300'
                }`}
              />
              <span>Slide {i + 1}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={handleAddEmptySlide}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-dashed border-[#F97316] bg-orange-50 px-3 py-2 text-xs font-black text-[#F97316] transition hover:bg-[#F97316] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Slide</span>
        </button>
      </div>

      {/* Active Single Slide Editor */}
      <div className="space-y-3">
        {slides.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs font-bold text-slate-500">
            No slides yet. Click &ldquo;+ Add Slide&rdquo; or &ldquo;Reset Defaults&rdquo; above.
          </div>
        ) : (
          slides.slice(safeActiveIdx, safeActiveIdx + 1).map((slide) => {
            const idx = safeActiveIdx;
            const isSlideEnabled = slide.enabled !== false;
            return (
              <div
                key={slide.id || idx}
                className={`rounded-xl border bg-white p-3.5 transition ${
                  isSlideEnabled ? 'border-slate-200' : 'border-slate-200/70 opacity-75'
                }`}
              >
              {/* Slide Header Row */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0B1E38] text-[11px] font-black text-white">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-black text-[#0B1E38]">
                    {slide.titleEn || slide.titleBn || `Slide ${idx + 1}`}
                  </span>
                  {!hasCustomSlides ? (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                      Default
                    </span>
                  ) : null}
                  {!isSlideEnabled ? (
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                      Hidden
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isSlideEnabled}
                    onClick={() => updateField(idx, { enabled: !isSlideEnabled })}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-extrabold text-[#0B1E38]"
                  >
                    <span
                      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                        isSlideEnabled ? 'bg-[#F97316]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                          isSlideEnabled ? 'translate-x-3.5' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                    <span>{isSlideEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, -1)}
                    disabled={idx === 0}
                    className="cursor-pointer rounded-md bg-slate-100 p-1.5 text-[#0B1E38] hover:bg-slate-200 disabled:opacity-35"
                    aria-label="Move slide up"
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, 1)}
                    disabled={idx === slides.length - 1}
                    className="cursor-pointer rounded-md bg-slate-100 p-1.5 text-[#0B1E38] hover:bg-slate-200 disabled:opacity-35"
                    aria-label="Move slide down"
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = slides.filter((_, i) => i !== idx);
                      updateSlides(next);
                      setActiveSlideIdx((prev) => Math.max(0, Math.min(prev, next.length - 1)));
                      onToast('Slide removed. Click Save to publish.');
                    }}
                    className="cursor-pointer rounded-md bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-600 hover:text-white"
                    aria-label="Delete slide"
                    title="Delete slide"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[168px_1fr]">
                {/* Image Preview & Upload/Delete */}
                <div className="space-y-1.5">
                  {slide.imageUrl ? (
                    <img
                      src={slide.imageUrl}
                      alt={slide.titleEn || `Slide ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-26 w-full rounded-lg border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-26 w-full flex-col items-center justify-center rounded-lg bg-gradient-to-br from-[#0B1E38] via-[#122b4f] to-[#F97316]/50 px-2 text-center text-white">
                      <ImageOff className="mb-1 h-4 w-4 text-orange-300" />
                      <span className="text-[10px] font-bold">Brand Gradient</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <label className="flex-1 cursor-pointer rounded-md bg-[#0B1E38] py-1.5 text-center text-[10px] font-bold text-white hover:bg-[#F97316]">
                      {slide.imageUrl ? 'Replace Image' : 'Upload Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          void handleReplaceImage(idx, e.target.files?.[0] || null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {slide.imageUrl ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="cursor-pointer rounded-md bg-rose-50 px-2 py-1.5 text-[10px] font-bold text-rose-600 hover:bg-rose-600 hover:text-white"
                        title="Delete background image"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Text Input Fields for Every Element */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-600 uppercase">
                      Badge Text (EN)
                    </label>
                    <input
                      type="text"
                      value={slide.badgeEn || ''}
                      onChange={(e) => updateField(idx, { badgeEn: e.target.value })}
                      placeholder="LIMITED OFFER"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-black text-[#F97316] outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-600 uppercase">
                      Badge Text (বাংলা)
                    </label>
                    <input
                      type="text"
                      value={slide.badgeBn || ''}
                      onChange={(e) => updateField(idx, { badgeBn: e.target.value })}
                      placeholder="সীমিত সময়ের অফার"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-black text-[#F97316] outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-600 uppercase">
                      Main Headline (EN)
                    </label>
                    <input
                      type="text"
                      value={slide.titleEn}
                      onChange={(e) => updateField(idx, { titleEn: e.target.value })}
                      placeholder="15% Off on bKash Payment"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-600 uppercase">
                      Main Headline (বাংলা)
                    </label>
                    <input
                      type="text"
                      value={slide.titleBn}
                      onChange={(e) => updateField(idx, { titleBn: e.target.value })}
                      placeholder="বিকাশ পেমেন্টে ১৫% ছাড়"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-[#0B1E38] outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-600 uppercase">
                      Subtitle / Description (EN)
                    </label>
                    <input
                      type="text"
                      value={slide.subtitleEn || ''}
                      onChange={(e) => updateField(idx, { subtitleEn: e.target.value })}
                      placeholder="Instant savings on electronics, gadgets & daily essentials."
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-600 uppercase">
                      Subtitle / Description (বাংলা)
                    </label>
                    <input
                      type="text"
                      value={slide.subtitleBn || ''}
                      onChange={(e) => updateField(idx, { subtitleBn: e.target.value })}
                      placeholder="ইলেকট্রনিক্স, গ্যাজেট ও প্রয়োজনীয় পণ্যে তাৎক্ষণিক ছাড়।"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#0B1E38]"
                    />
                  </div>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>

      {onSave ? (
        <div className="flex justify-end border-t border-orange-200/80 pt-3">
          <button
            type="button"
            onClick={() => void onSave()}
            disabled={isSaving}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-5 py-2 text-xs font-black text-white shadow-xs transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save Hero Banner & Announcement Settings'}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};
