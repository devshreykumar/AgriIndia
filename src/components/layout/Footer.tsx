import { Link } from 'react-router-dom';
import { Moon, Sprout, Sun, Wifi } from 'lucide-react';
import { LANGUAGE_LABELS } from '@/i18n/translations';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import type { LanguageCode } from '@/types/domain';

export function Footer() {
  const { language, setLanguage, t } = useLanguage();
  const { darkMode, lowBandwidth, toggleDarkMode, toggleLowBandwidth } = useTheme();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-[#14532D] text-emerald-50 dark:border-slate-800 dark:bg-[#09160E]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
        <div>
          <div className="flex items-center gap-2 font-heading text-xl font-bold">
            <Sprout className="h-5 w-5 text-[#22C55E]" />
            <span>AgriIndia</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-emerald-100/85">
            {t('tagline')} Independent digital agricultural marketplace connecting Indian farmers,
            urban consumers, and agricultural suppliers.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="min-h-[36px] rounded-lg border border-emerald-700 bg-[#166534] px-2.5 text-xs text-white"
            >
              {LANGUAGE_LABELS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-700 px-2.5 text-xs text-emerald-100 hover:bg-emerald-900"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={toggleLowBandwidth}
              aria-label="Toggle low bandwidth mode"
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs ${
                lowBandwidth
                  ? 'border-[#F59E0B] bg-amber-500/20 text-amber-200'
                  : 'border-emerald-700 text-emerald-100 hover:bg-emerald-900'
              }`}
            >
              <Wifi className="h-3.5 w-3.5" />
              <span>Lite</span>
            </button>
          </div>
        </div>

        <div>
          <h4 className="font-heading text-sm font-semibold text-emerald-200">Marketplaces</h4>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100/85">
            <li><Link to="/marketplace" className="hover:underline">Fresh Farm Produce</Link></li>
            <li><Link to="/farm-essentials" className="hover:underline">Farm Essentials & Seeds</Link></li>
            <li><Link to="/machinery" className="hover:underline">Machinery & Rentals</Link></li>
            <li><Link to="/market-prices" className="hover:underline">Mandi Prices & Weather</Link></li>
            <li><Link to="/government-schemes" className="hover:underline">Government Schemes</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading text-sm font-semibold text-emerald-200">Account Portals</h4>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100/85">
            <li><Link to="/dashboard/consumer" className="hover:underline">Consumer Dashboard</Link></li>
            <li><Link to="/dashboard/farmer" className="hover:underline">Farmer Dashboard</Link></li>
            <li><Link to="/dashboard/supplier" className="hover:underline">Supplier Dashboard</Link></li>
            <li><Link to="/dashboard/admin" className="hover:underline">Admin Console</Link></li>
            <li><Link to="/about" className="hover:underline">About AgriIndia</Link></li>
            <li><Link to="/support" className="hover:underline">Support & Grievance</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading text-sm font-semibold text-emerald-200">Legal Drafts (Review Required)</h4>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100/85">
            <li><Link to="/legal/terms" className="hover:underline">Terms & Conditions</Link></li>
            <li><Link to="/legal/privacy" className="hover:underline">Privacy Policy</Link></li>
            <li><Link to="/legal/shipping" className="hover:underline">Shipping & Refund Policy</Link></li>
            <li><Link to="/legal/seller-agreement" className="hover:underline">Seller & Rental Agreement</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-emerald-800/80 px-4 py-4 text-center text-xs text-emerald-100/75">
        © {new Date().getFullYear()} AgriIndia · Independent agricultural marketplace (not a government portal).
        Draft legal pages require professional legal review prior to commercial launch.
      </div>
    </footer>
  );
}
