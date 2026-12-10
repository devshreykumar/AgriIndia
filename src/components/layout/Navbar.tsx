import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, ShoppingCart, Sprout, User, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const { user } = useAuth();
  const { cart } = useStore();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const dashboardPath = user
    ? user.activeRole === 'farmer'
      ? '/dashboard/farmer'
      : user.activeRole === 'supplier'
        ? '/dashboard/supplier'
        : user.activeRole === 'admin'
          ? '/dashboard/admin'
          : '/dashboard/consumer'
    : '/auth';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#0B120E]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 whitespace-nowrap font-heading text-lg font-extrabold tracking-tight text-[#14532D] dark:text-emerald-400"
        >
          <Sprout className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
          <span>AgriIndia</span>
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-700 lg:flex dark:text-slate-200">
          <Link
            to="/marketplace"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#166534] hover:underline dark:hover:text-emerald-400"
          >
            {t('navProduce')}
          </Link>
          <Link
            to="/farm-essentials"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#166534] hover:underline dark:hover:text-emerald-400"
          >
            {t('navEssentials')}
          </Link>
          <Link
            to="/machinery"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#166534] hover:underline dark:hover:text-emerald-400"
          >
            {t('navMachinery')}
          </Link>
          <Link
            to="/market-prices"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#166534] hover:underline dark:hover:text-emerald-400"
          >
            {t('navMandi')}
          </Link>
          <Link
            to="/government-schemes"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#166534] hover:underline dark:hover:text-emerald-400"
          >
            {t('navSchemes')}
          </Link>
        </nav>

        {/* Zone 3: Primary Action Zone */}
        <div className="flex shrink-0 items-center gap-3">
          <Link
            to="/checkout"
            aria-label="Shopping Cart"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <ShoppingCart className="h-4 w-4 text-[#166534] dark:text-emerald-400" />
            <span className="font-mono-num text-xs font-semibold">{cartCount}</span>
          </Link>

          <Link to={dashboardPath} className="shrink-0">
            <Button size="sm" variant={user ? 'outline' : 'default'}>
              <User className="h-4 w-4" />
              <span>{user ? user.fullName.split(' ')[0] : 'Sign In'}</span>
            </Button>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Navigation"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-[#0B120E]">
          <div className="flex flex-col gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="py-2">
              {t('navProduce')}
            </Link>
            <Link to="/farm-essentials" onClick={() => setMobileOpen(false)} className="py-2">
              {t('navEssentials')}
            </Link>
            <Link to="/machinery" onClick={() => setMobileOpen(false)} className="py-2">
              {t('navMachinery')}
            </Link>
            <Link to="/market-prices" onClick={() => setMobileOpen(false)} className="py-2">
              {t('navMandi')}
            </Link>
            <Link to="/government-schemes" onClick={() => setMobileOpen(false)} className="py-2">
              {t('navSchemes')}
            </Link>
            <Link to="/support" onClick={() => setMobileOpen(false)} className="py-2">
              Help & Support
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
