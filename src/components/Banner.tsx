import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DEFAULT_PROMO_BANNERS } from '../data/defaultPromoBanners';
import { AppLanguage, PromoBannerSlide, StoreSettings } from '../types';
import { getLocalizedSettingText } from '../utils/localize';

interface BannerProps {
  settings: StoreSettings;
  lang: AppLanguage;
}

export const Banner: React.FC<BannerProps> = ({ settings, lang }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides: PromoBannerSlide[] = useMemo(() => {
    const hasCustom = Array.isArray(settings.promoBanners) && settings.promoBanners.length > 0;
    const source = hasCustom ? settings.promoBanners! : DEFAULT_PROMO_BANNERS;
    return source.filter((b) => b && b.enabled !== false && (b.imageUrl || b.titleEn || b.titleBn || b.badgeEn || b.badgeBn));
  }, [settings.promoBanners]);

  useEffect(() => {
    if (activeIndex >= slides.length) setActiveIndex(0);
  }, [activeIndex, slides.length]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (settings.showBanner === 'no' || slides.length === 0) return null;

  const current = slides[activeIndex] || slides[0];
  if (!current) return null;

  const badgeText = lang === 'bn' ? current.badgeBn || current.badgeEn : current.badgeEn || current.badgeBn;
  const titleText =
    (lang === 'bn' ? current.titleBn || current.titleEn : current.titleEn || current.titleBn) ||
    getLocalizedSettingText(settings, 'bannerText', lang);
  const subtitleText =
    lang === 'bn' ? current.subtitleBn || current.subtitleEn : current.subtitleEn || current.subtitleBn;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      className="group relative mb-3.5 overflow-hidden rounded-2xl bg-[#0B1E38] shadow-md shadow-[#0B1E38]/10 sm:rounded-3xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label={lang === 'bn' ? 'প্রোমোশনাল ব্যানার' : 'Promotional banners'}
    >
      <div className="relative h-44 w-full overflow-hidden sm:h-64 md:h-72">
        {slides.map((slide, idx) =>
          slide.imageUrl ? (
            <img
              key={slide.id || idx}
              src={slide.imageUrl}
              alt={lang === 'bn' ? slide.titleBn || settings.shopName : slide.titleEn || settings.shopName}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                idx === activeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
          ) : (
            <div
              key={slide.id || idx}
              aria-hidden="true"
              className={`absolute inset-0 h-full w-full bg-gradient-to-br from-[#0B1E38] via-[#122b4f] to-[#F97316]/35 transition-opacity duration-700 ${
                idx === activeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
          )
        )}

        {/* Brand-safe contrast scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1E38]/88 via-[#0B1E38]/45 to-transparent"
        />

        {/* Slide overlay text */}
        {(titleText || badgeText || subtitleText) && (
          <div className="relative z-10 flex h-full max-w-[78%] flex-col justify-center px-4 py-3 text-white sm:max-w-[60%] sm:px-8">
            {badgeText && (
              <span className="mb-1.5 inline-flex w-fit items-center rounded-sm bg-[#F97316] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white sm:text-[11px]">
                {badgeText}
              </span>
            )}
            {titleText && (
              <h2 className="text-base font-black leading-tight text-white text-balance drop-shadow-sm sm:text-2xl md:text-3xl">
                {titleText}
              </h2>
            )}
            {subtitleText && (
              <p className="mt-1 line-clamp-2 text-[11px] font-medium text-slate-100/95 sm:mt-2 sm:text-sm">
                {subtitleText}
              </p>
            )}
            <a
              href="#catalog-section"
              className="mt-2.5 inline-flex w-fit items-center gap-1 rounded-full bg-[#F85606] px-4 py-1.5 text-[11px] font-black text-white shadow-md transition hover:bg-[#e04a00] sm:mt-3.5 sm:px-5 sm:py-2 sm:text-xs"
            >
              <span>{lang === 'bn' ? 'এখনই কিনুন' : 'Shop Now'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        {/* Numeric Slide Counter (e.g. 1/5) */}
        <span className="absolute right-3 top-2.5 z-20 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-black text-white backdrop-blur-xs tabular-nums sm:text-[11px]">
          {activeIndex + 1}/{slides.length}
        </span>

        {/* Prev / Next Chevrons */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={lang === 'bn' ? 'আগের ব্যানার' : 'Previous banner'}
              className="absolute left-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#0B1E38]/65 text-white opacity-80 backdrop-blur-xs transition hover:bg-[#F97316] sm:left-3 sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={lang === 'bn' ? 'পরের ব্যানার' : 'Next banner'}
              className="absolute right-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#0B1E38]/65 text-white opacity-80 backdrop-blur-xs transition hover:bg-[#F97316] sm:right-3 sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}

        {/* Slide Indicators */}
        {slides.length > 1 && (
          <div className="absolute bottom-2.5 right-3 z-20 flex items-center gap-1.5 sm:bottom-3.5 sm:right-5">
            {slides.map((slide, idx) => (
              <button
                key={`dot-${slide.id || idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`${lang === 'bn' ? 'স্লাইড' : 'Slide'} ${idx + 1}`}
                className={`h-2 cursor-pointer rounded-full transition-all ${
                  idx === activeIndex ? 'w-6 bg-[#F97316]' : 'w-2 bg-white/60 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Dark-Slate Trust Strip */}
      <div className="grid grid-cols-3 divide-x divide-white/15 bg-[#0F172A] px-2 py-2 text-center text-[10px] font-extrabold text-white sm:py-2.5 sm:text-xs">
        <div className="flex items-center justify-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>{lang === 'bn' ? 'নিরাপদ পেমেন্ট' : 'Safe Payment'}</span>
        </div>
        <div className="flex items-center justify-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
          <span>{lang === 'bn' ? 'দ্রুত ডেলিভারি' : 'Fast Delivery'}</span>
        </div>
        <div className="flex items-center justify-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          <span>{lang === 'bn' ? 'পোস্ট অফিস ডেলিভারি' : 'Post Office Delivery'}</span>
        </div>
      </div>
    </section>
  );
};
