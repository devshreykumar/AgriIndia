import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LogOut, ShieldCheck, Sprout, Store, Tractor, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { AppRole } from '@/types/domain';

const ROLE_OPTIONS: {
  role: Exclude<AppRole, 'admin'>;
  title: string;
  desc: string;
  icon: typeof Sprout;
}[] = [
  {
    role: 'consumer',
    title: 'Urban Consumer',
    desc: 'Browse farm produce, compare harvest dates, manage addresses & track orders.',
    icon: UserCheck,
  },
  {
    role: 'farmer',
    title: 'Farmer / FPO',
    desc: 'List agricultural produce, manage inventory, fulfill orders & rent equipment.',
    icon: Sprout,
  },
  {
    role: 'supplier',
    title: 'Agricultural Supplier',
    desc: 'Sell seeds, fertilizers, irrigation kits & list machinery for sale or rent.',
    icon: Tractor,
  },
  {
    role: 'business_buyer',
    title: 'Business Buyer (B2B)',
    desc: 'Request bulk produce quotations and recurring restaurant/hotel supply.',
    icon: Store,
  },
];

export function AuthPage() {
  const { user, signInGoogle, switchRole, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const preselected = (searchParams.get('role') as Exclude<AppRole, 'admin'>) || 'consumer';
  const [locationLabel, setLocationLabel] = useState(user?.locationLabel ?? 'Bhubaneswar, Odisha');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [busy, setBusy] = useState(false);

  const goToDashboard = (role: AppRole) => {
    const redirect = searchParams.get('redirect');
    if (redirect) {
      navigate(redirect);
      return;
    }
    if (role === 'farmer') navigate('/dashboard/farmer');
    else if (role === 'supplier') navigate('/dashboard/supplier');
    else if (role === 'admin') navigate('/dashboard/admin');
    else navigate('/dashboard/consumer');
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    const res = await signInGoogle();
    setBusy(false);
    if (res.error) {
      toast('Sign In', res.error, 'error');
      return;
    }
    toast('Signed In', 'Choose your active role or proceed to your dashboard.');
  };

  const handleSelectRole = async (role: Exclude<AppRole, 'admin'>) => {
    setBusy(true);
    const res = await switchRole(role, locationLabel, phone || undefined);
    setBusy(false);
    if (res.error) {
      toast('Role Update Error', res.error, 'error');
      return;
    }
    toast('Workspace Ready', `Active role set to ${role.replace('_', ' ')}.`);
    goToDashboard(role);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="p-8">
        {!user ? (
          <div className="mx-auto max-w-md text-center">
            <Sprout className="mx-auto h-10 w-10 text-[#166534] dark:text-emerald-400" />
            <h1 className="mt-3 font-heading text-2xl font-bold">Sign in to AgriIndia</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Authenticate securely with Google via Firebase Authentication to buy fresh produce,
              list your farm harvest, or manage equipment rentals.
            </p>
            <Button size="lg" className="mt-6 w-full" onClick={handleGoogleSignIn} disabled={busy}>
              {busy ? 'Opening Google Sign-In...' : 'Continue with Google'}
            </Button>
            <p className="mt-4 text-xs text-slate-500">
              Intended role: <strong>{preselected}</strong> · You can choose your marketplace role right after sign-in.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-[#166534] dark:text-emerald-400">
                  Signed in as {user.email}
                </p>
                <h1 className="mt-1 font-heading text-2xl font-bold">{user.fullName}</h1>
                <p className="text-xs text-slate-500">
                  Active role: {user.activeRole} · Verification: {user.verificationStatus}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </Button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium">District & State</label>
                <Input
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="e.g., Cuttack, Odisha"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Contact Phone (Optional)</label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                />
              </div>
            </div>

            <h2 className="mt-6 font-heading text-base font-bold">Select Active Workspace Role</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isActive = user.activeRole === opt.role;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSelectRole(opt.role)}
                    className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                      isActive
                        ? 'border-[#166534] bg-emerald-50/50 dark:border-emerald-500 dark:bg-emerald-950/30'
                        : 'border-slate-200 hover:border-[#166534] dark:border-slate-800'
                    }`}
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#166534] dark:text-emerald-400" />
                    <div>
                      <p className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100">
                        {opt.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {user.roles.includes('admin') && (
              <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                <Button variant="accent" onClick={() => navigate('/dashboard/admin')}>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Open Administrator Console</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
