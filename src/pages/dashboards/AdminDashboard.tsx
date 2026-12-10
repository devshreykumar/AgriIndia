import { useCallback, useEffect, useState } from 'react';
import { Check, Download, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useStore } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { authFetch } from '@/lib/firebase';
import { formatINR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { Product, UserProfile, VerificationRequestItem } from '@/types/domain';

interface AdminPayload {
  users: UserProfile[];
  products: Product[];
  orders: { id: string; orderNumber: string; buyerName: string; totalPaise: number; overallStatus: string }[];
  verifications: VerificationRequestItem[];
  refunds: { id: string; orderNumber: string; buyerName: string; amountPaise: number; reason: string; status: string }[];
  auditLogs: { id: string; actorEmail: string; action: string; entityType: string; createdAt: string }[];
}

export function AdminDashboard() {
  const { commissionsBps, refreshCatalog } = useStore();
  const { toast } = useToast();
  const [data, setData] = useState<AdminPayload | null>(null);
  const [producePct, setProducePct] = useState(String((commissionsBps.produce ?? 300) / 100));
  const [essentialsPct, setEssentialsPct] = useState(String((commissionsBps.essentials ?? 500) / 100));

  const loadOverview = useCallback(async () => {
    try {
      const resp = await authFetch('/api/admin/overview');
      if (resp.ok) {
        setData((await resp.json()) as AdminPayload);
      }
    } catch {
      // handled by ProtectedRoute
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleVerify = async (id: string, status: 'verified' | 'rejected') => {
    const resp = await authFetch(`/api/admin/verifications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (resp.ok) {
      await Promise.all([loadOverview(), refreshCatalog()]);
      toast('Verification Updated', `Applicant marked as ${status}.`);
    }
  };

  const handleProductApproval = async (id: string, isApproved: boolean) => {
    const resp = await authFetch(`/api/admin/products/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    });
    if (resp.ok) {
      await Promise.all([loadOverview(), refreshCatalog()]);
      toast('Listing Updated', isApproved ? 'Product approved.' : 'Product unpublished.');
    }
  };

  const handleSaveCommissions = async (e: React.FormEvent) => {
    e.preventDefault();
    await authFetch('/api/admin/commissions', {
      method: 'PATCH',
      body: JSON.stringify({ vertical: 'produce', rateBps: Math.round(Number(producePct) * 100) }),
    });
    await authFetch('/api/admin/commissions', {
      method: 'PATCH',
      body: JSON.stringify({ vertical: 'essentials', rateBps: Math.round(Number(essentialsPct) * 100) }),
    });
    await refreshCatalog();
    toast('Commissions Saved', 'Updated rates apply to new orders.');
  };

  const handleRefundAction = async (id: string, status: 'approved' | 'rejected') => {
    const resp = await authFetch(`/api/admin/refunds/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (resp.ok) {
      await loadOverview();
      toast('Refund Updated', `Refund status set to ${status}.`);
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    const rows = [
      ['OrderNumber', 'Buyer', 'TotalINR', 'Status'].join(','),
      ...data.orders.map((o) => [o.orderNumber, `"${o.buyerName}"`, (o.totalPaise / 100).toFixed(2), o.overallStatus].join(',')),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'agriindia-orders.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const gmvPaise = (data?.orders ?? []).reduce((s, o) => s + o.totalPaise, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-3xl font-bold">
            <ShieldCheck className="h-7 w-7 text-[#166534] dark:text-emerald-400" />
            <span>Administrator Governance Console</span>
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Verify farmers & suppliers, moderate listings, configure commissions, and audit activity.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          <span>Export Orders CSV</span>
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Registered Accounts</p>
          <p className="mt-1 font-mono-num text-2xl font-bold">{data?.users.length ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Catalog Products</p>
          <p className="mt-1 font-mono-num text-2xl font-bold">{data?.products.length ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Recorded Orders GMV</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-[#166534] dark:text-emerald-400">
            {formatINR(gmvPaise)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Pending Verifications</p>
          <p className="mt-1 font-mono-num text-2xl font-bold">
            {(data?.verifications ?? []).filter((v) => v.status === 'pending_review').length}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Verification Queue */}
        <Card className="p-6">
          <h2 className="font-heading text-lg font-bold">Verification Queue</h2>
          <div className="mt-4 space-y-3 text-xs">
            {(data?.verifications ?? []).length === 0 ? (
              <p className="text-slate-500">No verification submissions yet.</p>
            ) : (
              data?.verifications.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div>
                    <p className="font-semibold">
                      {v.applicantName} ({v.targetRole})
                    </p>
                    <p className="text-slate-500">
                      {v.documentType} · {v.documentRefMasked} · {v.status}
                    </p>
                  </div>
                  {v.status === 'pending_review' && (
                    <div className="flex gap-1.5">
                      <Button size="sm" onClick={() => void handleVerify(v.id, 'verified')}>
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => void handleVerify(v.id, 'rejected')}>
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Commission Configuration */}
        <Card className="p-6">
          <h2 className="font-heading text-lg font-bold">Platform Commission Rates</h2>
          <form onSubmit={handleSaveCommissions} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium">Agricultural Produce Commission (%)</label>
              <Input type="number" step="0.5" min="0" max="25" value={producePct} onChange={(e) => setProducePct(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium">Farm Essentials Commission (%)</label>
              <Input type="number" step="0.5" min="0" max="25" value={essentialsPct} onChange={(e) => setEssentialsPct(e.target.value)} />
            </div>
            <Button type="submit">Update Commission Rules</Button>
          </form>
        </Card>
      </div>

      {/* Product Moderation & Refunds */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-heading text-lg font-bold">Product Moderation</h2>
          <div className="mt-4 max-h-80 space-y-2 overflow-y-auto text-xs">
            {(data?.products ?? []).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                <div>
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-slate-500">
                    {p.sellerName} · {p.isApproved ? 'Published' : 'Pending Approval'}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={p.isApproved ? 'outline' : 'default'}
                  onClick={() => void handleProductApproval(p.id, !p.isApproved)}
                >
                  {p.isApproved ? 'Unpublish' : 'Approve'}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <ShieldAlert className="h-5 w-5 text-[#92400E]" />
            <span>Refund Requests & Audit Trail</span>
          </h2>
          <div className="mt-4 space-y-2 text-xs">
            {(data?.refunds ?? []).length === 0 ? (
              <p className="text-slate-500">No pending refund requests.</p>
            ) : (
              data?.refunds.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                  <div>
                    <p className="font-mono-num font-semibold">
                      {r.orderNumber} · {formatINR(r.amountPaise)}
                    </p>
                    <p className="text-slate-500">
                      {r.reason} ({r.status})
                    </p>
                  </div>
                  {r.status === 'requested' && (
                    <div className="flex gap-1">
                      <Button size="sm" onClick={() => void handleRefundAction(r.id, 'approved')}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void handleRefundAction(r.id, 'rejected')}>
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <h3 className="mt-6 text-xs font-bold uppercase text-slate-500">Recent Audit Logs</h3>
          <div className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[11px] text-slate-600 dark:text-slate-300">
            {(data?.auditLogs ?? []).map((log) => (
              <p key={log.id} className="font-mono-num">
                {log.action} · {log.entityType} · by {log.actorEmail}
              </p>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
