import React, { useEffect, useState } from 'react';
import {
  Flame,
  Heart,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { AppLanguage, Product } from '../types';
import { getProductPricing } from '../utils/helpers';
import { getTranslations } from '../utils/i18n';
import { formatLocalizedNumber, getLocalizedProductTitle } from '../utils/localize';

import { CountdownTimer } from './CountdownTimer';

interface ProductCardProps {
  product: Product;
  lang: AppLanguage;
  density?: 'grid2' | 'grid3' | 'grid4';
  isWishlisted?: boolean;
  onOpen: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onShare: (product: Product) => void;
  onToggleWishlist?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  lang,
  density = 'grid2',
  isWishlisted = false,
  onOpen,
  onAddToCart,
  onBuyNow,
  onShare,
  onToggleWishlist,
}) => {
  const t = getTranslations(lang);
  const compact = density === 'grid4' || density === 'grid3';
  const firstImage = product.images && product.images.length > 0 ? product.images[0] : '';
  const [imgFailed, setImgFailed] = useState(false);
  const [expireTick, setExpireTick] = useState(0);

  useEffect(() => {
    setImgFailed(false);
  }, [firstImage]);

  const showImage = Boolean(firstImage) && !imgFailed;
  // Re-evaluate pricing whenever expireTick increments so expired offers auto-revert immediately
  const nowMs = expireTick >= 0 ? Date.now() : Date.now();
  const { basePrice, effectivePrice, hasDiscount, discountPercent, isTimedActive, expiresAt } =
    getProductPricing(product, nowMs);
  const localizedTitle = getLocalizedProductTitle(product, lang);
  const offerBadgeText = (product.offerBadge || '').trim();
  const ratingCount = Number(product.reviewCount) || 0;
  const ratingAvg = ratingCount > 0 ? Number(product.ratingAvg) || 0 : 0;

  return (
    <article className="group flex w-full flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:rounded-2xl">
      <div className="relative aspect-square w-full overflow-hidden bg-[#F8FAFC]">
        <button
          type="button"
          onClick={() => onOpen(product)}
          className="flex h-full w-full cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-[#0B1E38]"
        >
          {showImage ? (
            <img
              src={firstImage}
              alt={localizedTitle}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <span
              className={`${compact ? 'text-2xl sm:text-4xl' : 'text-5xl sm:text-6xl'} select-none`}
              aria-hidden="true"
            >
              {product.emoji || '🎁'}
            </span>
          )}
        </button>

        {/* Top-Left Customizable Special Offer Badge (empty when no badge is set) */}
        {offerBadgeText && (
          <div
            className={`pointer-events-none absolute top-1 left-1 z-10 inline-flex max-w-[calc(100%-8px)] items-center gap-0.5 rounded-full bg-gradient-to-r from-rose-600 to-[#F85606] font-black leading-none text-white shadow-sm ${
              compact
                ? 'px-1 py-0.5 text-[7px] sm:top-1.5 sm:left-1.5 sm:gap-1 sm:px-2 sm:py-1 sm:text-[9px]'
                : 'gap-1 px-2 py-1 text-[9px] sm:top-2 sm:left-2 sm:px-2.5 sm:py-1 sm:text-[10px]'
            }`}
          >
            <Flame className={compact ? 'h-2 w-2 shrink-0 fill-amber-200 text-amber-200 sm:h-2.5 sm:w-2.5' : 'h-2.5 w-2.5 shrink-0 fill-amber-200 text-amber-200 sm:h-3 sm:w-3'} />
            <span className="truncate">{offerBadgeText}</span>
          </div>
        )}

        {/* Top-Right Love (Wishlist) & Share Icons aligned neatly on the RIGHT side */}
        <div className={`absolute right-1 top-1 z-10 flex flex-col gap-1 ${compact ? 'hidden sm:flex' : 'flex sm:right-2 sm:top-2'}`}>
          {onToggleWishlist && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product);
              }}
              aria-label={t.myWishlist}
              title={t.myWishlist}
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-xs backdrop-blur-xs transition ${
                isWishlisted ? 'text-rose-500' : 'text-slate-600 hover:text-rose-500'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-rose-500' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare(product);
            }}
            aria-label={t.shareProduct}
            title={t.shareProduct}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#0B1E38] shadow-xs backdrop-blur-xs transition hover:bg-[#0B1E38] hover:text-white"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Bottom-left Free Delivery Badge */}
        {product.isFreeDelivery && !compact && (
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-[#0B1E38] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-sm sm:text-[10px]">
            <Truck className="h-2.5 w-2.5 text-[#F97316]" />
            {t.freeDelivery}
          </span>
        )}
      </div>

      {/* Product Info */}
      <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-1 sm:p-2' : 'p-2.5 sm:p-3'}`}>
        <div>
          <h3
            onClick={() => onOpen(product)}
            className={`line-clamp-2 cursor-pointer font-bold leading-snug text-[#0B1E38] transition group-hover:text-[#F97316] ${
              compact ? 'min-h-[2.2em] text-[8.5px] sm:text-[11px]' : 'min-h-[2.4em] text-xs sm:text-sm'
            }`}
          >
            {localizedTitle}
          </h3>

          {/* Live Countdown Timer directly below product title when timed offer is active */}
          {isTimedActive && expiresAt && !compact && (
            <CountdownTimer
              expiresAt={expiresAt}
              lang={lang}
              compact
              onExpire={() => setExpireTick((v) => v + 1)}
            />
          )}

          {/* Official Warranty Badge ONLY (no duration text!) */}
          {product.officialWarranty && (
            <div className={`mt-1 inline-flex max-w-full items-center gap-0.5 rounded-sm border border-[#0B1E38]/15 bg-[#0B1E38]/5 font-extrabold text-[#0B1E38] ${compact ? 'px-1 py-0.5 text-[6.5px] sm:text-[9px]' : 'px-1.5 py-0.5 text-[9px] sm:text-[10px]'}`}>
              <ShieldCheck className={compact ? 'h-2 w-2 shrink-0 text-[#F97316] sm:h-2.5 sm:w-2.5' : 'h-3 w-3 shrink-0 text-[#F97316]'} />
              <span className="truncate">{t.officialWarranty}</span>
            </div>
          )}

          {/* Price */}
          <div className={`mt-1 flex flex-wrap items-baseline ${compact ? 'gap-x-1 gap-y-0.5' : 'gap-1.5'}`}>
            <span className={`font-black text-[#0B1E38] tabular-nums ${compact ? 'text-[9.5px] sm:text-xs' : 'text-sm sm:text-base'}`}>
              ৳{formatLocalizedNumber(effectivePrice, lang)}
            </span>
            {hasDiscount && (
              <span className={`font-semibold text-slate-400 line-through tabular-nums ${compact ? 'text-[7.5px] sm:text-[10px]' : 'text-[11px] sm:text-xs'}`}>
                ৳{formatLocalizedNumber(basePrice, lang)}
              </span>
            )}
            {hasDiscount && discountPercent > 0 && !offerBadgeText && (
              <span className={`font-black text-[#F85606] tabular-nums ${compact ? 'text-[7px] sm:text-[9px]' : 'text-[10px]'}`}>
                -{formatLocalizedNumber(discountPercent, lang)}%
              </span>
            )}
          </div>

          {/* Pickaboo-style Gold Star Ratings */}
          {ratingCount > 0 && (
            <div className={`mt-1 flex items-center gap-0.5 ${compact ? 'text-[8px] sm:text-[10px]' : 'text-[11px]'}`}>
              <div className="flex items-center text-amber-400" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`${compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} ${
                      star <= Math.round(ratingAvg)
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-slate-200 text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="ml-0.5 font-black text-[#0B1E38] tabular-nums">
                {formatLocalizedNumber(ratingAvg.toFixed(1), lang)}
              </span>
              <span className="font-semibold text-slate-400 tabular-nums">
                ({formatLocalizedNumber(ratingCount, lang)})
              </span>
            </div>
          )}
        </div>

        {/* Bottom Side-by-Side Action Tile Buttons: Add to Cart (Left) & Order (Right) */}
        <div className={`grid grid-cols-2 ${compact ? 'mt-1.5 gap-1' : 'mt-2.5 gap-1.5'}`}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            aria-label={t.addToCart}
            className={`inline-flex w-full cursor-pointer items-center justify-center rounded-md border border-[#0B1E38] bg-white font-extrabold text-[#0B1E38] transition hover:bg-[#0B1E38] hover:text-white active:scale-[0.98] ${
              compact ? 'h-6 px-0.5 text-[7px] sm:h-7 sm:text-[9px] sm:gap-1' : 'h-9 gap-1 px-1.5 text-[11px] rounded-lg'
            }`}
          >
            <ShoppingCart className={compact ? 'h-2.5 w-2.5 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
            <span className={compact ? 'hidden truncate sm:inline' : 'truncate'}>{t.addToCart}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBuyNow(product);
            }}
            aria-label={t.orderNow}
            className={`inline-flex w-full cursor-pointer items-center justify-center rounded-md bg-[#F97316] font-extrabold text-white transition hover:bg-[#ea580c] active:scale-[0.98] ${
              compact ? 'h-6 px-0.5 text-[7px] sm:h-7 sm:text-[9px] sm:gap-1' : 'h-9 gap-1 px-1.5 text-[11px] rounded-lg'
            }`}
          >
            <ShoppingBag className={compact ? 'h-2.5 w-2.5 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
            <span className={compact ? 'hidden truncate sm:inline' : 'truncate'}>{t.orderNow}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
