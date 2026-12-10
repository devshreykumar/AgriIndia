import { useState } from 'react';
import { HelpCircle, ShieldAlert } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const FAQS = [
  {
    q: 'How do farmers receive payments?',
    a: 'Seller earnings show gross amount, configurable platform commission (3% produce / 5% farm essentials), and net payout. Automated bank payouts remain disabled in demonstration mode until licensed payment onboarding is completed.',
  },
  {
    q: 'How are regulated seeds and crop protection products handled?',
    a: 'Regulated agricultural inputs require valid seller license references and admin approval before appearing in the marketplace.',
  },
  {
    q: 'Can I return damaged fresh produce?',
    a: 'Buyers can submit a refund or damage report within 48 hours of delivery from the Consumer Dashboard.',
  },
];

export function SupportPage() {
  const { toast } = useToast();
  const [faqSearch, setFaqSearch] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Order & Delivery');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const filteredFaqs = FAQS.filter((f) =>
    `${f.q} ${f.a}`.toLowerCase().includes(faqSearch.trim().toLowerCase()),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const resp = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactEmail: email || undefined, category, subject, message }),
      });
      if (!resp.ok) throw new Error('Could not submit ticket.');
      setSubject('');
      setMessage('');
      toast('Support Ticket Created', 'Our support desk recorded your ticket.');
    } catch (err) {
      toast('Error', err instanceof Error ? err.message : 'Ticket submission failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="font-heading text-3xl font-bold">Customer Support & Grievance Redressal</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Search frequently asked questions or submit a support or dispute ticket.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <HelpCircle className="h-5 w-5 text-[#166534] dark:text-emerald-400" />
            <span>Frequently Asked Questions</span>
          </h2>
          <Input
            className="mt-3"
            placeholder="Search FAQs..."
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
          />
          <div className="mt-4 space-y-4">
            {filteredFaqs.map((item) => (
              <div key={item.q} className="border-b border-slate-200 pb-3 last:border-0 dark:border-slate-800">
                <p className="text-sm font-semibold">{item.q}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{item.a}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-heading text-lg font-bold">Create Support Ticket</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <Input
              type="email"
              placeholder="Contact Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option>Order & Delivery</option>
              <option>Damaged Produce / Refund</option>
              <option>Farmer / Supplier Verification</option>
              <option>Equipment Rental Dispute</option>
              <option>Report Product Listing</option>
            </select>
            <Input
              placeholder="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
            <textarea
              rows={4}
              placeholder="Describe your issue or order number..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <Button type="submit" disabled={sending}>
              {sending ? 'Submitting...' : 'Submit Support Ticket'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

const LEGAL_COPY: Record<string, { title: string; body: string[] }> = {
  terms: {
    title: 'Terms and Conditions (Editable Draft)',
    body: [
      'AgriIndia operates as a digital agricultural marketplace connecting independent farmers, agricultural suppliers, business buyers, and consumers.',
      'All monetary transactions, logistics tracking, and commission ledgers in this MVP environment operate for demonstration and pre-commercial validation until live payment gateway and statutory registrations are completed.',
    ],
  },
  privacy: {
    title: 'Privacy Policy (Editable Draft)',
    body: [
      'Designed with India’s Digital Personal Data Protection principles in mind: we collect only necessary account, delivery address, and role verification information.',
      'Sensitive identity numbers and bank details are never displayed publicly, and Aadhaar numbers are avoided unless a lawful, authorised verification flow is established.',
    ],
  },
  shipping: {
    title: 'Shipping, Return, Refund & Cancellation Policy (Editable Draft)',
    body: [
      'Fresh agricultural produce is serviceable strictly within configured PIN code delivery zones with weight-based or flat demonstration shipping.',
      'Buyers may request refunds for damaged or spoiled produce within 48 hours of delivery; cancellations are accepted prior to farm dispatch.',
    ],
  },
  'seller-agreement': {
    title: 'Seller & Equipment Rental Agreement (Editable Draft)',
    body: [
      'Farmers and agricultural input suppliers confirm accurate origin, harvest dates, FSSAI/legal metrology weights, and valid regulatory licenses for seeds, fertilizers, or crop protection products.',
      'Equipment rentals require pre-handover condition verification and refundable security deposits agreed between renter and dealer.',
    ],
  },
};

export function LegalDraftPage({ docKey }: { docKey: string }) {
  const doc = LEGAL_COPY[docKey] ?? LEGAL_COPY['terms'];
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Card className="p-8">
        <p className="flex items-center gap-2 text-xs font-semibold text-[#92400E] dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>DRAFT DOCUMENT — Must be reviewed by qualified Indian legal counsel before production launch.</span>
        </p>
        <h1 className="mt-3 font-heading text-2xl font-bold">{doc.title}</h1>
        <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {doc.body.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <p className="text-xs font-semibold text-[#166534] dark:text-emerald-400">
          Empowering Farmers. Connecting India.
        </p>
        <h1 className="mt-1 font-heading text-3xl font-bold">About AgriIndia</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          AgriIndia is an independent digital agricultural marketplace built to connect Indian farmers,
          agricultural suppliers, business buyers, and urban consumers through transparent pricing,
          server-validated transactions, and accessible regional-language workflows.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="p-6">
          <h2 className="font-heading text-lg font-bold">Fair Farmer Realization</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Farmers list harvest batches directly with transparent 3% commission tracking, harvest dates,
            and clear net-payout ledgers without multi-tier intermediary markups.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="font-heading text-lg font-bold">Farm Essentials & Rentals</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Verified dealers list certified seeds, irrigation tools, and machinery rentals with overlap-protected
            booking calendars and regulated license visibility.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="font-heading text-lg font-bold">Transparent MVP Scope</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            AgriIndia is an independent commercial platform—not a government portal. Mandi rates,
            weather advisories, and logistics operate in demonstration mode unless live API keys are configured.
          </p>
        </Card>
      </div>
    </div>
  );
}

