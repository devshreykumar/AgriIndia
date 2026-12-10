import { useEffect, useMemo, useState } from 'react';
import { CloudRain, Thermometer, TrendingUp, Wind } from 'lucide-react';
import { useStore } from '@/contexts/CartContext';
import { formatDateIN, formatINR } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface WeatherPayload {
  provider: string;
  isLive: boolean;
  region: string;
  current: {
    tempC: number;
    humidityPct: number;
    windKmh: number;
    condition: string;
    advisory: string;
  };
  forecast7Day: { day: string; highC: number; lowC: number; rainMm: number; note: string }[];
}

export function MarketPricesPage() {
  const { marketPrices } = useStore();
  const [cropFilter, setCropFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [weatherState, setWeatherState] = useState('Odisha');
  const [weather, setWeather] = useState<WeatherPayload | null>(null);

  useEffect(() => {
    const loadWeather = async () => {
      try {
        const resp = await fetch(`/api/weather?state=${encodeURIComponent(weatherState)}`);
        if (resp.ok) {
          setWeather((await resp.json()) as WeatherPayload);
        }
      } catch {
        // ignore transient network error
      }
    };
    void loadWeather();
  }, [weatherState]);

  const states = useMemo(
    () => Array.from(new Set(marketPrices.map((m) => m.state))).sort(),
    [marketPrices],
  );

  const filteredPrices = useMemo(() => {
    const q = cropFilter.trim().toLowerCase();
    return marketPrices.filter((row) => {
      if (stateFilter !== 'all' && row.state !== stateFilter) return false;
      if (q && !`${row.cropName} ${row.district} ${row.mandiName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [marketPrices, cropFilter, stateFilter]);

  const maxModal = Math.max(1, ...filteredPrices.map((r) => r.modalPricePaise));

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      {/* Mandi Intelligence */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div>
            <h1 className="flex items-center gap-2 font-heading text-3xl font-bold">
              <TrendingUp className="h-7 w-7 text-[#166534] dark:text-emerald-400" />
              <span>Mandi Market Prices & Farmer Weather</span>
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Clearly labelled sample demonstration mandi rates per quintal. Ready for data.gov.in AGMARKNET integration.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Input
            placeholder="Filter by crop, district, or mandi..."
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
          />
          <select
            aria-label="Filter mandi by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All States</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <Card className="overflow-x-auto lg:col-span-8">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F7F8F0] text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200">
                <tr>
                  <th className="px-4 py-3">Crop</th>
                  <th className="px-4 py-3">Mandi & District</th>
                  <th className="px-4 py-3 text-right">Min / Qtl</th>
                  <th className="px-4 py-3 text-right">Max / Qtl</th>
                  <th className="px-4 py-3 text-right">Modal / Qtl</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredPrices.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-semibold">{row.cropName}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {row.mandiName} · {row.district}, {row.state}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num">{formatINR(row.minPricePaise)}</td>
                    <td className="px-4 py-3 text-right font-mono-num">{formatINR(row.maxPricePaise)}</td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-[#166534] dark:text-emerald-400">
                      {formatINR(row.modalPricePaise)}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs text-slate-500">
                      {formatDateIN(row.priceDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card className="p-5 lg:col-span-4">
            <h2 className="font-heading text-base font-bold">Modal Price Comparison (Sample)</h2>
            <div className="mt-4 space-y-3">
              {filteredPrices.map((row) => {
                const pct = Math.round((row.modalPricePaise / maxModal) * 100);
                return (
                  <div key={row.id} className="text-xs">
                    <div className="flex justify-between font-medium">
                      <span>{row.cropName} ({row.state})</span>
                      <span className="font-mono-num">{formatINR(row.modalPricePaise)}</span>
                    </div>
                    <div className="mt-1 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-2.5 rounded-full bg-[#166534] dark:bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Agricultural Weather Dashboard */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-bold">Agricultural Weather Forecast</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {weather ? `${weather.provider} · Region: ${weather.region}` : 'Loading forecast...'}
            </p>
          </div>
          <select
            aria-label="Select state for weather"
            value={weatherState}
            onChange={(e) => setWeatherState(e.target.value)}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {['Odisha', 'Punjab', 'Haryana', 'Maharashtra', 'Karnataka', 'West Bengal', 'Uttar Pradesh', 'Gujarat', 'Tamil Nadu', 'Andhra Pradesh'].map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ),
            )}
          </select>
        </div>

        {weather && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 rounded-xl bg-[#F7F8F0] p-4 lg:col-span-4 dark:bg-slate-800">
              <div className="flex items-center gap-3">
                <Thermometer className="h-6 w-6 text-[#F59E0B]" />
                <div>
                  <p className="font-mono-num text-2xl font-extrabold">{weather.current.tempC}°C</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{weather.current.condition}</p>
                </div>
              </div>
              <div className="flex gap-6 text-xs text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1 font-mono-num">
                  <CloudRain className="h-4 w-4" /> Humidity {weather.current.humidityPct}%
                </span>
                <span className="flex items-center gap-1 font-mono-num">
                  <Wind className="h-4 w-4" /> Wind {weather.current.windKmh} km/h
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {weather.current.advisory}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-7 lg:col-span-8">
              {weather.forecast7Day.map((d) => (
                <div
                  key={d.day}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 p-3 text-center text-xs dark:border-slate-800"
                >
                  <p className="font-semibold">{d.day}</p>
                  <p className="my-2 font-mono-num text-sm font-bold text-[#14532D] dark:text-emerald-400">
                    {d.highC}° / {d.lowC}°
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {d.note} · {d.rainMm}mm
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
