import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Heart, ShoppingCart, Sprout, Star } from 'lucide-react';
import { useStore } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { formatDateIN, formatINR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Product } from '@/types/domain';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, wishlistIds } = useStore();
  const { t } = useLanguage();
  const { lowBandwidth } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);

  const handleAdd = () => {
    const res = addToCart(product, product.minOrderQty);
    if (!res.ok) {
      toast('Stock Limit', res.message, 'error');
      return;
    }
    toast('Added to Cart', `${product.title} (${product.minOrderQty} ${product.unit})`);
  };

  const handleBuyNow = () => {
    const res = addToCart(product, product.minOrderQty);
    if (!res.ok) {
      toast('Stock Limit', res.message, 'error');
      return;
    }
    navigate('/checkout');
  };

  return (
    <Card className="group flex flex-col overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800">
        {lowBandwidth || imgError ? (
          <Link
            to={`/product/${product.slug}`}
            className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-emerald-50 to-stone-100 p-4 text-center dark:from-emerald-950 dark:to-slate-900"
          >
            <Sprout className="h-8 w-8 text-[#166534] dark:text-emerald-400" />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {product.title}
            </span>
          </Link>
        ) : (
          <Link to={`/product/${product.slug}`}>
            <img
              src={product.imageUrl}
              alt={product.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm hover:text-red-600 dark:bg-slate-900/90 dark:text-slate-200"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {/* Clean unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate font-medium text-[#92400E] dark:text-amber-300">
            {product.categoryName}
            {product.isOrganic ? ` · ${t('organicBadge')}` : ''}
          </span>
          <span className="flex shrink-0 items-center gap-1 font-mono-num text-slate-700 dark:text-slate-200">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : 'New'}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="mt-1.5 line-clamp-2 font-heading text-base font-semibold text-slate-900 hover:text-[#166534] dark:text-slate-100 dark:hover:text-emerald-400"
        >
          {product.title}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="truncate">{product.sellerName}</span>
          {product.sellerVerified && (
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-[#166534] dark:text-emerald-400"
              aria-label="Verified Seller"
            />
          )}
        </div>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {product.originDistrict}, {product.originState}
          {product.harvestDate ? ` · Harvested ${formatDateIN(product.harvestDate)}` : ''}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-mono-num text-lg font-bold text-[#14532D] dark:text-emerald-400">
                {formatINR(product.pricePaise)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400"> / {product.unit}</span>
              {product.mrpPaise && product.mrpPaise > product.pricePaise && (
                <span className="ml-2 font-mono-num text-xs text-slate-400 line-through">
                  {formatINR(product.mrpPaise)}
                </span>
              )}
            </div>
            <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
              {product.availableQty} {product.unit} left
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleAdd}
              disabled={product.availableQty === 0}
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>{t('addToCart')}</span>
            </Button>
            <Button size="sm" onClick={handleBuyNow} disabled={product.availableQty === 0}>
              <span>{t('buyNow')}</span>
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
