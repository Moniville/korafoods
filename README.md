# KORA | Restaurant Ordering & Catering Management Platform

**Tagline:** *A taste of Africa. A place for everyone.*
**Supporting Message:** *Good food brings us together.*
**Initial Location:** Port Harcourt, Rivers State, Nigeria (`₦` NGN)

KORA is a commercial-grade, full-stack restaurant ordering, catering enquiry, and kitchen operations platform built with React 19, TypeScript, Tailwind CSS, Express, Zustand, TanStack Query, React Hook Form + Zod, Recharts, and Supabase PostgreSQL.

---

## Key Capabilities

### Customer Storefront
- **Homepage (`/`)**: Editorial brand showcase, category quick links, Signature & Featured Nigerian/African selections, Deep Forest Green catering contrast band, sample guest testimonials, and direct WhatsApp CTA.
- **Menu (`/menu`)**: 22 realistic Nigerian & African dishes across 8 categories with live search, category tabs, availability filter, sorting, and quick Add-to-Cart.
- **Dish Customisation (`/menu/:slug`)**: Photo gallery, ingredients & allergens, configurable portion sizes (`Regular`, `Large`, `Family Pack`, `Party Tray`, etc.), optional add-ons, and live Naira price calculation.
- **Persistent Cart (`/cart` & Drawer)**: Zustand-backed cart persisted in browser storage with delivery zone fee estimation.
- **Guest Checkout (`/checkout`)**: Delivery vs. Kitchen Pickup, Port Harcourt delivery zones, scheduled/ASAP slots, and 3 payment arrangements:
  1. Full Payment (100% Simulated)
  2. Partial Deposit (Configurable %, e.g. 50% upfront simulated + 50% on delivery)
  3. Pay on Delivery / Pickup
  *(Note: Payments are strictly simulated; no real card numbers or bank credentials are collected.)*
- **Order Tracking (`/track-order`)**: Reference + phone number verification displaying live 5-step progress timeline, itemized snapshot, payment balance summary, and WhatsApp follow-up.
- **Catering & Brand (`/catering`, `/catering/enquiry`, `/about`, `/contact`)**: Dedicated event catering landing & quotation request workflow kept distinct from everyday meal orders.

### Protected Admin Operations Portal (`/admin/*`)
- **Authentication Gate**: Supports one-time first-run passcode setup (`/api/admin/auth/claim`), `ADMIN_PASSCODE` env override, scrypt password hashing, HMAC-SHA256 Bearer tokens held strictly in JS memory, and Supabase Auth JWT verification.
- **Overview (`/admin`)**: Revenue, pending orders, outstanding balances, catering metrics, Recharts category/status analytics, and demo-labelled activity feed.
- **Orders (`/admin/orders`)**: Search, status filtering, controlled order status progression, operational notes, and simulated payment settlement/refunds.
- **Menu CRUD (`/admin/menu`)**: Create/edit/delete dishes, manage portion variants & add-ons, toggle availability, and upload validated JPG/PNG/WebP images.
- **Catering & Quotation Builder (`/admin/catering`)**: Manage enquiries, internal notes, and build itemised Naira quotations with service charges.
- **Settings & Zones (`/admin/settings`)**: Update contact details, opening hours, open/paused toggle, deposit %, minimum order amount, and Port Harcourt delivery zones.

---

## Architecture & Storage

- **Integer Minor-Unit Currency**: All monetary amounts are stored and calculated in integer **kobo** (`100 kobo = ₦1`) to eliminate floating-point drift.
- **Server-Authoritative Pricing**: Checkout totals, variants, add-ons, delivery fees, and deposit splits are recomputed server-side from the database catalog before persisting orders.
- **Supabase + Out-of-the-Box Local Persistence**:
  - When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured, the backend connects to Supabase PostgreSQL and Storage (`menu-images`).
  - When Supabase env vars are omitted (such as local preview), the backend persists state atomically to `data/kora-store.json` seeded with realistic sample dishes, demo orders (`KORA-2026-0418`), and demo catering enquiries.

---

## Environment Setup

Copy `.env.example` to `.env` and fill in as needed:

```bash
cp .env.example .env
```

Key variables:
- `PORT=3000`
- `ADMIN_PASSCODE` *(optional: if omitted, the `/admin` portal prompts for a one-time passcode claim on first launch)*
- `ADMIN_SESSION_SECRET` *(recommended in production for stable HMAC signing)*
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` *(optional for live Supabase PostgreSQL & Storage)*

### Supabase Database Migration & Seed
Run the SQL files in your Supabase SQL Editor in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/seed.sql`

## Deployment

The application is at the repository root, so use the repository root as the
Vercel Root Directory. `vercel.json` builds the Vite frontend, routes client
pages to the SPA entry point, and serves `/api/*` through the Express function
in `api/[...path].ts`. Configure Supabase and the server-side environment
variables in Vercel. The local JSON store is for development only and is not
durable on serverless deployments.

---

## Commands

```bash
npm install
npm run dev       # Starts Express + Vite dev server on port 3000
npm run lint      # Runs TypeScript type-checking (tsc --noEmit)
npm run build     # Builds production Vite client bundle
npm start         # Runs production Express server serving dist/
npm test          # Runs Vitest unit & integration test suite
```
