import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronRight,
  Link2,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ProductVariantGroup, ProductVariantOption, VariantPreset } from '../types';
import {
  getVariantColorHex,
  parseImageUrlsInput,
  uploadProductImageUnder200KB,
} from '../utils/helpers';
import { VariantMultiIcon } from './AdminColorIcons';

interface VariantEditorProps {
  variants: ProductVariantGroup[];
  presets: VariantPreset[];
  adminToken?: string;
  onToast?: (msg: string) => void;
  onSavePresets?: (next: VariantPreset[]) => Promise<void> | void;
  onChange: (next: ProductVariantGroup[]) => void;
}

type AccordionSectionKey = 'colors' | 'sizes' | 'cables' | 'custom' | null;

const DEFAULT_COLOR_OPTIONS = [
  'লাল',
  'কালো',
  'সাদা',
  'সবুজ',
  'হলুদ',
  'নীল',
  'নেভি ব্লু',
  'চকলেট',
  'কমলা',
  'বেগুনী',
  'গোলাপি',
  'অ্যাশ',
  'মিশ্র',
];

const DEFAULT_SIZE_OPTIONS = [
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '3XL',
  'Free Size',
  '36',
  '38',
  '40',
  '42',
  '44',
];

const DEFAULT_CABLE_OPTIONS = ['Type-C', 'Micro USB', 'Lightning', '1m', '1.5m', '2m', '3m'];

const CUSTOM_LIST_STORAGE_KEY = 'ts_custom_variant_lists_v1';

interface StoredCustomLists {
  colors: string[];
  sizes: string[];
  cables: string[];
}

function readStoredCustomLists(): StoredCustomLists {
  try {
    const raw = localStorage.getItem(CUSTOM_LIST_STORAGE_KEY);
    if (!raw) return { colors: [], sizes: [], cables: [] };
    const parsed = JSON.parse(raw) as Partial<StoredCustomLists>;
    return {
      colors: Array.isArray(parsed.colors) ? parsed.colors.map(String).filter(Boolean) : [],
      sizes: Array.isArray(parsed.sizes) ? parsed.sizes.map(String).filter(Boolean) : [],
      cables: Array.isArray(parsed.cables) ? parsed.cables.map(String).filter(Boolean) : [],
    };
  } catch {
    return { colors: [], sizes: [], cables: [] };
  }
}

