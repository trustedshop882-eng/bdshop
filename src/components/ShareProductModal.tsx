import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, MessageCircle, Share2, X } from 'lucide-react';
import { AppLanguage, Product, StoreSettings } from '../types';
import { buildProductShareUrl } from '../utils/helpers';
import { getTranslations } from '../utils/i18n';
import { getLocalizedProductTitle } from '../utils/localize';

interface ShareProductModalProps {
  product: Product | null;
  settings: StoreSettings;
  lang: AppLanguage;
  onClose: () => void;
}

export const ShareProductModal: React.FC<ShareProductModalProps> = ({
  product,
  settings,
  lang,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  if (!product) return null;

  const t = getTranslations(lang);
  const title = getLocalizedProductTitle(product, lang);
  const shareUrl = buildProductShareUrl(product.id, settings.siteUrl);
  const shareText = `${title} — ${settings.shopName}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy method without prompt/alert
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.setAttribute('readonly', 'true');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        // ignore copy error
      }
      document.body.removeChild(ta);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const messengerHref = `https://www.facebook.com/dialog/send?link=${encodeURIComponent(shareUrl)}&redirect_uri=${encodeURIComponent(shareUrl)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E38]/65 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header with universal Back */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.back}</span>
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0B1E38]">
            <Share2 className="h-3.5 w-3.5 text-[#F97316]" />
            {t.shareProduct}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-[#0B1E38] hover:bg-[#0B1E38] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Product preview */}
          <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3">
            {product.images?.[0] ? (
              <img
                src={product.images[0]}
                alt={title}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-xl bg-white object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white text-2xl">
                {product.emoji || '🎁'}
              </div>
            )}
            <div className="min-w-0">
              <p className="line-clamp-2 text-xs font-extrabold text-[#0B1E38]">{title}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                {settings.shopName}
              </p>
            </div>
          </div>

          {/* Direct Link box */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="min-w-0 flex-1 bg-transparent px-2 text-xs font-semibold text-[#0B1E38] outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold text-white transition ${
                copied ? 'bg-emerald-600' : 'bg-[#0B1E38] hover:bg-[#122b4f]'
              }`}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t.linkCopied : t.copyLink}</span>
            </button>
          </div>

          {/* Social Share Actions */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
            <a
              href={facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#166FE5]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white" aria-hidden="true">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
              </svg>
              <span>Facebook</span>
            </a>
            <a
              href={messengerHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0084FF] px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0073e6]"
            >
              <span>Messenger</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
