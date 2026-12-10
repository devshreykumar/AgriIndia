import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  PackagePlus,
  ShieldCheck,
  Sprout,
  Truck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { authFetch } from '@/lib/firebase';
import { formatINR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { OrderStatus, SellingUnit } from '@/types/domain';

type FarmerTab = 'overview' | 'add' | 'inventory' | 'orders' | 'earnings' | 'verify';

const MONTHLY_DEMO_REVENUE = [
  { month: 'Jul', amount: 18400 },
  { month: 'Aug', amount: 24200 },
  { month: 'Sep', amount: 21500 },
  { month: 'Oct', amount: 31800 },
  { month: 'Nov', amount: 29400 },
  { month: 'Dec', amount: 36200 },
];

export function FarmerDashboard() {
  const { user, workspace, refreshWorkspace } = useAuth();
  const { products, refreshCatalog } = useStore();
  const { toast } = useToast();

  const [tab, setTab] = useState<FarmerTab>('overview');
  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('fresh-vegetables');
  const [priceInr, setPriceInr] = useState('45');
  const [unit, setUnit] = useState<SellingUnit>('kg');
  const [availableQty, setAvailableQty] = useState('200');
  const [minOrderQty, setMinOrderQty] = useState('2');
  const [harvestDate, setHarvestDate] = useState('2026-12-10');
  const [shelfLifeDays, setShelfLifeDays] = useState('7');
  const [originState, setOriginState] = useState('Odisha');
  const [originDistrict, setOriginDistrict] = useState('Cuttack');
  const [description, setDescription] = useState('');
  const [isOrganic, setIsOrganic] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [docType, setDocType] = useState('State Farmer Passbook / Land Record');
  const [docRef, setDocRef] = useState('');
  const [verLocation, setVerLocation] = useState(user?.locationLabel ?? 'Cuttack, Odisha');

  const myProducts = workspace.myProducts.length
    ? workspace.myProducts
    : products.filter((p) => p.sellerKey === 'farmer-ramesh-odisha');
  const myOrders = workspace.incomingSellerOrders;

  const grossTotal = myOrders.reduce((s, o) => s + o.grossPaise, 0);
  const netTotal = myOrders.reduce((s, o) => s + o.netEarningsPaise, 0);
  const pendingCount = myOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;

  const handleAddProduce = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const catNames: Record<string, string> = {
        'fresh-vegetables': 'Fresh Vegetables',
        'fresh-fruits': 'Fresh Fruits',
        rice: 'Rice',
        wheat: 'Wheat',
        millets: 'Millets',
        pulses: 'Pulses',
        spices: 'Spices',
        honey: 'Honey',
      };
      const resp = await authFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          vertical: 'produce',
          categorySlug,
          categoryName: catNames[categorySlug] ?? 'Fresh Vegetables',
          title,
          description: description || `Fresh ${title} harvested in ${originDistrict}, ${originState}.`,
          priceInr: Number(priceInr),
          unit,
          availableQty: Number(availableQty),
          minOrderQty: Number(minOrderQty),
          harvestDate,
          shelfLifeDays: Number(shelfLifeDays),
          originState,
          originDistrict,
          isOrganic,
        }),
      });
      const json = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(json.error ?? 'Could not list produce.');
      await Promise.all([refreshCatalog(), refreshWorkspace()]);
      setTitle('');
      setDescription('');
      setTab('inventory');
      toast('Harvest Listed', 'Your produce listing has been saved to PostgreSQL.');
    } catch (err) {
      toast('Listing Error', err instanceof Error ? err.message : 'Failed to list produce.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockAdjust = async (productId: string, nextQty: number) => {
    try {
      const resp = await authFetch(`/api/products/${productId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ availableQty: Math.max(0, nextQty) }),
      });
      if (!resp.ok) {
        const json = (await resp.json()) as { error?: string };
        throw new Error(json.error ?? 'Stock update failed.');
      }
      await Promise.all([refreshCatalog(), refreshWorkspace()]);
      toast('Inventory Updated');
    } catch (err) {
      toast('Error', err instanceof Error ? err.message : 'Could not update stock.', 'error');
    }
  };

  const handleOrderStatus = async (sellerOrderId: string, status: OrderStatus) => {
    try {
      const resp = await authFetch(`/api/seller-orders/${sellerOrderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!resp.ok) throw new Error('Could not update order status.');
      await refreshWorkspace();
      toast('Order Updated', `Fulfillment moved to ${status.replace(/_/g, ' ')}.`);
    } catch (err) {
      toast('Error', err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await authFetch('/api/verification', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: 'farmer',
          documentType: docType,
          documentRefMasked: docRef,
          location: verLocation,
        }),
      });
      if (!resp.ok) throw new Error('Submission failed.');
      setDocRef('');
      await refreshWorkspace();
      toast('Verification Submitted', 'Queued for administrator review.');
    } catch (err) {
      toast('Error', err instanceof Error ? err.message : 'Could not submit.', 'error');
    }
  };

  const navItems: { id: FarmerTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'add', label: 'Add Harvest', icon: PackagePlus },
    { id: 'inventory', label: 'My Produce & Stock', icon: Sprout },
    { id: 'orders', label: 'Orders & Dispatch', icon: Truck },
    { id: 'earnings', label: 'Earnings Ledger', icon: Wallet },
    { id: 'verify', label: 'Verification', icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <Card className="p-4">
            <p className="px-2 text-xs font-semibold text-[#166534] dark:text-emerald-400">
              Farmer Portal · {user?.verificationStatus}
            </p>
            <h1 className="mt-1 px-2 font-heading text-lg font-bold">{user?.fullName}</h1>
            <nav className="mt-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition ${
                      tab === item.id
                        ? 'bg-[#166534] text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <Link
                to="/farm-essentials"
                className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ClipboardList className="h-4 w-4 shrink-0" />
                <span>Buy Farm Essentials</span>
              </Link>
            </nav>
          </Card>
        </aside>

        {/* Main Content */}
        <main className="space-y-6 lg:col-span-9">
          {tab === 'overview' && (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                <Card className="p-4">
                  <p className="text-xs text-slate-500">Gross Sales</p>
                  <p className="mt-1 font-mono-num text-xl font-bold">{formatINR(grossTotal)}</p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-slate-500">Net Earnings (after 3%)</p>
                  <p className="mt-1 font-mono-num text-xl font-bold text-[#166534] dark:text-emerald-400">
                    {formatINR(netTotal)}
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-slate-500">Active Orders</p>
                  <p className="mt-1 font-mono-num text-xl font-bold">{pendingCount}</p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-slate-500">Listed Products</p>
                  <p className="mt-1 font-mono-num text-xl font-bold">{myProducts.length}</p>
                </Card>
              </div>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-lg font-bold">Monthly Harvest Revenue (Sample Trend)</h2>
                  <span className="text-xs text-slate-500">INR · Demonstration chart</span>
                </div>
                <div className="mt-6 grid h-44 grid-cols-6 items-end gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                  {MONTHLY_DEMO_REVENUE.map((m) => (
                    <div key={m.month} className="flex flex-col items-center gap-2">
                      <span className="font-mono-num text-[11px] text-slate-500">
                        ₹{Math.round(m.amount / 1000)}k
                      </span>
                      <div
                        className="w-full max-w-[44px] rounded-t-md bg-[#166534] dark:bg-emerald-500"
                        style={{ height: `${Math.round((m.amount / 40000) * 120)}px` }}
                      />
                      <span className="text-xs font-medium">{m.month}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {tab === 'add' && (
            <Card className="p-6">
              <h2 className="font-heading text-xl font-bold">List Your Harvest (Simple Mobile Form)</h2>
              <p className="mt-1 text-xs text-slate-500">
                Publish fresh produce directly to consumers and bulk buyers.
              </p>
              <form onSubmit={handleAddProduce} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium">Crop / Produce Name</label>
                  <Input
                    required
                    placeholder="e.g., Fresh Cuttack Desi Tomatoes"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Category</label>
                  <select
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="fresh-vegetables">Fresh Vegetables</option>
                    <option value="fresh-fruits">Fresh Fruits</option>
                    <option value="rice">Rice</option>
                    <option value="wheat">Wheat</option>
                    <option value="millets">Millets</option>
                    <option value="pulses">Pulses</option>
                    <option value="spices">Spices</option>
                    <option value="honey">Honey</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium">Selling Unit</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as SellingUnit)}
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="gram">Gram</option>
                    <option value="quintal">Quintal</option>
                    <option value="tonne">Tonne</option>
                    <option value="litre">Litre</option>
                    <option value="piece">Piece</option>
                    <option value="bundle">Bundle</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium">Price per Unit (INR)</label>
                  <Input type="number" min={1} value={priceInr} onChange={(e) => setPriceInr(e.target.value)} required />
                </div>
                <div>
                  <label className="text-xs font-medium">Available Quantity</label>
                  <Input type="number" min={1} value={availableQty} onChange={(e) => setAvailableQty(e.target.value)} required />
                </div>
                <div>
                  <label className="text-xs font-medium">Minimum Order Quantity</label>
                  <Input type="number" min={1} value={minOrderQty} onChange={(e) => setMinOrderQty(e.target.value)} required />
                </div>
                <div>
                  <label className="text-xs font-medium">Harvest Date</label>
                  <Input type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-medium">Expected Shelf Life (Days)</label>
                  <Input type="number" min={1} value={shelfLifeDays} onChange={(e) => setShelfLifeDays(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-medium">District & State</label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={originDistrict} onChange={(e) => setOriginDistrict(e.target.value)} required />
                    <Input value={originState} onChange={(e) => setOriginState(e.target.value)} required />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium">Produce Description</label>
                  <Input
                    placeholder="Describe variety, natural growing method, and grading..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={isOrganic}
                    onChange={(e) => setIsOrganic(e.target.checked)}
                    className="h-4 w-4 accent-[#166534]"
                  />
                  Certified Organic Produce
                </label>
                <div className="sm:col-span-2">
                  <Button type="submit" size="lg" disabled={submitting}>
                    {submitting ? 'Publishing...' : 'Publish Harvest Listing'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {tab === 'inventory' && (
            <Card className="p-6">
              <h2 className="font-heading text-xl font-bold">My Produce & Stock</h2>
              <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                {myProducts.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                    <div>
                      <p className="font-semibold">{p.title}</p>
                      <p className="font-mono-num text-xs text-slate-500">
                        {formatINR(p.pricePaise)} / {p.unit} · {p.isApproved ? 'Approved' : 'Pending Admin Approval'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => void handleStockAdjust(p.id, p.availableQty - 10)}>
                        -10
                      </Button>
                      <span className="min-w-[80px] text-center font-mono-num text-sm font-semibold">
                        {p.availableQty} {p.unit}
                      </span>
                      <Button size="sm" variant="outline" onClick={() => void handleStockAdjust(p.id, p.availableQty + 10)}>
                        +10
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === 'orders' && (
            <Card className="p-6">
              <h2 className="font-heading text-xl font-bold">Incoming Orders & Farm Dispatch</h2>
              {myOrders.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No incoming orders yet for this account.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {myOrders.map((so) => (
                    <div key={so.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-mono-num text-sm font-bold">{so.trackingCode}</p>
                          <p className="text-xs text-slate-500">
                            {so.items.map((i) => `${i.productTitle} (${i.quantity} ${i.unit})`).join(', ')}
                          </p>
                        </div>
                        <select
                          value={so.status}
                          onChange={(e) => void handleOrderStatus(so.id, e.target.value as OrderStatus)}
                          className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="order_confirmed">Order Confirmed</option>
                          <option value="preparing_order">Preparing Order</option>
                          <option value="ready_for_pickup">Ready for Pickup</option>
                          <option value="picked_up">Picked Up</option>
                          <option value="in_transit">In Transit</option>
                          <option value="out_for_delivery">Out for Delivery</option>
                          <option value="delivered">Delivered</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'earnings' && (
            <Card className="p-6">
              <h2 className="font-heading text-xl font-bold">Earnings & Settlement Ledger</h2>
              <p className="mt-1 text-xs text-slate-500">
                Automated bank settlements remain disabled until live payout onboarding is configured.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b bg-[#F7F8F0] dark:border-slate-800 dark:bg-slate-800">
                    <tr>
                      <th className="px-3 py-2">Tracking</th>
                      <th className="px-3 py-2 text-right">Gross</th>
                      <th className="px-3 py-2 text-right">Commission</th>
                      <th className="px-3 py-2 text-right">Net Earnings</th>
                      <th className="px-3 py-2">Settlement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-slate-800">
                    {myOrders.map((so) => (
                      <tr key={so.id}>
                        <td className="px-3 py-2 font-mono-num">{so.trackingCode}</td>
                        <td className="px-3 py-2 text-right font-mono-num">{formatINR(so.grossPaise)}</td>
                        <td className="px-3 py-2 text-right font-mono-num">
                          -{formatINR(so.commissionPaise)} ({(so.commissionRateBps / 100).toFixed(1)}%)
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num font-bold text-[#166534] dark:text-emerald-400">
                          {formatINR(so.netEarningsPaise)}
                        </td>
                        <td className="px-3 py-2">{so.settlementStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {tab === 'verify' && (
            <Card className="p-6">
              <h2 className="font-heading text-xl font-bold">Farmer & Farm Verification</h2>
              <p className="mt-1 text-xs text-slate-500">
                Only administrators inspect verification references. Please do not submit raw Aadhaar numbers.
              </p>
              <form onSubmit={handleVerificationSubmit} className="mt-4 max-w-md space-y-3">
                <Input value={docType} onChange={(e) => setDocType(e.target.value)} required />
                <Input
                  placeholder="Masked Document Ref (e.g., KISAN-OD-XXXX-4912)"
                  value={docRef}
                  onChange={(e) => setDocRef(e.target.value)}
                  required
                />
                <Input value={verLocation} onChange={(e) => setVerLocation(e.target.value)} required />
                <Button type="submit">Submit for Admin Review</Button>
              </form>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
