import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, ShieldCheck, ShoppingCart, Star, Truck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { authFetch } from '@/lib/firebase';
import { formatDateIN, formatINR } from '@/lib/format';
import { checkPincodeServiceability } from '@/lib/pricing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { products, reviews, addToCart, refreshCatalog, deliveryPincode } = useStore();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const product = products.find((p) => p.slug === slug);
  const [qty, setQty] = useState(product?.minOrderQty ?? 1);
  const [pinInput, setPinInput] = useState(deliveryPincode);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [quoteQty, setQuoteQty] = useState(50);
  const [quoteNotes, setQuoteNotes] = useState('');

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold">Product Not Found</h1>
        <Link to="/marketplace">
          <Button className="mt-4">Back to Marketplace</Button>
        </Link>
      </div>
    );
  }

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const serviceInfo = checkPincodeServiceability(pinInput);
  const related = products
    .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 3);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Sign In Required', 'Please sign in to submit a review.', 'error');
      return;
    }
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      const resp = await authFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, rating, comment: comment.trim() }),
      });
      if (!resp.ok) {
        const err = (await resp.json()) as { error?: string };
        throw new Error(err.error ?? 'Could not save review.');
      }
      setComment('');
      await refreshCatalog();
      toast('Review Published', 'Your verified review has been saved.');
    } catch (err) {
      toast('Review Error', err instanceof Error ? err.message : 'Failed to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleBulkQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Sign In Required', 'Please sign in to request a bulk quotation.', 'error');
      return;
    }
    try {
      const resp = await authFetch('/api/quotations', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'produce_bulk',
          targetTitle: product.title,
          sellerKey: product.sellerKey,
          requestedQty: quoteQty,
          unit: product.unit,
          notes: quoteNotes || 'Bulk inquiry',
        }),
      });
      if (!resp.ok) throw new Error('Could not submit quotation.');
      setQuoteNotes('');
      toast('Bulk Quotation Sent', `Seller ${product.sellerName} has received your request.`);
    } catch (err) {
      toast('Error', err instanceof Error ? err.message : 'Failed to request quote.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <img
              src={product.imageUrl}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <p className="text-xs font-semibold text-[#92400E] dark:text-amber-300">
            {product.categoryName}
            {product.isOrganic ? ' · Certified Organic' : ''}
            {product.isRegulated && product.regulatoryLicenseRef
              ? ` · License ${product.regulatoryLicenseRef}`
              : ''}
          </p>

          <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900 dark:text-slate-100">
            {product.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#166534] dark:text-emerald-400" />
              {product.sellerName}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="h-4 w-4" /> {product.originDistrict}, {product.originState}
            </span>
            <span className="flex items-center gap-1 font-mono-num">
              <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" /> {product.ratingAvg.toFixed(1)} ({product.ratingCount})
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {product.description}
          </p>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-mono-num text-3xl font-extrabold text-[#14532D] dark:text-emerald-400">
              {formatINR(product.pricePaise)}
            </span>
            <span className="text-sm text-slate-500">per {product.unit}</span>
            {product.mrpPaise && product.mrpPaise > product.pricePaise && (
              <span className="font-mono-num text-sm text-slate-400 line-through">
                {formatINR(product.mrpPaise)}
              </span>
            )}
          </div>

          {product.vertical === 'produce' && (
            <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Harvest & Shelf Life</p>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  Harvested {formatDateIN(product.harvestDate)} · Expected shelf life ~{product.shelfLifeDays ?? 7} days
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Storage Guidance</p>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  {product.storageInstructions ?? 'Keep in a cool, ventilated place.'}
                </p>
              </div>
            </div>
          )}

          {/* PIN Checker */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Truck className="h-4 w-4 text-[#166534] dark:text-emerald-400" />
              <span>PIN Code Delivery Serviceability</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Input
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.slice(0, 6))}
                placeholder="6-digit PIN"
                className="max-w-[150px] font-mono-num"
              />
              <div className="text-xs">
                {serviceInfo.serviceable ? (
                  <p className="font-medium text-[#166534] dark:text-emerald-400">
                    {serviceInfo.zoneName} · Est. {serviceInfo.estimatedDaysLabel} · Shipping{' '}
                    {formatINR(serviceInfo.baseShippingPaise)}
                  </p>
                ) : (
                  <p className="text-red-600">{serviceInfo.zoneName}</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(product.minOrderQty, q - 1))}
                className="min-h-[42px] px-3.5 text-base font-bold"
              >
                -
              </button>
              <span className="px-4 font-mono-num text-sm font-semibold">
                {qty} {product.unit}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.availableQty, q + 1))}
                className="min-h-[42px] px-3.5 text-base font-bold"
              >
                +
              </button>
            </div>

            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                const res = addToCart(product, qty);
                toast(
                  res.ok ? 'Added to Cart' : 'Unavailable',
                  res.message ?? product.title,
                  res.ok ? 'success' : 'error',
                );
              }}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Add to Cart</span>
            </Button>

            <Button
              size="lg"
              onClick={() => {
                const res = addToCart(product, qty);
                if (res.ok) navigate('/checkout');
                else toast('Unavailable', res.message, 'error');
              }}
            >
              <span>Buy Now</span>
            </Button>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-[#166534] dark:text-emerald-400" />
            <span className="font-mono-num">
              Min order {product.minOrderQty} {product.unit} · {product.availableQty} {product.unit} available
            </span>
          </p>
        </div>
      </div>

      {/* Reviews & Bulk Quotation */}
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-heading text-xl font-bold">Customer Reviews</h2>
          <div className="mt-4 space-y-3">
            {productReviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet. Be the first buyer to review.</p>
            ) : (
              productReviews.map((rev) => (
                <div key={rev.id} className="border-b border-slate-200 pb-3 last:border-0 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{rev.buyerName}</span>
                    <span className="text-[#F59E0B]">{'★'.repeat(rev.rating)}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{rev.comment}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="mt-6 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold">Write a Review</h3>
            <div className="flex gap-2">
              <select
                aria-label="Rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
              <Input
                placeholder="Share freshness or packaging feedback..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
              />
            </div>
            <Button type="submit" size="sm" disabled={submittingReview}>
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="font-heading text-xl font-bold">Business & Bulk Quotation</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Restaurants, hotels, and wholesalers can request custom bulk pricing directly from the seller.
          </p>
          <form onSubmit={handleBulkQuote} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium">Requested Quantity ({product.unit})</label>
              <Input
                type="number"
                min={10}
                value={quoteQty}
                onChange={(e) => setQuoteQty(Number(e.target.value))}
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium">Delivery Schedule & Notes</label>
              <Input
                placeholder="e.g., Weekly recurring supply to Pune hotel kitchen"
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline">
              Request Bulk Quotation
            </Button>
          </form>
        </Card>
      </div>

      {related.length > 0 && (
        <div className="mt-12">
          <h2 className="font-heading text-xl font-bold">Related Listings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                to={`/product/${r.slug}`}
                className="rounded-xl border border-slate-200 bg-white p-4 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="font-semibold text-slate-900 dark:text-slate-100">{r.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {r.originDistrict}, {r.originState}
                </p>
                <p className="mt-2 font-mono-num font-bold text-[#166534] dark:text-emerald-400">
                  {formatINR(r.pricePaise)} / {r.unit}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
