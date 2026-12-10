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
