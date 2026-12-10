import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CartItem,
  MachineryListing,
  MandiPriceRow,
  MarketplaceVertical,
  Product,
  RentalBooking,
  ReviewItem,
} from '@/types/domain';

interface StoreContextValue {
  products: Product[];
  machinery: MachineryListing[];
  rentalBookings: RentalBooking[];
  marketPrices: MandiPriceRow[];
  reviews: ReviewItem[];
  commissionsBps: Record<MarketplaceVertical, number>;
  razorpayConfigured: boolean;
  loadingCatalog: boolean;
  cart: CartItem[];
  wishlistIds: string[];
  deliveryPincode: string;
  setDeliveryPincode: (pin: string) => void;
  refreshCatalog: () => Promise<void>;
  addToCart: (product: Product, qty?: number) => { ok: boolean; message?: string };
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [machinery, setMachinery] = useState<MachineryListing[]>([]);
  const [rentalBookings, setRentalBookings] = useState<RentalBooking[]>([]);
  const [marketPrices, setMarketPrices] = useState<MandiPriceRow[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [commissionsBps, setCommissionsBps] = useState<Record<MarketplaceVertical, number>>({
    produce: 300,
    essentials: 500,
    machinery: 200,
  });
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('agri_cart_v1');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('agri_wishlist_v1');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [deliveryPincode, setDeliveryPincode] = useState<string>('751007');

  const refreshCatalog = useCallback(async () => {
    try {
      const resp = await fetch('/api/bootstrap');
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        products: Product[];
        machinery: MachineryListing[];
        rentalBookings: RentalBooking[];
        marketPrices: MandiPriceRow[];
        reviews: ReviewItem[];
        commissionsBps: Record<MarketplaceVertical, number>;
        razorpayConfigured: boolean;
      };
      setProducts(data.products ?? []);
      setMachinery(data.machinery ?? []);
      setRentalBookings(data.rentalBookings ?? []);
      setMarketPrices(data.marketPrices ?? []);
      setReviews(data.reviews ?? []);
      if (data.commissionsBps) setCommissionsBps(data.commissionsBps);
      setRazorpayConfigured(Boolean(data.razorpayConfigured));
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    localStorage.setItem('agri_cart_v1', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('agri_wishlist_v1', JSON.stringify(wishlistIds));
  }, [wishlistIds]);

  const addToCart = (product: Product, qty = product.minOrderQty) => {
    const safeQty = Math.max(product.minOrderQty, qty);
    if (product.availableQty < safeQty) {
      return { ok: false, message: `Only ${product.availableQty} ${product.unit} left in stock.` };
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.availableQty, existing.quantity + safeQty);
        return prev.map((i) => (i.product.id === product.id ? { ...i, quantity: nextQty } : i));
      }
      return [...prev, { product, quantity: safeQty }];
    });
    return { ok: true };
  };

  const updateCartQty = (productId: string, qty: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const clamped = Math.min(item.product.availableQty, Math.max(item.product.minOrderQty, qty));
          return { ...item, quantity: clamped };
        })
        .filter((item) => item.quantity > 0),
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        machinery,
        rentalBookings,
        marketPrices,
        reviews,
        commissionsBps,
        razorpayConfigured,
        loadingCatalog,
        cart,
        wishlistIds,
        deliveryPincode,
        setDeliveryPincode,
        refreshCatalog,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
