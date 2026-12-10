import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Landmark, MapPin, Mic, Search, ShieldCheck, TrendingUp, Truck } from 'lucide-react';
import { useStore } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { formatINR } from '@/lib/format';
import { checkPincodeServiceability } from '@/lib/pricing';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

const HERO_IMAGE = '/src/assets/images/hero_indian_farm_1796899542485.jpg';

export function HomePage() {
  const { products, machinery, marketPrices, loadingCatalog, deliveryPincode, setDeliveryPincode } = useStore();
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const produceProducts = products.filter((p) => p.vertical === 'produce' && p.isApproved).slice(0, 4);
  const essentialProducts = products.filter((p) => p.vertical === 'essentials' && p.isApproved).slice(0, 4);
  const serviceability = checkPincodeServiceability(deliveryPincode);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/marketplace?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      toast('Voice search unavailable', 'Your browser does not support Web Speech API.', 'info');
      return;
    }
    const recognition = new (SpeechRec as new () => {
      lang: string;
      start: () => void;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
    })();
    recognition.lang = language === 'hi' ? 'hi-IN' : language === 'or' ? 'or-IN' : 'en-IN';
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      setSearchQuery(spoken);
      navigate(`/marketplace?q=${encodeURIComponent(spoken)}`);
    };
    recognition.start();
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    toast('Subscribed (Demo)', `Weekly seasonal harvest alerts registered for ${newsletterEmail}.`);
    setNewsletterEmail('');
  };

  return (
    <div className="space-y-16 pb-12">
      {/* 1. Split Storefront Hero */}
      <section className="bg-[#14532D] text-white dark:bg-[#0D2E1A]">
        <div className="mx-auto grid max-w-7xl items-stretch gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col justify-center lg:col-span-6"
          >
            <p className="text-xs font-semibold tracking-wide text-emerald-300">
              {t('tagline')} · Sample Demonstration Marketplace
            </p>
            <h1 className="mt-3 font-heading text-3xl font-extrabold leading-tight sm:text-5xl">
              {t('heroHeadline')}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-emerald-100/90">
              {t('heroSubheading')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/marketplace">
                <Button size="lg" variant="secondary">
                  <span>{t('shopFreshProduce')}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/auth?role=farmer">
                <Button size="lg" variant="accent">
                  <span>{t('sellYourHarvest')}</span>
                </Button>
              </Link>
              <Link to="/farm-essentials">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-emerald-400/50 bg-transparent text-white hover:bg-emerald-900"
                >
                  <span>{t('exploreEquipment')}</span>
                </Button>
              </Link>
            </div>
          </motion.div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-xl border border-emerald-700/40 bg-emerald-950">
              <img
                src={HERO_IMAGE}
                alt="Indian farmer harvesting fresh tomatoes in sunlit agricultural field"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Search & Delivery PIN Workspace Bar */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
          <form onSubmit={handleSearch} className="flex items-center gap-2 lg:col-span-8">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="pl-10 pr-10"
              />
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Voice Search"
                title="Voice Search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#166534]"
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>
            <Button type="submit">Search</Button>
          </form>

          <div className="flex items-center justify-between gap-3 rounded-lg bg-[#F7F8F0] px-3.5 py-2 text-xs lg:col-span-4 dark:bg-slate-800">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#166534] dark:text-emerald-400" />
              <div>
                <label htmlFor="home-pin" className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Delivery PIN
                </label>
                <input
                  id="home-pin"
                  value={deliveryPincode}
                  onChange={(e) => setDeliveryPincode(e.target.value.slice(0, 6))}
                  className="w-20 bg-transparent font-mono-num text-sm font-semibold text-slate-900 focus:outline-none dark:text-slate-100"
                />
              </div>
            </div>
            <span className="truncate text-right font-medium text-slate-700 dark:text-slate-300">
              {serviceability.serviceable ? serviceability.estimatedDaysLabel : 'Check zone'}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Fresh From the Farm */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-slate-900 dark:text-slate-100">
              Fresh from Indian Farms
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Direct farmer listings across Odisha, Punjab, Haryana, and Maharashtra · Sample data
            </p>
          </div>
          <Link to="/marketplace" className="text-sm font-semibold text-[#166534] hover:underline dark:text-emerald-400">
            Browse all produce →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loadingCatalog
            ? Array.from({ length: 4 }).map((_, idx) => <Skeleton key={idx} className="h-80 w-full" />)
            : produceProducts.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* 4. Farm Essentials & Machinery Spotlight */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-slate-900 dark:text-slate-100">
              Farm Essentials & Machinery Rentals
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Certified seeds, organic compost, drip irrigation, and equipment rentals
            </p>
          </div>
          <div className="flex gap-4 text-sm font-semibold">
            <Link to="/farm-essentials" className="text-[#166534] hover:underline dark:text-emerald-400">
              Farm Essentials →
            </Link>
            <Link to="/machinery" className="text-[#92400E] hover:underline dark:text-amber-300">
              Machinery & Rentals →
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {essentialProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>

        {machinery[0] && (
          <Card className="mt-8 overflow-hidden">
            <div className="grid items-stretch md:grid-cols-12">
              <div className="md:col-span-5">
                <img
                  src={machinery[0].imageUrl}
                  alt={machinery[0].title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/10] h-full w-full object-cover"
                />
              </div>
              <CardContent className="flex flex-col justify-center p-6 md:col-span-7">
                <p className="text-xs font-medium text-[#92400E] dark:text-amber-300">
                  {machinery[0].machineryType} · {machinery[0].district}, {machinery[0].state}
                </p>
                <h3 className="mt-2 font-heading text-xl font-bold text-slate-900 dark:text-slate-100">
                  {machinery[0].title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {machinery[0].brand} {machinery[0].model} ({machinery[0].manufacturingYear}) ·{' '}
                  {machinery[0].warrantyInfo}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-6 text-sm">
                  <span className="font-mono-num font-bold text-[#14532D] dark:text-emerald-400">
                    Rent from {formatINR(machinery[0].dailyRatePaise ?? 0)} / day
                  </span>
                  <Link to="/machinery">
                    <Button size="sm">Check Rental Dates</Button>
                  </Link>
                </div>
              </CardContent>
            </div>
          </Card>
        )}
      </section>

      {/* 5. Trust Pillars, Mandi Intelligence & Schemes */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6">
            <ShieldCheck className="h-6 w-6 text-[#166534] dark:text-emerald-400" />
            <h3 className="mt-3 font-heading text-lg font-bold">Verified Farmer & Dealer Network</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Verification badges appear only after administrator document approval. Regulated seeds
              and crop protection require license references.
            </p>
          </Card>

          <Card className="p-6">
            <TrendingUp className="h-6 w-6 text-[#166534] dark:text-emerald-400" />
            <h3 className="mt-3 font-heading text-lg font-bold">Mandi Rate Intelligence</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {marketPrices[0]
                ? `Sample rate · ${marketPrices[0].cropName} (${marketPrices[0].state}): ${formatINR(marketPrices[0].modalPricePaise)} / quintal`
                : 'Sample regional mandi modal rates per quintal.'}
            </p>
            <Link
              to="/market-prices"
              className="mt-4 inline-block text-sm font-semibold text-[#166534] hover:underline dark:text-emerald-400"
            >
              Open Mandi & Weather Intelligence →
            </Link>
          </Card>

          <Card className="p-6">
            <Landmark className="h-6 w-6 text-[#166534] dark:text-emerald-400" />
            <h3 className="mt-3 font-heading text-lg font-bold">Government Scheme Directory</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Reference guides and official links for PM-KISAN, KCC, PMFBY, Soil Health Card,
              PM-KUSUM, and e-NAM.
            </p>
            <Link
              to="/government-schemes"
              className="mt-4 inline-block text-sm font-semibold text-[#166534] hover:underline dark:text-emerald-400"
            >
              View Official Scheme Guides →
            </Link>
          </Card>
        </div>

        {/* Newsletter & Demonstration Note */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-6">
            <p className="text-xs font-semibold text-[#92400E] dark:text-amber-300">
              Community Note · Demonstration Content
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              “Listing our Cuttack harvest directly lets urban households see exact harvest dates
              while showing us clear 3% commission and net payout figures.”
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Sample Farmer Persona · Cuttack, Odisha (Fictional demonstration testimonial)
            </p>
          </Card>

          <Card className="p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
              <h3 className="font-heading text-base font-bold">Seasonal Harvest & Mandi Alerts</h3>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('demoNotice')}
            </p>
            <form onSubmit={handleNewsletter} className="mt-4 flex gap-2">
              <Input
                type="email"
                required
                placeholder="Enter your email address"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
              />
              <Button type="submit">Subscribe</Button>
            </form>
          </Card>
        </div>
      </section>
    </div>
  );
}
