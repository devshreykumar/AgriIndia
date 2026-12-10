import { useState } from 'react';
import { PackagePlus, ShieldCheck, Tractor } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { authFetch } from '@/lib/firebase';
import { formatINR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { SellingUnit } from '@/types/domain';

export function SupplierDashboard() {
  const { user, workspace, refreshWorkspace } = useAuth();
  const { products, rentalBookings, refreshCatalog } = useStore();
  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('seeds');
  const [priceInr, setPriceInr] = useState('450');
  const [unit, setUnit] = useState<SellingUnit>('piece');
  const [availableQty, setAvailableQty] = useState('100');
  const [originState, setOriginState] = useState('Uttar Pradesh');
  const [originDistrict, setOriginDistrict] = useState('Lucknow');
  const [isRegulated, setIsRegulated] = useState(true);
  const [licenseRef, setLicenseRef] = useState('');

  const mySupplies = workspace.myProducts.length
    ? workspace.myProducts
    : products.filter((p) => p.vertical === 'essentials');

  const handleCreateSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const catNames: Record<string, string> = {
        seeds: 'Seeds',
        fertilizers: 'Fertilizers',
        'crop-protection': 'Crop Protection',
        'farming-tools': 'Farming Tools',
        irrigation: 'Irrigation',
      };
      const resp = await authFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          vertical: 'essentials',
          categorySlug,
          categoryName: catNames[categorySlug] ?? 'Seeds',
          title,
          description: `Certified agricultural supply (${catNames[categorySlug]}) distributed from ${originDistrict}, ${originState}.`,
          priceInr: Number(priceInr),
          unit,
          availableQty: Number(availableQty),
          minOrderQty: 1,
          originState,
          originDistrict,
          isOrganic: categorySlug === 'fertilizers',
          isRegulated,
          regulatoryLicenseRef: licenseRef,
        }),
      });
      const json = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(json.error ?? 'Listing failed.');
      setTitle('');
      setLicenseRef('');
      await Promise.all([refreshCatalog(), refreshWorkspace()]);
      toast('Supply Published', 'Your agricultural essential is now saved in PostgreSQL.');
    } catch (err) {
      toast('Listing Error', err instanceof Error ? err.message : 'Check regulatory license.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-xs font-semibold text-[#92400E] dark:text-amber-300">
          Agricultural Supplier & Machinery Dealer Portal · {user?.verificationStatus}
        </p>
        <h1 className="mt-1 font-heading text-3xl font-bold">{user?.fullName}</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <PackagePlus className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
            <span>Add Farm Essential / Regulated Input</span>
          </h2>
          <form onSubmit={handleCreateSupply} className="mt-4 space-y-3">
            <Input
              required
              placeholder="Product Title (e.g., Certified Wheat Seeds 10 kg)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="seeds">Seeds</option>
                <option value="fertilizers">Fertilizers</option>
                <option value="crop-protection">Crop Protection</option>
                <option value="farming-tools">Farming Tools</option>
                <option value="irrigation">Irrigation</option>
              </select>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as SellingUnit)}
                className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="piece">Piece / Bag</option>
                <option value="kg">kg</option>
                <option value="litre">Litre</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" min={1} placeholder="Price (INR)" value={priceInr} onChange={(e) => setPriceInr(e.target.value)} required />
              <Input type="number" min={1} placeholder="Stock Qty" value={availableQty} onChange={(e) => setAvailableQty(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="District" value={originDistrict} onChange={(e) => setOriginDistrict(e.target.value)} required />
              <Input placeholder="State" value={originState} onChange={(e) => setOriginState(e.target.value)} required />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={isRegulated}
                onChange={(e) => setIsRegulated(e.target.checked)}
                className="h-4 w-4 accent-[#166534]"
              />
              Regulated Seed / Fertilizer / Pesticide (License required)
            </label>
            {isRegulated && (
              <Input
                placeholder="Dealer License Reference (e.g., UP-SEED-2026-102)"
                value={licenseRef}
                onChange={(e) => setLicenseRef(e.target.value)}
                required
              />
            )}
            <Button type="submit">Publish Supply Listing</Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Tractor className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
            <span>Active Rentals & Quotation Requests</span>
          </h2>
          <div className="mt-4 space-y-3 text-xs">
            {rentalBookings.map((b) => (
              <div key={b.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <p className="font-semibold">{b.machineryTitle}</p>
                <p className="font-mono-num text-slate-500">
                  {b.startDate} to {b.endDate} · {b.renterName} · {formatINR(b.totalPaise)}
                </p>
              </div>
            ))}
            {workspace.quotations.map((q) => (
              <div key={q.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <p className="font-semibold">
                  Quote Inquiry: {q.targetTitle} ({q.requestedQty} {q.unit})
                </p>
                <p className="text-slate-500">
                  Buyer: {q.buyerName} · {q.notes}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
          <ShieldCheck className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
          <span>Supplier Catalog Overview</span>
        </h2>
        <div className="mt-4 divide-y divide-slate-200 text-sm dark:divide-slate-800">
          {mySupplies.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-semibold">{s.title}</p>
                <p className="text-xs text-slate-500">
                  {s.categoryName} · {s.originDistrict}, {s.originState}
                </p>
              </div>
              <span className="font-mono-num font-bold text-[#166534] dark:text-emerald-400">
                {formatINR(s.pricePaise)} · {s.availableQty} in stock
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
