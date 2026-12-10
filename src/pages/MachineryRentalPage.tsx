import { useState } from 'react';
import { Calendar, CheckCircle2, MapPin, ShieldAlert, Tractor } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { authFetch } from '@/lib/firebase';
import { formatINR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { MachineryListing } from '@/types/domain';

export function MachineryRentalPage() {
  const { machinery, rentalBookings, refreshCatalog } = useStore();
  const { user } = useAuth();
  const { toast } = useToast();

  const [selectedMachinery, setSelectedMachinery] = useState<MachineryListing | null>(null);
  const [startDate, setStartDate] = useState('2026-12-20');
  const [endDate, setEndDate] = useState('2026-12-22');
  const [includesOperator, setIncludesOperator] = useState(true);
  const [pickupOrDelivery, setPickupOrDelivery] = useState<'pickup' | 'delivery'>('pickup');
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleBookRental = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMachinery) return;
    if (!user) {
      toast('Sign In Required', 'Sign in as a Farmer or Buyer to book machinery rentals.', 'error');
      return;
    }
    if (!agreementAccepted) {
      toast('Agreement Required', 'Accept the Equipment Rental Agreement terms first.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await authFetch('/api/rentals', {
        method: 'POST',
        body: JSON.stringify({
          machineryId: selectedMachinery.id,
          startDate,
          endDate,
          includesOperator,
          pickupOrDelivery,
        }),
      });
      const json = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(json.error ?? 'Booking failed.');
      await refreshCatalog();
      toast('Rental Confirmed', `${selectedMachinery.title} booked for ${startDate} to ${endDate}.`);
      setSelectedMachinery(null);
      setAgreementAccepted(false);
    } catch (err) {
      toast('Dates Unavailable', err instanceof Error ? err.message : 'Overlap detected.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestQuote = async (item: MachineryListing) => {
    if (!user) {
      toast('Sign In Required', 'Please sign in to request a dealer quotation.', 'error');
      return;
    }
    try {
      const resp = await authFetch('/api/quotations', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'machinery',
          targetTitle: `${item.brand} ${item.model} (${item.title})`,
          sellerKey: item.supplierKey,
          requestedQty: 1,
          unit: 'piece',
          notes: 'Requesting dealer quotation & inspection demonstration.',
        }),
      });
      if (!resp.ok) throw new Error('Could not send quotation request.');
      toast('Quotation Requested', `${item.supplierName} received your inquiry.`);
    } catch (err) {
      toast('Error', err instanceof Error ? err.message : 'Request failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="font-heading text-3xl font-bold">Agricultural Machinery & Equipment Rental</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Book equipment rentals with server-enforced date conflict protection or request dealer quotations.
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#92400E] dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Financing & RTO ownership transfers require authorized external providers</span>
        </p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {machinery.map((item) => (
          <Card key={item.id} className="flex flex-col overflow-hidden">
            <img
              src={item.imageUrl}
              alt={item.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="aspect-[16/10] w-full object-cover"
            />
            <CardContent className="flex flex-1 flex-col pt-4">
              <p className="text-xs font-semibold text-[#92400E] dark:text-amber-300">
                {item.machineryType} · {item.condition.toUpperCase()} · {item.manufacturingYear}
              </p>
              <h2 className="mt-1.5 font-heading text-lg font-bold text-slate-900 dark:text-slate-100">
                {item.title}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {item.brand} {item.model}
                {item.horsepower ? ` · ${item.horsepower} HP` : ''} · {item.fuelType}
              </p>

              <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#166534] dark:text-emerald-400" />
                <span>{item.supplierName}</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                <span>
                  {item.district}, {item.state}
                </span>
              </div>

              <div className="mt-4 space-y-1.5 rounded-lg bg-[#F7F8F0] p-3 text-xs dark:bg-slate-800">
                {item.salePricePaise && (
                  <p className="font-mono-num">
                    <strong>Ex-Dealer Price:</strong> {formatINR(item.salePricePaise)}
                  </p>
                )}
                <p className="font-mono-num">
                  <strong>Rental:</strong> {formatINR(item.hourlyRatePaise ?? 0)}/hr ·{' '}
                  {formatINR(item.dailyRatePaise ?? 0)}/day · {formatINR(item.weeklyRatePaise ?? 0)}/wk
                </p>
                <p className="font-mono-num">
                  <strong>Refundable Deposit:</strong> {formatINR(item.securityDepositPaise)}
                </p>
                <p>
                  <strong>Warranty:</strong> {item.warrantyInfo}
                </p>
              </div>

              <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                <Button size="sm" variant="outline" onClick={() => void handleRequestQuote(item)}>
                  Request Quote
                </Button>
                <Button size="sm" onClick={() => setSelectedMachinery(item)}>
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Rent Now</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Rental Booking Modal */}
      {selectedMachinery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold">Rent {selectedMachinery.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedMachinery(null)}
                className="text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleBookRental} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium">Start Date</label>
                  <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                </div>
                <div>
                  <label className="text-xs font-medium">End Date</label>
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium">Logistics Option</label>
                <select
                  value={pickupOrDelivery}
                  onChange={(e) => setPickupOrDelivery(e.target.value as 'pickup' | 'delivery')}
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="pickup">Self Pickup from Dealer Yard</option>
                  <option value="delivery">Farm Delivery (Subject to distance)</option>
                </select>
              </div>

              {selectedMachinery.operatorAvailable && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={includesOperator}
                    onChange={(e) => setIncludesOperator(e.target.checked)}
                    className="h-4 w-4 accent-[#166534]"
                  />
                  Include trained equipment operator
                </label>
              )}

              <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={agreementAccepted}
                  onChange={(e) => setAgreementAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#166534]"
                />
                <span>
                  I accept the Equipment Rental Agreement, pre-handover condition checklist, and
                  refundable security deposit of {formatINR(selectedMachinery.securityDepositPaise)}.
                </span>
              </label>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Checking Availability...' : 'Confirm Rental Booking'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Existing Confirmed Bookings */}
      <div className="mt-12">
        <h2 className="flex items-center gap-2 font-heading text-xl font-bold">
          <Tractor className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
          <span>Confirmed Rental Schedule (Server Overlap Protected)</span>
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rentalBookings.map((b) => (
            <Card key={b.id} className="p-4 text-sm">
              <p className="font-semibold text-slate-900 dark:text-slate-100">{b.machineryTitle}</p>
              <p className="mt-1 font-mono-num text-xs text-slate-500">
                {b.startDate} to {b.endDate} · {b.renterName}
              </p>
              <p className="mt-2 font-mono-num text-xs font-semibold text-[#166534] dark:text-emerald-400">
                {formatINR(b.totalPaise)} · {b.status}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
