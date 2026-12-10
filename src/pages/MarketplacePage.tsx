import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw } from 'lucide-react';
import { useStore } from '@/contexts/CartContext';
import { checkPincodeServiceability } from '@/lib/pricing';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { MarketplaceVertical } from '@/types/domain';

export function MarketplacePage({
  vertical,
}: {
  vertical: Extract<MarketplaceVertical, 'produce' | 'essentials'>;
}) {
  const { products, loadingCatalog, deliveryPincode, setDeliveryPincode } = useStore();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') ?? 'all');
  const [selectedState, setSelectedState] = useState('all');
  const [organicOnly, setOrganicOnly] = useState(searchParams.get('organic') === 'true');
  const [inStockOnly, setInStockOnly] = useState(true);
  const [maxPriceInr, setMaxPriceInr] = useState<string>('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>('featured');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 200);
    return () => clearTimeout(timer);
  }, [query]);

  const verticalProducts = useMemo(
    () => products.filter((p) => p.vertical === vertical && p.isApproved),
    [products, vertical],
  );

  const categories = useMemo(
    () => Array.from(new Set(verticalProducts.map((p) => `${p.categorySlug}|${p.categoryName}`))),
    [verticalProducts],
  );

  const states = useMemo(
    () => Array.from(new Set(verticalProducts.map((p) => p.originState))).sort(),
    [verticalProducts],
  );

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const maxPaise = maxPriceInr ? Number(maxPriceInr) * 100 : Infinity;

    const list = verticalProducts.filter((p) => {
      if (
        q &&
        !`${p.title} ${p.sellerName} ${p.originDistrict} ${p.originState} ${p.categoryName}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (selectedState !== 'all' && p.originState !== selectedState) return false;
      if (organicOnly && !p.isOrganic) return false;
      if (inStockOnly && p.availableQty <= 0) return false;
      if (p.pricePaise > maxPaise) return false;
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.pricePaise - b.pricePaise);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.pricePaise - a.pricePaise);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.ratingAvg - a.ratingAvg);
    return list;
  }, [
    verticalProducts,
    debouncedQuery,
    selectedCategory,
    selectedState,
    organicOnly,
    inStockOnly,
    maxPriceInr,
    sortBy,
  ]);

  const serviceability = checkPincodeServiceability(deliveryPincode);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedState('all');
    setOrganicOnly(false);
    setInStockOnly(true);
    setMaxPriceInr('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="font-heading text-3xl font-bold text-slate-900 dark:text-slate-100">
            {vertical === 'produce' ? 'Fresh Agricultural Produce' : 'Farm Essentials Marketplace'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {vertical === 'produce'
              ? 'Direct farm produce with transparent harvest dates and verified farmer origins.'
              : 'Seeds, fertilizers, irrigation systems, and farming tools. Regulated items display verified dealer license references.'}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-slate-500 dark:text-slate-400">PIN:</span>
          <input
            aria-label="Delivery PIN code"
            value={deliveryPincode}
            onChange={(e) => setDeliveryPincode(e.target.value.slice(0, 6))}
            className="w-16 bg-transparent font-mono-num font-semibold text-slate-900 focus:outline-none dark:text-slate-100"
          />
          <span className="text-slate-400">·</span>
          <span className={serviceability.serviceable ? 'text-[#166534] dark:text-emerald-400' : 'text-red-600'}>
            {serviceability.zoneName}
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-900">
        <Input
          placeholder="Search crop, seller, district..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <select
          aria-label="Filter by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <option value="all">All Categories</option>
          {categories.map((entry) => {
            const [slug, name] = entry.split('|');
            return (
              <option key={slug} value={slug}>
                {name}
              </option>
            );
          })}
        </select>

        <select
          aria-label="Filter by state"
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <option value="all">All States</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <Input
          type="number"
          min={1}
          placeholder="Max price (INR)"
          value={maxPriceInr}
          onChange={(e) => setMaxPriceInr(e.target.value)}
        />

        <select
          aria-label="Sort products"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Customer Rating</option>
        </select>

        <div className="flex items-center justify-between gap-2 px-1">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={organicOnly}
              onChange={(e) => setOrganicOnly(e.target.checked)}
              className="h-4 w-4 accent-[#166534]"
            />
            Organic
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-4 w-4 accent-[#166534]"
            />
            In Stock
          </label>
          <button
            type="button"
            onClick={resetFilters}
            title="Reset Filters"
            aria-label="Reset Filters"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Results */}
      {loadingCatalog ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="h-80 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <Filter className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 font-heading text-lg font-semibold">No matching listings found</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try clearing filters or searching another crop or state.
          </p>
          <Button className="mt-4" variant="outline" onClick={resetFilters}>
            Clear All Filters
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
