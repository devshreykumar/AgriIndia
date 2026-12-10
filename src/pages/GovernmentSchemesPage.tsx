import { ExternalLink, Landmark, ShieldAlert } from 'lucide-react';
import { Card } from '@/components/ui/card';

const SCHEMES = [
  {
    slug: 'pm-kisan',
    title: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    overview: 'Central sector income support scheme providing financial assistance to landholding farmer families.',
    eligibility: 'Landholding farmer families meeting scheme guidelines and exclusion norms.',
    benefits: 'Rs. 6,000 per year transferred in three equal instalments of Rs. 2,000 via Direct Benefit Transfer.',
    documents: 'Land ownership records, bank account passbook, and identity verification as required by the portal.',
    process: 'Register or check beneficiary status directly on the official PM-KISAN portal or Common Service Centre (CSC).',
    officialUrl: 'https://pmkisan.gov.in/',
    lastVerified: '2026-11-01',
  },
  {
    slug: 'kcc',
    title: 'Kisan Credit Card (KCC)',
    overview: 'Institutional short-term credit facility for crop cultivation, post-harvest expenses, and farm maintenance.',
    eligibility: 'Individual/joint farmers, tenant farmers, oral lessees, and Self Help Groups.',
    benefits: 'Timely working capital credit at subsidised interest rates subject to timely repayment.',
    documents: 'Identity proof, address proof, land or cultivation records, and passport-sized photographs.',
    process: 'Apply at participating commercial banks, Regional Rural Banks (RRBs), or cooperative banks.',
    officialUrl: 'https://www.myscheme.gov.in/schemes/kcc',
    lastVerified: '2026-11-01',
  },
  {
    slug: 'pmfby',
    title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    overview: 'Crop insurance scheme protecting farmers against yield loss from natural calamities, pests, and weather risks.',
    eligibility: 'Farmers including sharecroppers and tenant farmers growing notified crops in notified areas.',
    benefits: 'Comprehensive crop risk coverage with capped farmer premium rates.',
    documents: 'Land record or tenancy proof, sowing certificate, and bank account details.',
    process: 'Enrol through the official PMFBY portal, CSC, or financing bank before the seasonal cut-off date.',
    officialUrl: 'https://pmfby.gov.in/',
    lastVerified: '2026-11-01',
  },
  {
    slug: 'soil-health-card',
    title: 'Soil Health Card Scheme',
    overview: 'Provides soil nutrient diagnostics and crop-wise fertiliser dosage recommendations.',
    eligibility: 'Open to all agricultural landholding farmers across India.',
    benefits: 'Helps optimise fertiliser application, improve soil fertility, and reduce input expenses.',
    documents: 'Farmer registration and plot location details.',
    process: 'Contact your local Krishi Vigyan Kendra (KVK) or State Agriculture Department.',
    officialUrl: 'https://soilhealth.dac.gov.in/',
    lastVerified: '2026-11-01',
  },
  {
    slug: 'pm-kusum',
    title: 'PM-KUSUM (Solar Agricultural Pumps)',
    overview: 'Subsidy assistance for standalone solar irrigation pumps and solarisation of grid-connected pumps.',
    eligibility: 'Individual farmers, FPOs, water user associations, and panchayats as per state guidelines.',
    benefits: 'Reduces diesel and grid electricity reliance for irrigation.',
    documents: 'Land documents, bank passbook, and identity proof.',
    process: 'Apply strictly through authorised State Nodal Agency portals listed on MNRE.',
    officialUrl: 'https://pmkusum.mnre.gov.in/',
    lastVerified: '2026-11-01',
  },
  {
    slug: 'enam',
    title: 'e-NAM (National Agriculture Market)',
    overview: 'Pan-India electronic trading portal networking participating APMC mandis for transparent price discovery.',
    eligibility: 'Farmers, FPOs, traders, and commission agents registered with participating mandis.',
    benefits: 'Wider market access and electronic settlement through participating mandis.',
    documents: 'Bank account details and mandi KYC documents.',
    process: 'Register via the official e-NAM portal or at the nearest e-NAM integrated mandi.',
    officialUrl: 'https://www.enam.gov.in/',
    lastVerified: '2026-11-01',
  },
];

export function GovernmentSchemesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="flex items-center gap-2 font-heading text-3xl font-bold">
          <Landmark className="h-7 w-7 text-[#166534] dark:text-emerald-400" />
          <span>Agricultural Government Schemes Information</span>
        </h1>
        <p className="mt-2 flex items-center gap-2 text-xs font-medium text-[#92400E] dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            AgriIndia is an independent digital marketplace and NOT a government portal. We never collect
            application fees or guarantee scheme eligibility.
          </span>
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {SCHEMES.map((s) => (
          <Card key={s.slug} className="flex flex-col justify-between p-6">
            <div>
              <p className="font-mono-num text-xs text-slate-500">
                Reference Verified: {s.lastVerified}
              </p>
              <h2 className="mt-1 font-heading text-xl font-bold text-slate-900 dark:text-slate-100">
                {s.title}
              </h2>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{s.overview}</p>

              <dl className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div>
                  <dt className="font-semibold text-slate-900 dark:text-slate-100">Eligibility:</dt>
                  <dd>{s.eligibility}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-900 dark:text-slate-100">Benefits:</dt>
                  <dd>{s.benefits}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-900 dark:text-slate-100">Required Documents:</dt>
                  <dd>{s.documents}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-900 dark:text-slate-100">Application Process:</dt>
                  <dd>{s.process}</dd>
                </div>
              </dl>
            </div>

            <a
              href={s.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:underline dark:text-emerald-400"
            >
              <span>Visit Official Government Portal</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </Card>
        ))}
      </div>
    </div>
  );
}
