import promoBkashImg from '../assets/images/promo_bkash_offer_1797629468689.jpg';
import promoNagadImg from '../assets/images/promo_fashion_accessories_1797629486262.jpg';
import promoDeliveryImg from '../assets/images/promo_fast_delivery_1797629470170.jpg';
import { PromoBannerSlide } from '../types';

export const DEFAULT_PROMO_BANNERS: PromoBannerSlide[] = [
  {
    id: 'promo-bkash-15',
    imageUrl: promoBkashImg,
    badgeEn: 'LIMITED OFFER',
    badgeBn: 'সীমিত সময়ের অফার',
    titleEn: '15% Off on bKash Payment',
    titleBn: 'বিকাশ পেমেন্টে ১৫% ছাড়',
    subtitleEn: 'Instant savings on electronics, gadgets & daily essentials.',
    subtitleBn: 'ইলেকট্রনিক্স, গ্যাজেট ও প্রয়োজনীয় পণ্যে তাৎক্ষণিক ছাড়।',
  },
  {
    id: 'promo-nagad-25',
    imageUrl: promoNagadImg,
    badgeEn: 'HOT DEAL',
    badgeBn: 'হট ডিল',
    titleEn: '25% Off on Nagad Payment',
    titleBn: 'নগদ পেমেন্টে ২৫% ছাড়',
    subtitleEn: 'Top fashion, watches, accessories & lifestyle picks.',
    subtitleBn: 'ফ্যাশন, ঘড়ি, এক্সেসরিজ ও লাইফস্টাইল পণ্যে বিশাল ছাড়।',
  },
  {
    id: 'promo-fast-delivery',
    imageUrl: promoDeliveryImg,
    badgeEn: 'FAST DELIVERY',
    badgeBn: 'দ্রুত ডেলিভারি',
    titleEn: 'Nationwide 48–72 Hour Delivery',
    titleBn: 'সারা বাংলাদেশে ৪৮–৭২ ঘণ্টায় ডেলিভারি',
    subtitleEn: 'Cash on delivery & safe tamper-proof packaging across Bangladesh.',
    subtitleBn: 'ক্যাশ অন ডেলিভারি ও নিরাপদ প্যাকেজিংয়ে সারা দেশে হোম ডেলিভারি।',
  },
];
