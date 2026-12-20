import React, { useMemo, useState } from 'react';
import { LayoutGrid, Truck } from 'lucide-react';
import { AppLanguage, Product } from '../types';
import { getTranslations } from '../utils/i18n';
import { getLocalizedCategory } from '../utils/localize';
import { getCategoryIcon } from './CustomerDrawer';

import catAllProductsImg from '../assets/images/cat_all_products_1797703236451.jpg';
import catFreeDeliveryImg from '../assets/images/cat_free_delivery_1797703233624.jpg';
import catMobileAccessoriesImg from '../assets/images/cat_mobile_accessories_1797703234290.jpg';
import catPersonalCareImg from '../assets/images/cat_personal_care_1797703236657.jpg';
import catFashionImg from '../assets/images/cat_fashion_1797703235531.jpg';
import catClothingImg from '../assets/images/cat_clothing_1797703236679.jpg';
import catAccessoriesJewelryImg from '../assets/images/cat_accessories_jewelry_1797706353143.jpg';
import catOfficeStationeryImg from '../assets/images/cat_office_stationery_1797706352798.jpg';
import catWaterFilterImg from '../assets/images/cat_water_filter_1797706352516.jpg';
import catBeltsImg from '../assets/images/cat_belts_1797706353957.jpg';
import catWalletsImg from '../assets/images/cat_wallets_1797706354594.jpg';
import catEyewearImg from '../assets/images/cat_eyewear_1797706352194.jpg';

export const FREE_DELIVERY_CATEGORY_KEY = '__free_delivery__';

export const DEFAULT_CATEGORY_PHOTOS = {
  all: catAllProductsImg,
  freeDelivery: catFreeDeliveryImg,
  mobileAccessories: catMobileAccessoriesImg,
  personalCare: catPersonalCareImg,
  fashion: catFashionImg,
  clothing: catClothingImg,
  accessoriesJewelry: catAccessoriesJewelryImg,
  officeStationery: catOfficeStationeryImg,
  waterFilter: catWaterFilterImg,
  belts: catBeltsImg,
  wallets: catWalletsImg,
  eyewear: catEyewearImg,
} as const;

