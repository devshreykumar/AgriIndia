import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { authFetch } from '@/lib/firebase';
import { formatINR } from '@/lib/format';
import { calculateCartTotals, checkPincodeServiceability } from '@/lib/pricing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { OrderRecord } from '@/types/domain';

export function CartCheckoutPage() {
  const {
    cart,
    razorpayConfigured,
    updateCartQty,
    removeFromCart,
    clearCart,
    refreshCatalog,
  } = useStore();
  const { user, workspace, refreshWorkspace } = useAuth();
  const { toast } = useToast();

  const addresses = workspace.addresses;
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'demo_test' | 'razorpay_test' | 'cod'>('demo_test');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const [newRecipient, setNewRecipient] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLine1, setNewLine1] = useState('');
  const [newCity, setNewCity] = useState('Bhubaneswar');
  const [newState, setNewState] = useState('Odisha');
  const [newPin, setNewPin] = useState('751007');

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? addresses[0] ?? null;
  const activePin = selectedAddress?.pincode ?? newPin;
  const serviceability = checkPincodeServiceability(activePin);

  const totals = useMemo(
    () => calculateCartTotals(cart, appliedCoupon, serviceability.baseShippingPaise || 4900),
    [cart, appliedCoupon, serviceability.baseShippingPaise],
  );

  const sellerGroups = useMemo(() => {
    const map = new Map<string, typeof cart>();
    for (const item of cart) {
      const list = map.get(item.product.sellerName) ?? [];
      list.push(item);
      map.set(item.product.sellerName, list);
    }
    return Array.from(map.entries());
  }, [cart]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Sign In Required', 'Sign in first to save a delivery address.', 'error');
      return;
    }
    try {
      const resp = await authFetch('/api/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: 'Delivery',
          recipientName: newRecipient || user.fullName,
          phone: newPhone || '9876543210',
          line1: newLine1,
          city: newCity,
          district: newCity,
          state: newState,
          pincode: newPin,
        }),
      });
      const json = (await resp.json()) as { error?: string; address?: { id: string } };
      if (!resp.ok) throw new Error(json.error ?? 'Failed to save address.');
      await refreshWorkspace();
      if (json.address?.id) setSelectedAddressId(json.address.id);
      setNewLine1('');
      toast('Address Saved', `PIN ${newPin} saved to your account.`);
    } catch (err) {
      toast('Address Error', err instanceof Error ? err.message : 'Invalid address.', 'error');
    }
  };

  const handleCheckout = async () => {
    if (!user) {
      toast('Sign In Required', 'Please sign in before placing an order.', 'error');
      return;
    }

    const addressPayload = selectedAddress ?? {
      label: 'Delivery',
      recipientName: newRecipient || user.fullName,
      phone: newPhone || '9876543210',
      line1: newLine1 || 'Saheed Nagar',
      city: newCity,
      district: newCity,
      state: newState,
      pincode: newPin,
    };

    if (!checkPincodeServiceability(addressPayload.pincode).serviceable) {
      toast('Delivery Unavailable', 'Enter a serviceable PIN code (e.g., 751007, 411001, 560001).', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress: addressPayload,
          paymentMethod,
          couponCode: appliedCoupon,
          items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
        }),
      });
      const json = (await resp.json()) as { error?: string; order?: OrderRecord };
      if (!resp.ok || !json.order) {
        throw new Error(json.error ?? 'Checkout failed.');
      }
      setConfirmedOrder(json.order);
      clearCart();
      await Promise.all([refreshCatalog(), refreshWorkspace()]);
      toast('Order Confirmed', `Order ${json.order.orderNumber} recorded.`);
    } catch (err) {
      toast('Checkout Error', err instanceof Error ? err.message : 'Could not place order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Card className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#166534] dark:text-emerald-400" />
          <h1 className="mt-4 font-heading text-2xl font-bold">Order Confirmed</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Order <span className="font-mono-num font-bold">{confirmedOrder.orderNumber}</span> · Payment:{' '}
            {confirmedOrder.paymentMethod} · Total{' '}
            <span className="font-mono-num font-bold">{formatINR(confirmedOrder.totalPaise)}</span>
          </p>
          <div className="mt-6 space-y-2 rounded-xl border border-slate-200 bg-[#F7F8F0] p-4 text-left text-xs dark:border-slate-800 dark:bg-slate-800">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Split Seller Fulfillment Records (Simulated MVP Logistics)
            </p>
            {confirmedOrder.sellerOrders.map((so) => (
              <div key={so.id} className="flex items-center justify-between border-t border-slate-200 pt-2 dark:border-slate-700">
                <span>{so.sellerName}</span>
                <span className="font-mono-num font-semibold text-[#166534] dark:text-emerald-400">
                  {so.trackingCode}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/dashboard/consumer">
              <Button>Track Order in Dashboard</Button>
            </Link>
            <Link to="/marketplace">
              <Button variant="outline">Continue Shopping</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <ShoppingBag className="mx-auto h-12 w-12 text-slate-400" />
        <h1 className="mt-4 font-heading text-2xl font-bold">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Add fresh farm produce or essentials to proceed to checkout.
        </p>
        <Link to="/marketplace">
          <Button className="mt-5">Browse Fresh Produce</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold">Shopping Cart & Checkout</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {sellerGroups.map(([sellerName, items]) => (
            <Card key={sellerName} className="p-5">
              <p className="text-xs font-semibold text-[#92400E] dark:text-amber-300">
                Seller: {sellerName}
              </p>
              <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 rounded-lg object-cover"
                      />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{product.title}</p>
                        <p className="font-mono-num text-xs text-slate-500">
                          {formatINR(product.pricePaise)} / {product.unit} · {product.availableQty} available
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, quantity - 1)}
                          className="min-h-[38px] px-2.5 font-bold"
                        >
                          -
                        </button>
                        <span className="px-3 font-mono-num text-sm">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, quantity + 1)}
                          className="min-h-[38px] px-2.5 font-bold"
                        >
                          +
                        </button>
                      </div>
                      <span className="min-w-[85px] text-right font-mono-num font-semibold">
                        {formatINR(product.pricePaise * quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        aria-label="Remove item"
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}

          {/* Delivery Address */}
          <Card className="p-5">
            <h2 className="font-heading text-lg font-bold">Delivery Address</h2>
            {addresses.length > 0 && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer rounded-lg border p-3 text-xs ${
                      addr.id === selectedAddress?.id
                        ? 'border-[#166534] bg-emerald-50/40 dark:border-emerald-500 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name="addr"
                        checked={addr.id === selectedAddress?.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                      />
                      <span>
                        {addr.recipientName} · <span className="font-mono-num">{addr.pincode}</span>
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {addr.line1}, {addr.city}, {addr.state}
                    </p>
                  </label>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveAddress} className="mt-4 grid gap-2.5 sm:grid-cols-3">
              <Input
                placeholder="Recipient Name"
                value={newRecipient}
                onChange={(e) => setNewRecipient(e.target.value)}
              />
              <Input
                placeholder="Phone (10 digits)"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
              <Input
                placeholder="Street Address / Plot"
                value={newLine1}
                onChange={(e) => setNewLine1(e.target.value)}
                required
              />
              <Input placeholder="City" value={newCity} onChange={(e) => setNewCity(e.target.value)} required />
              <Input placeholder="State" value={newState} onChange={(e) => setNewState(e.target.value)} required />
              <div className="flex gap-2">
                <Input
                  placeholder="PIN (e.g. 751007)"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.slice(0, 6))}
                  className="font-mono-num"
                  required
                />
                <Button type="submit" variant="outline">
                  Save
                </Button>
              </div>
            </form>

            <p
              className={`mt-3 text-xs font-medium ${
                serviceability.serviceable ? 'text-[#166534] dark:text-emerald-400' : 'text-red-600'
              }`}
            >
              PIN {activePin}: {serviceability.zoneName} · {serviceability.estimatedDaysLabel}
            </p>
          </Card>
        </div>

        {/* Summary & Payment */}
        <Card className="h-fit p-6 lg:col-span-4">
          <h2 className="font-heading text-lg font-bold">Order Summary</h2>
          <div className="mt-4 flex gap-2">
            <Input
              placeholder="Coupon (Try KISAN50)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            <Button type="button" variant="outline" onClick={() => setAppliedCoupon(couponCode)}>
              Apply
            </Button>
          </div>

          <div className="mt-5 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono-num">{formatINR(totals.subtotalPaise)}</span>
            </div>
            <div className="flex justify-between text-[#166534] dark:text-emerald-400">
              <span>Coupon Discount</span>
              <span className="font-mono-num">-{formatINR(totals.discountPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span>Applicable GST</span>
              <span className="font-mono-num">{formatINR(totals.taxPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping (Free ≥ ₹999)</span>
              <span className="font-mono-num">
                {totals.shippingPaise === 0 ? 'FREE' : formatINR(totals.shippingPaise)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 font-heading text-lg font-bold dark:border-slate-800">
              <span>Total Payable</span>
              <span className="font-mono-num">{formatINR(totals.totalPaise)}</span>
            </div>
          </div>

          <div className="mt-5 space-y-2 text-xs">
            <p className="font-semibold text-slate-600 dark:text-slate-300">Payment Method</p>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === 'demo_test'}
                onChange={() => setPaymentMethod('demo_test')}
              />
              <CreditCard className="h-4 w-4 text-[#166534] dark:text-emerald-400" />
              <span>UPI / Card (Test Mode Simulation)</span>
            </label>
            {razorpayConfigured && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <input
                  type="radio"
                  name="pay"
                  checked={paymentMethod === 'razorpay_test'}
                  onChange={() => setPaymentMethod('razorpay_test')}
                />
                <span>Razorpay Test Mode (Server Verified)</span>
              </label>
            )}
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === 'cod'}
                disabled={!serviceability.codAvailable}
                onChange={() => setPaymentMethod('cod')}
              />
              <span>Cash on Delivery {serviceability.codAvailable ? '(Available)' : '(Unavailable)'}</span>
            </label>
          </div>

          <Button
            className="mt-6 w-full"
            size="lg"
            disabled={submitting || !serviceability.serviceable}
            onClick={handleCheckout}
          >
            {submitting ? 'Confirming...' : user ? 'Confirm Order' : 'Sign In to Checkout'}
          </Button>
          {!user && (
            <Link to="/auth?redirect=/checkout" className="mt-2 block text-center text-xs font-semibold text-[#166534] hover:underline">
              Sign in with Google to complete checkout →
            </Link>
          )}
          <p className="mt-3 flex items-center justify-center gap-1 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#166534] dark:text-emerald-400" />
            <span>Prices, stock & commissions calculated on server</span>
          </p>
        </Card>
      </div>
    </div>
  );
}
