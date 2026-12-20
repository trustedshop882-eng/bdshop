import React, { useState } from 'react';
import { ArrowLeft, BadgeCheck, MessageSquareWarning, Star, Trash2, X } from 'lucide-react';
import { Product, ProductReview } from '../types';
import { fsDeleteReview, fsSaveProduct } from '../lib/firestoreStore';
import { apiDeleteReview } from '../utils/helpers';

interface AdminReviewsTabProps {
  reviews: ProductReview[];
  adminToken: string;
  onBack?: () => void;
  onReviewsChanged: (nextReviews: ProductReview[], updatedProduct?: Product) => void;
  onToast: (msg: string) => void;
}

export const AdminReviewsTab: React.FC<AdminReviewsTabProps> = ({
  reviews,
  adminToken,
  onBack,
  onReviewsChanged,
  onToast,
}) => {
  const [deletingId, setDeletingId] = useState<string>('');
  const [query, setQuery] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const filtered = reviews.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (r.productTitle || '').toLowerCase().includes(q) ||
      (r.customerName || '').toLowerCase().includes(q) ||
      (r.comment || '').toLowerCase().includes(q)
    );
  });

  const handleDelete = async (review: ProductReview) => {
    setDeletingId(review.reviewId);
    const res = await apiDeleteReview(review.reviewId, adminToken);
    setDeletingId('');
    if (!res.ok) {
      onToast('Could not delete review. Please try again.');
      return;
    }
    void fsDeleteReview(review.reviewId);
    if (res.product) {
      void fsSaveProduct(res.product);
    }
    onReviewsChanged(res.reviews || reviews.filter((r) => r.reviewId !== review.reviewId), res.product);
    onToast('Review deleted and product rating updated.');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] hover:bg-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          )}
          <div>
            <h3 className="text-sm font-black text-[#0B1E38]">
              Customer Reviews Management ({reviews.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              View submitted ratings, comments, and customer photos. Deleting a review updates the product rating automatically.
            </p>
          </div>
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search product, customer, comment..."
          className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
          <MessageSquareWarning className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-2 text-sm font-black text-[#0B1E38]">No customer reviews found</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Verified customers can submit reviews from My Orders after placing an order.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => (
            <div
              key={rev.reviewId}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black text-[#0B1E38]">
                      {rev.productTitle || `Product #${rev.productId}`}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">•</span>
                    <span className="text-xs font-extrabold text-[#F97316]">
                      {rev.customerName}
                    </span>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        <BadgeCheck className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-slate-200 text-slate-200'
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-[11px] font-bold text-slate-400">
                      {new Date(rev.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={deletingId === rev.reviewId}
                  onClick={() => handleDelete(rev)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{deletingId === rev.reviewId ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                {rev.comment}
              </p>

              {rev.photos && rev.photos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {rev.photos.map((photo, idx) => (
                    <button
                      key={`${rev.reviewId}-adm-p-${idx}`}
                      type="button"
                      onClick={() => setLightboxUrl(photo)}
                      className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 transition hover:ring-2 hover:ring-[#F97316]"
                      aria-label="Open review photo"
                    >
                      <img
                        src={photo}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close photo"
            className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Customer review photo"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