export function getDefaultCategoryPhoto(cat: string): string | null {
  const key = (cat || '').trim().toLowerCase();
  if (!key) return null;
  if (key === 'all' || key === 'all products' || key.includes('সব পণ্য')) {
    return catAllProductsImg;
  }
  if (
    key === FREE_DELIVERY_CATEGORY_KEY ||
    key.includes('free delivery') ||
    key.includes('ফ্রি ডেলিভারি')
  ) {
    return catFreeDeliveryImg;
  }
  if (
    key.includes('water') ||
    key.includes('filter') ||
    key.includes('purif') ||
    key.includes('ফিল্টার') ||
    key.includes('পানি')
  ) {
    return catWaterFilterImg;
  }
  if (key.includes('belt') || key.includes('বেল্ট')) {
    return catBeltsImg;
  }
  if (
    key.includes('wallet') ||
    key.includes('purse') ||
    key.includes('ওয়ালেট') ||
    key.includes('মানিব্যাগ')
  ) {
    return catWalletsImg;
  }
  if (
    key.includes('eyewear') ||
    key.includes('sunglass') ||
    key.includes('glass') ||
    key.includes('spectacle') ||
    key.includes('চশমা') ||
    key.includes('সানগ্লাস')
  ) {
    return catEyewearImg;
  }
  if (
    key.includes('office') ||
    key.includes('stationer') ||
    key.includes('pen') ||
    key.includes('notebook') ||
    key.includes('book') ||
    key.includes('অফিস') ||
    key.includes('স্টেশনারি')
  ) {
    return catOfficeStationeryImg;
  }
  if (
    key.includes('jewelry') ||
    key.includes('jewellery') ||
    key.includes('ring') ||
    key.includes('bracelet') ||
    key.includes('necklace') ||
    key.includes('earring') ||
    key.includes('গহনা') ||
    key.includes('জুয়েলারি') ||
    key.includes('অলংকার')
  ) {
    return catAccessoriesJewelryImg;
  }
  if (
    key.includes('mobile') ||
    key.includes('phone') ||
    key.includes('charger') ||
    key.includes('cable') ||
    key.includes('gadget') ||
    key.includes('audio') ||
    key.includes('headphone') ||
    key.includes('earbud') ||
    key.includes('speaker') ||
    key.includes('electronic') ||
    key.includes('মোবাইল') ||
    key.includes('গ্যাজেট') ||
    key.includes('ইলেকট্রনিক্স')
  ) {
    return catMobileAccessoriesImg;
  }
  if (
    key.includes('accessor') ||
    key.includes('gift') ||
    key.includes('bag') ||
    key.includes('অ্যাক্সেসরিজ') ||
    key.includes('ব্যাগ')
  ) {
    return catAccessoriesJewelryImg;
  }
  if (
    key.includes('personal') ||
    key.includes('care') ||
    key.includes('skin') ||
    key.includes('beauty') ||
    key.includes('groom') ||
    key.includes('health') ||
    key.includes('cosmetic') ||
    key.includes('perfume') ||
    key.includes('পার্সোনাল') ||
    key.includes('সৌন্দর্য') ||
    key.includes('কেয়ার') ||
    key.includes('স্বাস্থ্য')
  ) {
    return catPersonalCareImg;
  }
  if (
    key.includes('cloth') ||
    key.includes('apparel') ||
    key.includes('shirt') ||
    key.includes('panjabi') ||
    key.includes('saree') ||
    key.includes('dress') ||
    key.includes('pant') ||
    key.includes('kids') ||
    key.includes('baby') ||
    key.includes('পোশাক') ||
    key.includes('কাপড়') ||
    key.includes('টি-শার্ট') ||
    key.includes('বাচ্চা')
  ) {
    return catClothingImg;
  }
  if (
    key.includes('fashion') ||
    key.includes('watch') ||
    key.includes('shoe') ||
    key.includes('sandal') ||
    key.includes('kitchen') ||
    key.includes('home') ||
    key.includes('ফ্যাশন') ||
    key.includes('ঘড়ি') ||
    key.includes('জুতা')
  ) {
    return catFashionImg;
  }
  return null;
}

interface CategoryIconStripProps {
  categories: string[];
  categoryImages?: Record<string, string>;
  products?: Product[];
  activeCategory: string;
  lang: AppLanguage;
  onSelectCategory: (cat: string) => void;
}

const CAT_BADGE_GRADIENTS = [
  'from-orange-400 to-amber-500',
  'from-sky-400 to-blue-600',
  'from-emerald-400 to-teal-600',
  'from-pink-400 to-rose-600',
  'from-violet-400 to-indigo-600',
  'from-amber-400 to-orange-600',
];

