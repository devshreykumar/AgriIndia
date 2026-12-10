# AgriIndia — Digital Agricultural Marketplace

**Tagline:** *Empowering Farmers. Connecting India.*

AgriIndia is a full-stack digital agricultural marketplace connecting Indian farmers, urban consumers, agricultural suppliers, business buyers, and marketplace administrators.

## Architecture & Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Motion
- **Backend**: Express (`server.ts`) with Vite middleware in development and static `dist` hosting in production
- **Database**: Cloud SQL for PostgreSQL via Drizzle ORM (`src/db/schema.ts`)
- **Authentication & RBAC**: Firebase Authentication (`firebase` client + `firebase-admin` server ID token verification) synchronized to the PostgreSQL `users` table (`consumer`, `farmer`, `supplier`, `business_buyer`, `admin`)
- **Payments**: Server-calculated totals, GST, coupon discounts, and atomic inventory reservation inside PostgreSQL transactions, with optional Razorpay test-mode integration (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`), Cash on Delivery, and clearly labelled **Test-Mode Simulation**

## Key Implemented Capabilities
- **Marketplace & Discovery**: Fresh produce (`/marketplace`), farm essentials (`/farm-essentials`), product detail pages (`/product/:slug`) with harvest date, shelf life, origin, PIN code delivery check, verified reviews, and bulk quotation requests.
- **Machinery & Equipment Rental (`/machinery`)**: Dealer listings for tractors, harvesters, drones, and tools with server-enforced overlap protection (`POST /api/rentals`).
- **Role-Based Dashboards**:
  - **Farmer Dashboard (`/dashboard/farmer`)**: Harvest listing creation, stock adjustments, incoming seller-order fulfillment tracking, commission/earnings ledger, and verification submission.
  - **Consumer / Business Buyer Dashboard (`/dashboard/consumer`)**: Multi-seller order tracking, downloadable order summary/invoice, wishlist, saved addresses, refund requests, and B2B bulk quotation history.
  - **Supplier Dashboard (`/dashboard/supplier`)**: Farm essentials and regulated input creation (requiring license references), rental calendar overview, and B2B quotation visibility.
  - **Administrator Console (`/dashboard/admin`)**: Verification queue approval/rejection, product moderation, configurable vertical commission rules, refund resolution, CSV export, and audit logs.
- **Mandi Prices, Weather & Schemes**: `/market-prices` (with optional `OPENWEATHER_API_KEY` live weather support) and `/government-schemes` (verified official government portal links with clear non-government disclosure).
- **Accessibility & Multilingual UI**: English, Hindi (`हिन्दी`), and Odia (`ଓଡ଼ିଆ`) UI translations, Dark Mode, and Low-Bandwidth Lite mode.

## Environment Variables
Configure environment variables (see `.env.example`):
- `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DATABASE` — PostgreSQL connection (provisioned automatically in AI Studio Cloud SQL)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` *(optional)* — enables Razorpay test-mode checkout
- `OPENWEATHER_API_KEY` *(optional)* — enables live weather data on `/market-prices`

## Running & Testing
```bash
npm run dev       # Start Express + Vite development server on port 3000
npm run lint      # Run TypeScript typechecking (tsc --noEmit)
npm run build     # Build frontend production bundle into dist/
npx tsx --test src/lib/__tests__/pricing.test.ts  # Run pricing & booking logic unit tests
```

## Demonstration Scope & Limitations
- Seeded farmers, suppliers, mandi rates, and logistics tracking (`SIM-TRK-*`) are **sample demonstration data**.
- Automated seller bank settlements remain disabled (`disabled_demo`) until licensed payment onboarding is configured.
- Legal documents (`/legal/*`) are editable drafts and must be reviewed by qualified Indian legal counsel prior to commercial launch.