export const VariantEditor: React.FC<VariantEditorProps> = ({
  variants,
  presets,
  adminToken,
  onToast,
  onSavePresets,
  onChange,
}) => {
  const [openSection, setOpenSection] = useState<AccordionSectionKey>('colors');
  const [customGroupName, setCustomGroupName] = useState('');
  const [customOptionsText, setCustomOptionsText] = useState('');
  const [inlineNewOption, setInlineNewOption] = useState<Record<string, string>>({});
  const [storedCustomLists, setStoredCustomLists] = useState<StoredCustomLists>(() =>
    readStoredCustomLists()
  );
  const [optionInputs, setOptionInputs] = useState<Record<number, { label: string; price: string }>>({});
  const [expandedOptionKey, setExpandedOptionKey] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [variantUploadError, setVariantUploadError] = useState('');
  const [variantUrlInputs, setVariantUrlInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_LIST_STORAGE_KEY, JSON.stringify(storedCustomLists));
    } catch {
      // ignore storage errors
    }
  }, [storedCustomLists]);

  const mergeUnique = (...lists: string[][]): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const list of lists) {
      for (const item of list) {
        const clean = String(item || '').trim();
        if (!clean || seen.has(clean.toLowerCase())) continue;
        seen.add(clean.toLowerCase());
        out.push(clean);
      }
    }
    return out;
  };

  const presetColors = presets.find((p) => p.name.trim() === 'কালার' || p.name.trim().toLowerCase() === 'color')?.options || [];
  const presetSizes = presets.find((p) => p.name.trim() === 'সাইজ' || p.name.trim().toLowerCase().includes('size'))?.options || [];
  const presetCables = presets.find((p) => p.name.trim().includes('ক্যাবল') || p.name.trim().toLowerCase().includes('cable'))?.options || [];

  const colorList = mergeUnique(DEFAULT_COLOR_OPTIONS, presetColors, storedCustomLists.colors);
  const sizeList = mergeUnique(DEFAULT_SIZE_OPTIONS, presetSizes, storedCustomLists.sizes);
  const cableList = mergeUnique(DEFAULT_CABLE_OPTIONS, presetCables, storedCustomLists.cables);

  const handleToggleSection = (key: Exclude<AccordionSectionKey, null>) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleQuickToggleOption = (groupName: string, optionLabel: string, openImages = false) => {
    const existingIdx = variants.findIndex(
      (v) => v.name.trim().toLowerCase() === groupName.trim().toLowerCase()
    );
    if (existingIdx >= 0) {
      const exists = variants[existingIdx].options.some((o) => o.label === optionLabel);
      if (!exists) {
        onChange(
          variants.map((g, idx) =>
            idx === existingIdx
              ? { ...g, options: [...g.options, { label: optionLabel }] }
              : g
          )
        );
      } else if (!openImages) {
        const optIdx = variants[existingIdx].options.findIndex((o) => o.label === optionLabel);
        if (optIdx >= 0) {
          handleRemoveOption(existingIdx, optIdx, optionLabel);
          return;
        }
      }
      if (openImages) {
        setExpandedOptionKey(`${existingIdx}::${optionLabel}`);
        setVariantUploadError('');
      }
      return;
    }

    const nextIdx = variants.length;
    onChange([...variants, { name: groupName, options: [{ label: optionLabel }] }]);
    if (openImages) {
      setExpandedOptionKey(`${nextIdx}::${optionLabel}`);
      setVariantUploadError('');
    }
  };

  const handleAddInlineCustomOption = (
    sectionKey: 'colors' | 'sizes' | 'cables',
    groupName: string
  ) => {
    const val = (inlineNewOption[sectionKey] || '').trim();
    if (!val) return;

    setStoredCustomLists((prev) => ({
      ...prev,
      [sectionKey]: mergeUnique(prev[sectionKey], [val]),
    }));

    if (onSavePresets) {
      const existingPresetIdx = presets.findIndex(
        (p) => p.name.trim().toLowerCase() === groupName.trim().toLowerCase()
      );
      const nextPresets =
        existingPresetIdx >= 0
          ? presets.map((p, idx) =>
              idx === existingPresetIdx
                ? { ...p, options: mergeUnique(p.options, [val]) }
                : p
            )
          : [
              ...presets,
              {
                name: groupName,
                options:
                  sectionKey === 'colors'
                    ? mergeUnique(DEFAULT_COLOR_OPTIONS, [val])
                    : sectionKey === 'sizes'
                      ? mergeUnique(DEFAULT_SIZE_OPTIONS, [val])
                      : mergeUnique(DEFAULT_CABLE_OPTIONS, [val]),
              },
            ];
      void onSavePresets(nextPresets);
    }

    handleQuickToggleOption(groupName, val, sectionKey === 'colors');
    setInlineNewOption((prev) => ({ ...prev, [sectionKey]: '' }));
    onToast?.(`"${val}" ${groupName} তালিকায় যুক্ত হয়েছে!`);
  };

  const handleApplyPreset = (preset: VariantPreset) => {
    const existingIdx = variants.findIndex(
      (v) => v.name.trim().toLowerCase() === preset.name.trim().toLowerCase()
    );
    if (existingIdx >= 0) {
      const existingLabels = new Set(variants[existingIdx].options.map((o) => o.label));
      const mergedOptions: ProductVariantOption[] = [
        ...variants[existingIdx].options,
        ...preset.options.filter((lbl) => !existingLabels.has(lbl)).map((label) => ({ label })),
      ];
      onChange(
        variants.map((g, idx) => (idx === existingIdx ? { ...g, options: mergedOptions } : g))
      );
      return;
    }

    onChange([
      ...variants,
      {
        name: preset.name,
        options: preset.options.map((label) => ({ label })),
      },
    ]);
  };

  const handleQuickAddColor = (colorLabel: string) => {
    handleQuickToggleOption('কালার', colorLabel, true);
  };

  const handleAddCustomGroup = () => {
    const name = customGroupName.trim();
    if (!name) return;
    const rawItems = customOptionsText
      .split(/[,|\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const uniqueLabels = Array.from(new Set(rawItems));
    if (uniqueLabels.length === 0) return;

    const existingIdx = variants.findIndex(
      (v) => v.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (existingIdx >= 0) {
      const existingLabels = new Set(variants[existingIdx].options.map((o) => o.label));
      const mergedOptions = [
        ...variants[existingIdx].options,
        ...uniqueLabels.filter((lbl) => !existingLabels.has(lbl)).map((label) => ({ label })),
      ];
      onChange(
        variants.map((g, idx) => (idx === existingIdx ? { ...g, options: mergedOptions } : g))
      );
    } else {
      onChange([
        ...variants,
        { name, options: uniqueLabels.map((label) => ({ label })) },
      ]);
    }

    setCustomGroupName('');
    setCustomOptionsText('');
  };

  const handleRemoveGroup = (groupIdx: number) => {
    setExpandedOptionKey(null);
    onChange(variants.filter((_, idx) => idx !== groupIdx));
  };

  const handleRemoveOption = (groupIdx: number, optIdx: number, optLabel: string) => {
    if (expandedOptionKey === `${groupIdx}::${optLabel}`) {
      setExpandedOptionKey(null);
    }
    const updated = variants
      .map((g, idx) =>
        idx === groupIdx ? { ...g, options: g.options.filter((_, oi) => oi !== optIdx) } : g
      )
      .filter((g) => g.options.length > 0);
    onChange(updated);
  };

  const handleAddOptionToGroup = (groupIdx: number) => {
    const draft = optionInputs[groupIdx] || { label: '', price: '' };
    const label = draft.label.trim();
    if (!label) return;
    const priceNum = Number(draft.price);

    onChange(
      variants.map((g, idx) => {
        if (idx !== groupIdx) return g;
        const existingOpt = g.options.find((o) => o.label === label);
        if (existingOpt) {
          const mergedOpt: ProductVariantOption = {
            ...existingOpt,
            ...(Number.isFinite(priceNum) && priceNum > 0 ? { price: priceNum } : {}),
          };
          return {
            ...g,
            options: g.options.map((o) => (o.label === label ? mergedOpt : o)),
          };
        }
        const newOpt: ProductVariantOption =
          Number.isFinite(priceNum) && priceNum > 0 ? { label, price: priceNum } : { label };
        return { ...g, options: [...g.options, newOpt] };
      })
    );

    setOptionInputs((prev) => ({ ...prev, [groupIdx]: { label: '', price: '' } }));
    setExpandedOptionKey(`${groupIdx}::${label}`);
  };

  const handleUploadVariantImages = async (
    groupIdx: number,
    optLabel: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const key = `${groupIdx}::${optLabel}`;
    setVariantUploadError('');
    setUploadingKey(key);

    const existingImages =
      variants[groupIdx]?.options.find((o) => o.label === optLabel)?.images || [];
    const remainingSlots = Math.max(0, 3 - existingImages.length);

    if (remainingSlots === 0) {
      const msg = `"${optLabel}" ভেরিয়েন্টে ইতিমধ্যেই ৩টি ছবি যুক্ত আছে। নতুন ছবি দিতে আগে পুরনো একটি ছবি মুছুন।`;
      setVariantUploadError(msg);
      onToast?.(msg);
      setUploadingKey(null);
      e.target.value = '';
      return;
    }

    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    if (files.length > remainingSlots) {
      errors.push(`প্রতিটি কালারে সর্বোচ্চ ৩টি ছবি রাখা যাবে; প্রথম ${remainingSlots}টি ছবি নেওয়া হচ্ছে।`);
    }

    for (const file of selectedFiles) {
      try {
        const { url } = await uploadProductImageUnder200KB(file, adminToken);
        uploadedUrls.push(url);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.startsWith('ORIGINAL_TOO_LARGE:')) {
          const kb = msg.split(':')[1];
          errors.push(`"${file.name}" (${kb} KB) — ২০০ KB-এর নিচের ছবি আপলোড করুন।`);
        } else if (msg === 'INVALID_IMAGE_TYPE') {
          errors.push(`"${file.name}" সঠিক ইমেজ ফাইল নয়।`);
        } else {
          errors.push(`"${file.name}" আপলোড করা যায়নি।`);
        }
      }
    }

    if (uploadedUrls.length > 0) {
      onChange(
        variants.map((g, idx) => {
          if (idx !== groupIdx) return g;
          return {
            ...g,
            options: g.options.map((o) => {
              if (o.label !== optLabel) return o;
              const nextImgs = [...(o.images || []), ...uploadedUrls].slice(0, 3);
              return { ...o, images: nextImgs };
            }),
          };
        })
      );
      onToast?.(`"${optLabel}" ভেরিয়েন্টে ${uploadedUrls.length}টি ছবি যুক্ত হয়েছে!`);
    }

    if (errors.length > 0) {
      const combined = errors.join(' ');
      setVariantUploadError(combined);
      onToast?.(errors[0]);
    }

    setUploadingKey(null);
    e.target.value = '';
  };

  const handleRemoveVariantImage = (groupIdx: number, optLabel: string, imgIdx: number) => {
    onChange(
      variants.map((g, idx) => {
        if (idx !== groupIdx) return g;
        return {
          ...g,
          options: g.options.map((o) => {
            if (o.label !== optLabel) return o;
            const nextImgs = (o.images || []).filter((_, i) => i !== imgIdx);
            if (nextImgs.length === 0) {
              const copy = { ...o };
              delete copy.images;
              return copy;
            }
            return { ...o, images: nextImgs };
          }),
        };
      })
    );
  };

  const handleAddVariantImageUrl = (groupIdx: number, optLabel: string) => {
    const key = `${groupIdx}::${optLabel}`;
    const raw = (variantUrlInputs[key] || '').trim();
    if (!raw) {
      setVariantUploadError('ইমেজ লিংক (Cloudinary / https URL) পেস্ট করুন।');
      return;
    }

    const existingImages =
      variants[groupIdx]?.options.find((o) => o.label === optLabel)?.images || [];
    const remainingSlots = Math.max(0, 3 - existingImages.length);
    if (remainingSlots === 0) {
      const msg = `"${optLabel}" ভেরিয়েন্টে ইতিমধ্যেই ৩টি ছবি যুক্ত আছে। নতুন ছবি দিতে আগে পুরনো একটি ছবি মুছুন।`;
      setVariantUploadError(msg);
      onToast?.(msg);
      return;
    }

    const { valid, invalid } = parseImageUrlsInput(raw);
    if (valid.length === 0) {
      const msg = 'সঠিক ইমেজ URL দিন (যেমন: https://res.cloudinary.com/.../image.jpg)।';
      setVariantUploadError(msg);
      onToast?.(msg);
      return;
    }

    const toAdd = valid.slice(0, remainingSlots);
    onChange(
      variants.map((g, idx) => {
        if (idx !== groupIdx) return g;
        return {
          ...g,
          options: g.options.map((o) => {
            if (o.label !== optLabel) return o;
            const nextImgs = [...(o.images || []), ...toAdd].slice(0, 3);
            return { ...o, images: nextImgs };
          }),
        };
      })
    );

    setVariantUrlInputs((prev) => ({ ...prev, [key]: '' }));
    if (invalid.length > 0 || valid.length > remainingSlots) {
      setVariantUploadError(
        valid.length > remainingSlots
          ? `সর্বোচ্চ ৩টি ছবি রাখা যাবে; প্রথম ${remainingSlots}টি লিংক যোগ করা হয়েছে।`
          : 'কিছু অবৈধ লিংক বাদ দেওয়া হয়েছে।'
      );
    } else {
      setVariantUploadError('');
    }
    onToast?.(`"${optLabel}" ভেরিয়েন্টে ${toAdd.length}টি ছবির লিংক যুক্ত হয়েছে!`);
  };

  return (
    <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white shadow-xs ring-1 ring-indigo-200">
            <VariantMultiIcon className="h-4 w-4" />
          </span>
          <div>
            <h5 className="text-xs font-bold text-slate-900">
              প্রোডাক্ট ভেরিয়েন্ট ও কালার অনুযায়ী ছবি সেটআপ (ঐচ্ছিক)
            </h5>
            <p className="text-[11px] text-slate-600">
              যেকোনো কালার/ভেরিয়েন্ট যোগ করে তার নামের উপর ক্লিক করলে ২–৩টি আলাদা ছবি আপলোড করা যাবে।
            </p>
          </div>
        </div>
      </div>

      {/* Left-Aligned Single-Open Expandable Variant Accordion */}
      <div className="space-y-2 text-left">
        {/* Accordion 1: Colors */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => handleToggleSection('colors')}
            className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-black transition ${
              openSection === 'colors'
                ? 'bg-[#0B1E38] text-white'
                : 'bg-slate-50 text-[#0B1E38] hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2">
              {openSection === 'colors' ? (
                <ChevronDown className="h-4 w-4 text-[#F97316]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#F97316]" />
              )}
              <span>কালার (Colors)</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  openSection === 'colors'
                    ? 'bg-white/15 text-orange-200'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {colorList.length}
              </span>
            </span>
            <span className="text-[10px] font-semibold opacity-75">
              {openSection === 'colors' ? 'খোলা' : 'দেখতে ক্লিক করুন'}
            </span>
          </button>

          {openSection === 'colors' && (
            <div className="space-y-2.5 p-3">
              <div className="flex flex-wrap gap-1.5">
                {colorList.map((color) => {
                  const hex = getVariantColorHex(color);
                  const isSelected = variants.some(
                    (g) =>
                      g.name.trim() === 'কালার' && g.options.some((o) => o.label === color)
                  );
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleQuickAddColor(color)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        isSelected
                          ? 'border-[#0B1E38] bg-[#0B1E38] text-white shadow-xs'
                          : 'border-slate-300 bg-[#F8FAFC] text-slate-800 hover:border-[#F97316] hover:bg-orange-50'
                      }`}
                    >
                      {hex ? (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-400"
                          style={{ backgroundColor: hex }}
                        />
                      ) : null}
                      <span>{isSelected ? `✓ ${color}` : `+ ${color}`}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-1.5 border-t border-slate-100 pt-2.5">
                <input
                  type="text"
                  value={inlineNewOption.colors || ''}
                  onChange={(e) =>
                    setInlineNewOption((prev) => ({ ...prev, colors: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddInlineCustomOption('colors', 'কালার');
                    }
                  }}
                  placeholder="+ নতুন কালার যোগ করুন (Not in list? Add Custom)"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5 text-xs outline-none focus:border-[#0B1E38] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleAddInlineCustomOption('colors', 'কালার')}
                  className="shrink-0 cursor-pointer rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#ea580c]"
                >
                  + Add
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Accordion 2: Dress & Clothing Sizes */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => handleToggleSection('sizes')}
            className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-black transition ${
              openSection === 'sizes'
                ? 'bg-[#0B1E38] text-white'
                : 'bg-slate-50 text-[#0B1E38] hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2">
              {openSection === 'sizes' ? (
                <ChevronDown className="h-4 w-4 text-[#F97316]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#F97316]" />
              )}
              <span>ড্রেস / সাইজ (Dress &amp; Clothing Sizes)</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  openSection === 'sizes'
                    ? 'bg-white/15 text-orange-200'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {sizeList.length}
              </span>
            </span>
            <span className="text-[10px] font-semibold opacity-75">
              {openSection === 'sizes' ? 'খোলা' : 'দেখতে ক্লিক করুন'}
            </span>
          </button>

          {openSection === 'sizes' && (
            <div className="space-y-2.5 p-3">
              <div className="flex flex-wrap gap-1.5">
                {sizeList.map((sz) => {
                  const isSelected = variants.some(
                    (g) => g.name.trim() === 'সাইজ' && g.options.some((o) => o.label === sz)
                  );
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => handleQuickToggleOption('সাইজ', sz, false)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        isSelected
                          ? 'border-[#0B1E38] bg-[#0B1E38] text-white shadow-xs'
                          : 'border-slate-300 bg-[#F8FAFC] text-slate-800 hover:border-[#F97316] hover:bg-orange-50'
                      }`}
                    >
                      {isSelected ? `✓ ${sz}` : `+ ${sz}`}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-1.5 border-t border-slate-100 pt-2.5">
                <input
                  type="text"
                  value={inlineNewOption.sizes || ''}
                  onChange={(e) =>
                    setInlineNewOption((prev) => ({ ...prev, sizes: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddInlineCustomOption('sizes', 'সাইজ');
                    }
                  }}
                  placeholder="+ নতুন সাইজ যোগ করুন (Not in list? Add Custom)"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5 text-xs outline-none focus:border-[#0B1E38] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleAddInlineCustomOption('sizes', 'সাইজ')}
                  className="shrink-0 cursor-pointer rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#ea580c]"
                >
                  + Add
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Accordion 3: Cable Sizes */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => handleToggleSection('cables')}
            className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-black transition ${
              openSection === 'cables'
                ? 'bg-[#0B1E38] text-white'
                : 'bg-slate-50 text-[#0B1E38] hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2">
              {openSection === 'cables' ? (
                <ChevronDown className="h-4 w-4 text-[#F97316]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#F97316]" />
              )}
              <span>ক্যাবল সাইজ (Cable Sizes)</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  openSection === 'cables'
                    ? 'bg-white/15 text-orange-200'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {cableList.length}
              </span>
            </span>
            <span className="text-[10px] font-semibold opacity-75">
              {openSection === 'cables' ? 'খোলা' : 'দেখতে ক্লিক করুন'}
            </span>
          </button>

          {openSection === 'cables' && (
            <div className="space-y-2.5 p-3">
              <div className="flex flex-wrap gap-1.5">
                {cableList.map((cb) => {
                  const isSelected = variants.some(
                    (g) =>
                      g.name.trim() === 'ক্যাবল সাইজ' && g.options.some((o) => o.label === cb)
                  );
                  return (
                    <button
                      key={cb}
                      type="button"
                      onClick={() => handleQuickToggleOption('ক্যাবল সাইজ', cb, false)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        isSelected
                          ? 'border-[#0B1E38] bg-[#0B1E38] text-white shadow-xs'
                          : 'border-slate-300 bg-[#F8FAFC] text-slate-800 hover:border-[#F97316] hover:bg-orange-50'
                      }`}
                    >
                      {isSelected ? `✓ ${cb}` : `+ ${cb}`}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-1.5 border-t border-slate-100 pt-2.5">
                <input
                  type="text"
                  value={inlineNewOption.cables || ''}
                  onChange={(e) =>
                    setInlineNewOption((prev) => ({ ...prev, cables: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddInlineCustomOption('cables', 'ক্যাবল সাইজ');
                    }
                  }}
                  placeholder="+ নতুন ক্যাবল অপশন যোগ করুন (Not in list? Add Custom)"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5 text-xs outline-none focus:border-[#0B1E38] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleAddInlineCustomOption('cables', 'ক্যাবল সাইজ')}
                  className="shrink-0 cursor-pointer rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#ea580c]"
                >
                  + Add
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Accordion 4: Custom Variant Group */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => handleToggleSection('custom')}
            className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-black transition ${
              openSection === 'custom'
                ? 'bg-[#0B1E38] text-white'
                : 'bg-slate-50 text-[#0B1E38] hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2">
              {openSection === 'custom' ? (
                <ChevronDown className="h-4 w-4 text-[#F97316]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#F97316]" />
              )}
              <span>কাস্টম ভেরিয়েন্ট (Custom Variant)</span>
            </span>
            <span className="text-[10px] font-semibold opacity-75">
              {openSection === 'custom' ? 'খোলা' : 'দেখতে ক্লিক করুন'}
            </span>
          </button>

          {openSection === 'custom' && (
            <div className="space-y-2.5 p-3">
              {presets.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-600">Saved Templates:</span>
                  {presets.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-600 hover:text-white"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={customGroupName}
                  onChange={(e) => setCustomGroupName(e.target.value)}
                  placeholder="গ্রুপ নাম (যেমন: মডেল / ওজন)"
                  className="rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  value={customOptionsText}
                  onChange={(e) => setCustomOptionsText(e.target.value)}
                  placeholder="অপশন কমা দিয়ে (যেমন: প্রো, আল্ট্রা, ৫০০ গ্রাম)"
                  className="rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5 text-xs sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={handleAddCustomGroup}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0B1E38] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#F97316] sm:col-span-2"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>যোগ</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Active Variant Groups */}
      {variants.length > 0 ? (
        <div className="space-y-2.5">
          {variants.map((group, gIdx) => {
            const draft = optionInputs[gIdx] || { label: '', price: '' };
            const expandedOpt = group.options.find(
              (o) => `${gIdx}::${o.label}` === expandedOptionKey
            );

            return (
              <div
                key={`${group.name}-${gIdx}`}
                className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-slate-900">
                      {group.name} ({group.options.length}টি অপশন)
                    </span>
                    <span className="ml-2 text-[11px] font-medium text-indigo-700">
                      (ছবি আপলোড করতে যেকোনো অপশনে ক্লিক করুন)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveGroup(gIdx)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600 hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>মুছুন</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {group.options.map((opt, oIdx) => {
                    const hex = getVariantColorHex(opt.label);
                    const optKey = `${gIdx}::${opt.label}`;
                    const isExpanded = expandedOptionKey === optKey;
                    const imgCount = opt.images?.length || 0;

                    return (
                      <div
                        key={`${opt.label}-${oIdx}`}
                        className={`inline-flex items-center gap-1 rounded-lg border transition-all ${
                          isExpanded
                            ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-200'
                            : 'border-slate-300 bg-slate-50 hover:border-indigo-400'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setVariantUploadError('');
                            setExpandedOptionKey(isExpanded ? null : optKey);
                          }}
                          title={`"${opt.label}" ভেরিয়েন্টের ছবি আপলোড/দেখুন`}
                          className="inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-800"
                        >
                          {hex ? (
                            <span
                              className="h-3 w-3 shrink-0 rounded-full border border-slate-400"
                              style={{ backgroundColor: hex }}
                            />
                          ) : null}
                          <span>{opt.label}</span>
                          {opt.price && opt.price > 0 ? (
                            <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
                              (৳{opt.price})
                            </span>
                          ) : null}
                          <span
                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              imgCount > 0
                                ? 'bg-emerald-600 text-white'
                                : 'bg-indigo-100 text-indigo-800'
                            }`}
                          >
                            <Camera className="h-2.5 w-2.5" />
                            <span>{imgCount > 0 ? `${imgCount}` : '+ছবি'}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(gIdx, oIdx, opt.label)}
                          aria-label={`${opt.label} বাদ দিন`}
                          className="mr-1 cursor-pointer rounded-full p-0.5 text-slate-500 hover:bg-red-100 hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Expanded Per-Variant Image Uploader (2-3 Photos per Color/Variant) */}
                {expandedOpt ? (
                  <div className="space-y-2.5 rounded-lg border border-indigo-300 bg-indigo-50/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Camera className="h-4 w-4 text-indigo-700" />
                        <span className="text-xs font-bold text-slate-900">
                          &quot;{expandedOpt.label}&quot; ভেরিয়েন্টের ছবি ({expandedOpt.images?.length || 0}/৩)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedOptionKey(null)}
                        className="cursor-pointer rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                      >
                        বন্ধ করুন
                      </button>
                    </div>

                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingKey === `${gIdx}::${expandedOpt.label}`}
                      onChange={(e) => handleUploadVariantImages(gIdx, expandedOpt.label, e)}
                      className="w-full cursor-pointer rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs disabled:opacity-60"
                    />
                    <div className="space-y-1">
                      <label className="flex items-center gap-1 text-[11px] font-bold text-indigo-950">
                        <Link2 className="h-3 w-3" />
                        <span>অথবা Image URL পেস্ট করুন (Cloudinary / ইমেজ লিংক)</span>
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={variantUrlInputs[`${gIdx}::${expandedOpt.label}`] || ''}
                          onChange={(e) =>
                            setVariantUrlInputs((prev) => ({
                              ...prev,
                              [`${gIdx}::${expandedOpt.label}`]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddVariantImageUrl(gIdx, expandedOpt.label);
                            }
                          }}
                          placeholder="https://res.cloudinary.com/.../image.jpg"
                          className="min-w-0 flex-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddVariantImageUrl(gIdx, expandedOpt.label)}
                          className="shrink-0 cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                        >
                          লিংক যোগ
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      এই কালার/ভেরিয়েন্টের জন্য ফাইল আপলোড বা ইমেজ লিংক দিয়ে ২–৩টি আলাদা ছবি যোগ করুন (ফাইল ২০০ KB-এর নিচে)।
                    </p>

                    {uploadingKey === `${gIdx}::${expandedOpt.label}` ? (
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>ছবি আপলোড হচ্ছে...</span>
                      </p>
                    ) : null}

                    {variantUploadError ? (
                      <div className="flex items-start gap-1.5 rounded-md border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{variantUploadError}</span>
                      </div>
                    ) : null}

                    {expandedOpt.images && expandedOpt.images.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {expandedOpt.images.map((imgUrl, imgIdx) => (
                          <div
                            key={`${imgUrl}-${imgIdx}`}
                            className="relative h-16 w-16 overflow-hidden rounded-md border border-indigo-300 bg-white"
                          >
                            <img
                              src={imgUrl}
                              alt={expandedOpt.label}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveVariantImage(gIdx, expandedOpt.label, imgIdx)
                              }
                              aria-label="ছবি মুছুন"
                              className="absolute top-0.5 right-0.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-red-600 text-[10px] text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    value={draft.label}
                    onChange={(e) =>
                      setOptionInputs((prev) => ({
                        ...prev,
                        [gIdx]: { ...draft, label: e.target.value },
                      }))
                    }
                    placeholder="নতুন অপশন (যেমন: হলুদ)"
                    className="min-w-[130px] flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    value={draft.price}
                    onChange={(e) =>
                      setOptionInputs((prev) => ({
                        ...prev,
                        [gIdx]: { ...draft, price: e.target.value },
                      }))
                    }
                    placeholder="আলাদা দাম (ঐচ্ছিক)"
                    className="w-32 rounded-md border border-slate-300 px-2 py-1 text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddOptionToGroup(gIdx)}
                    className="cursor-pointer rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    + অপশন যোগ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