const CircularCategoryThumb: React.FC<{
  src: string | null;
  alt: string;
  isActive: boolean;
  fallbackIcon: React.ReactNode;
  fallbackGradient: string;
  activeRingClass?: string;
}> = ({
  src,
  alt,
  isActive,
  fallbackIcon,
  fallbackGradient,
  activeRingClass = 'border-[#F85606] ring-2 ring-[#F85606]/30 shadow-md',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <span
        className={`relative flex h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 bg-white transition duration-200 sm:h-13 sm:w-13 ${
          isActive
            ? `${activeRingClass} scale-105`
            : 'border-slate-200 shadow-xs group-hover:scale-105 group-hover:border-[#F85606]/70'
        }`}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full rounded-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-gradient-to-br text-white shadow-sm transition duration-200 sm:h-13 sm:w-13 ${fallbackGradient} ${
        isActive
          ? `${activeRingClass} scale-105`
          : 'border-white group-hover:scale-105'
      }`}
    >
      {fallbackIcon}
    </span>
  );
};

export const CategoryIconStrip: React.FC<CategoryIconStripProps> = ({
  categories,
  categoryImages = {},
  products = [],
  activeCategory,
  lang,
  onSelectCategory,
}) => {
  const t = getTranslations(lang);

  const firstProductImageByCategory = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of products) {
      if (!p || p.status === 'Inactive' || p.deletedAt) continue;
      const img = Array.isArray(p.images) ? p.images.find((u) => typeof u === 'string' && u.trim()) : '';
      if (!img) continue;
      const key = (p.category || '').trim().toLowerCase();
      if (key && !map[key]) map[key] = img;
    }
    return map;
  }, [products]);

  if (!categories.length) return null;

  return (
    <div className="sticky top-[104px] z-30 -mx-2.5 mb-3 border-b border-gray-100 bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm sm:top-[61px] sm:-mx-4 sm:px-4 md:top-[61px]">
      <section
        aria-label={t.categoriesMenu}
        className="no-scrollbar flex items-start gap-2.5 overflow-x-auto py-0.5 sm:gap-3.5"
      >
        {/* All Products */}
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className="sticky left-0 z-20 bg-white shadow-[4px_0_12px_rgba(0,0,0,0.06)] group flex w-15 shrink-0 cursor-pointer flex-col items-center gap-1 px-1 py-1 text-center sm:w-[72px]"
        >
          <CircularCategoryThumb
            src={categoryImages['all'] || catAllProductsImg}
            alt={t.allCategories}
            isActive={activeCategory === 'all'}
            fallbackIcon={<LayoutGrid className="h-5 w-5" />}
            fallbackGradient="from-[#0B1E38] to-[#1e3a5f]"
          />
          <span
            className={`line-clamp-2 text-[10px] font-extrabold leading-tight sm:text-[11px] ${
              activeCategory === 'all' ? 'text-[#F85606]' : 'text-[#0B1E38]'
            }`}
          >
            {t.allCategories}
          </span>
        </button>

        {/* Dedicated Free Delivery Category Shortcut */}
        <button
          type="button"
          onClick={() => onSelectCategory(FREE_DELIVERY_CATEGORY_KEY)}
          className="relative z-[1] group flex w-15 shrink-0 cursor-pointer flex-col items-center gap-1 text-center sm:w-[72px]"
        >
          <CircularCategoryThumb
            src={categoryImages[FREE_DELIVERY_CATEGORY_KEY] || catFreeDeliveryImg}
            alt={lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
            isActive={activeCategory === FREE_DELIVERY_CATEGORY_KEY}
            fallbackIcon={<Truck className="h-5 w-5 drop-shadow-xs" />}
            fallbackGradient="from-emerald-500 to-teal-600"
            activeRingClass="border-emerald-600 ring-2 ring-emerald-400/45 shadow-md"
          />
          <span className="line-clamp-2 text-[10px] font-extrabold leading-tight text-emerald-700 sm:text-[11px]">
            {lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
          </span>
        </button>

        {categories.map((cat, idx) => {
          const isActive = activeCategory === cat;
          const customImg =
            categoryImages[cat] ||
            getDefaultCategoryPhoto(cat) ||
            firstProductImageByCategory[cat.trim().toLowerCase()] ||
            catAllProductsImg;
          const grad = CAT_BADGE_GRADIENTS[idx % CAT_BADGE_GRADIENTS.length];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className="relative z-[1] group flex w-15 shrink-0 cursor-pointer flex-col items-center gap-1 text-center sm:w-[72px]"
            >
              <CircularCategoryThumb
                src={customImg}
                alt={getLocalizedCategory(cat, lang)}
                isActive={isActive}
                fallbackIcon={getCategoryIcon(cat)}
                fallbackGradient={grad}
              />
              <span
                className={`line-clamp-2 text-[10px] font-extrabold leading-tight sm:text-[11px] ${
                  isActive ? 'text-[#F85606]' : 'text-[#0B1E38]'
                }`}
              >
                {getLocalizedCategory(cat, lang)}
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
};
