import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Building2, FileText, Heart, MapPin, Package, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { authFetch } from '@/lib/firebase';
import { formatDateIN, formatINR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function ConsumerDashboard() {
  const { user, workspace, refreshWorkspace } = useAuth();
  const { products, wishlistIds, addToCart } = useStore();
  const { toast } = useToast();

  const [refundOrderNo, setRefundOrderNo] = useState('');
  const [refundAmountInr, setRefundAmountInr] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleRefundRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await authFetch('/api/refunds', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber: refundOrderNo,
          amountPaise: Math.round(Number(refundAmountInr) * 100),
          reason: refundReason,
        }),
      });
      if (!resp.ok) throw new Error('Could not submit refund request.');
      setRefundOrderNo('');
      setRefundAmountInr('');
      setRefundReason('');
      await refreshWorkspace();
      toast('Refund Requested', 'Admin desk will review your request.');
    } catch (err) {
      toast('Error', err instanceof Error ? err.message : 'Submission failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-[#166534] dark:text-emerald-400">
            Consumer & Buyer Dashboard
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold">{user?.fullName}</h1>
          <p className="text-xs text-slate-500">
            {user?.email} · {user?.locationLabel}
          </p>
        </div>
        <Link to="/marketplace">
          <Button>Browse Fresh Produce</Button>
        </Link>
      </div>

      {/* Orders & Simulated Tracking */}
      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-heading text-xl font-bold">
          <Package className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
          <span>My Orders & Shipment Tracking</span>
        </h2>

        {workspace.buyerOrders.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No orders placed yet. Explore fresh farm produce to place your first order.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {workspace.buyerOrders.map((order) => (
              <div key={order.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-mono-num font-bold">{order.orderNumber}</span>
                  <span className="text-xs text-slate-500">
                    {formatDateIN(order.createdAt)} · {order.overallStatus.replace(/_/g, ' ')}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-[#166534] dark:text-emerald-400">
                      {formatINR(order.totalPaise)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const invoiceText = [
                          `AgriIndia Tax / Order Summary (Demo)`,
                          `Order Number: ${order.orderNumber}`,
                          `Date: ${formatDateIN(order.createdAt)}`,
                          `Buyer: ${user?.fullName ?? ''}`,
                          `Total: ${formatINR(order.totalPaise)}`,
                          ...order.sellerOrders.flatMap((so) =>
                            so.items.map(
                              (i) => `- ${i.productTitle} x ${i.quantity} (${formatINR(i.lineTotalPaise)}) [${so.sellerName}]`,
                            ),
                          ),
                        ].join('\n');
                        const blob = new Blob([invoiceText], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${order.orderNumber}-invoice.txt`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Invoice</span>
                    </Button>
                  </div>
                </div>

                <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                  {order.sellerOrders.map((so) => (
                    <div key={so.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {so.sellerName}: {so.items.map((i) => `${i.productTitle} × ${i.quantity}`).join(', ')}
                      </span>
                      <span className="font-mono-num text-slate-600 dark:text-slate-300">
                        {so.trackingCode} · {so.status.replace(/_/g, ' ')} ({so.estimatedDelivery})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* B2B Bulk Quotations */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Building2 className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
            <span>Bulk & Business Buyer Quotations</span>
          </h2>
          <Link to="/marketplace" className="text-xs font-semibold text-[#166534] hover:underline dark:text-emerald-400">
            Request quote from any listing →
          </Link>
        </div>
        {workspace.quotations.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No bulk quotation requests yet. Restaurants, hotels, and wholesalers can submit recurring supply inquiries from any product page.
          </p>
        ) : (
          <div className="mt-4 space-y-2 text-xs">
            {workspace.quotations.map((q) => (
              <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {q.targetTitle} · <span className="font-mono-num">{q.requestedQty} {q.unit}</span>
                  </p>
                  <p className="text-slate-500">{q.notes ?? 'Bulk inquiry'}</p>
                </div>
                <span className="font-semibold uppercase text-[#92400E] dark:text-amber-300">{q.status}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Wishlist */}
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Heart className="h-5 w-5 text-red-500" />
            <span>Wishlist ({wishlistProducts.length})</span>
          </h2>
          {wishlistProducts.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Save items from the marketplace to find them quickly here.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {wishlistProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <Link to={`/product/${p.slug}`} className="font-medium hover:underline">
                    {p.title}
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      addToCart(p, p.minOrderQty);
                      toast('Added to Cart', p.title);
                    }}
                  >
                    Add
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Refund Request */}
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <RefreshCw className="h-5 w-5 text-[#92400E]" />
            <span>Request Refund or Report Damage</span>
          </h2>
          <form onSubmit={handleRefundRequest} className="mt-4 space-y-3">
            <Input
              placeholder="Order Number (e.g., AGRI-123456)"
              value={refundOrderNo}
              onChange={(e) => setRefundOrderNo(e.target.value)}
              required
            />
            <Input
              type="number"
              min={1}
              placeholder="Requested Amount (INR)"
              value={refundAmountInr}
              onChange={(e) => setRefundAmountInr(e.target.value)}
              required
            />
            <Input
              placeholder="Reason (e.g., Damaged tomatoes in transit)"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              required
            />
            <Button type="submit" variant="outline">
              Submit Refund Request
            </Button>
          </form>
        </Card>
      </div>

      {/* Saved Addresses & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <MapPin className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
            <span>Saved Addresses</span>
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {workspace.addresses.length === 0 ? (
              <p className="text-slate-500">Add a delivery address during checkout.</p>
            ) : (
              workspace.addresses.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <p className="font-semibold">
                    {a.recipientName} · <span className="font-mono-num">{a.pincode}</span>
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    {a.line1}, {a.city}, {a.state}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Bell className="h-5 w-5 text-[#F59E0B]" />
            <span>Notifications</span>
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {workspace.notifications.length === 0 ? (
              <p className="text-slate-500">Order and verification notifications will appear here.</p>
            ) : (
              workspace.notifications.map((n) => (
                <div key={n.id} className="border-b border-slate-200 pb-2 last:border-0 dark:border-slate-800">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-slate-600 dark:text-slate-300">{n.body}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
