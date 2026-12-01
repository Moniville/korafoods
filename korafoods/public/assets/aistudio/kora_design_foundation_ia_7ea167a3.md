# KORA — Product Design Foundation & Visual Direction

**Brand:** KORA — Contemporary African Restaurant & Catering  
**Location:** Port Harcourt, Rivers State, Nigeria  
**Tagline:** *A taste of Africa. A place for everyone.*  
**Supporting Message:** *Good food brings us together.*

---

## 1. Brand Interpretation

KORA is a modern Nigerian and pan-African dining and catering brand rooted in Port Harcourt. Rather than positioning itself as an intimidating, exclusive fine-dining establishment—or conversely as a generic fast-food takeout spot—KORA occupies the sweet spot of **accessible, contemporary African hospitality**.

- **Dual Commercial Mission:** The digital experience must serve two distinct, equally important customer mindsets without friction:
  1. **Everyday Food Ordering:** Fast, appetising, mobile-friendly browsing of Nigerian staples (Jollof, Ofada, Egusi, Afang, Suya, Small Chops) with transparent portion pricing (`Regular`, `Large`, `Family Pack`, `Party Tray`) and straightforward checkout.
  2. **Considered Catering Services:** A more structured, consultative experience for corporate planners, weddings, celebrations, and private dining—guiding users through guest-count tiers (`10–25`, `26–75`, `76–150+`) and customisable menu enquiries.
- **Operational Credibility:** Behind the public storefront sits a focused, high-clarity **Admin Dashboard** for managing meals, order lifecycles, simulated payments, catering quotations, and business settings.

---

## 2. Proposed Visual Direction

### Brand Identity & Logo Usage
Based on the approved KORA Brand Identity sheet, the system uses the three approved marks consistently across touchpoints:
- **Concept A (Contemporary Wordmark):** Flared editorial serif `KORA` wordmark with tagline. Primary choice for the website header, footer, and editorial print/digital headers.
- **Concept B (Symbolic Identity):** The interlocking circular communal emblem paired with the `KORA` wordmark. Ideal for stacked hero badges, catering proposals, and packaging/social avatars.
- **Concept C (Integrated Brandmark):** The circular emblem nested inside the `O` of `KORA`. Reserved for compact square spaces, mobile app/favicon icons, and loading/order-confirmation seals.

### Colour Strategy
- **Soft Cream (`#F3EBDD`):** Primary page canvas—warm, inviting, and light-first, avoiding dark or sterile white templates.
- **Deep Forest Green (`#243B30`):** Primary brand anchor for key CTAs (*Explore Menu*, *Place Order*), active navigation states, and header/footer contrast bands.
- **Warm Terracotta (`#D18B50`):** Secondary hospitality accent for catering highlights, featured dish tags, and warm visual callouts (paired with accessible dark ink `#2F1500` or deeper `#8A501A` for text).
- **Charcoal (`#292722`):** Primary ink for crisp, high-contrast legibility.
- **Muted Gold (`#B9A16A`):** Restraint-driven accent for hairline dividers, signature collection labels, and celebratory tiers.

### Typography
- **Display & Editorial Headings (`Faustina`):** Expressive Scotch serif that echoes the flared elegance of the KORA wordmark.
- **Body & Interface (`Poppins`):** Clean, open geometric sans-serif ensuring effortless mobile legibility across menu descriptions, filters, and checkout forms.
- **Pricing & References (`Red Hat Mono`):** Monospace `tabular-nums` for `₦` prices, order IDs (`KORA-2026-0418`), and admin financial columns.

### Photography Direction
- Natural, warm-lit editorial food photography showcasing authentic Nigerian & African dishes (smoky Jollof rice, grilled chicken, ripe plantain, rich traditional soups, small chops platters, and curated catering spreads).
- **Strict Exclusions:** No cartoon illustrations, no sterile studio cutouts on stark white, no generic stock imagery, and no stereotypical tribal patterns.

---

## 3. Navigation Structure (Information Architecture)

### A. Public Customer Website
**Primary Top Navigation (Desktop):**
- Left: **KORA Wordmark** (links to Homepage)
- Center: **Menu** · **Catering** · **About KORA** · **Track Order** · **Contact**
- Right: **WhatsApp Quick Chat** (icon/link) · **Cart Drawer Trigger** (with live item count badge) · **Order Now** (Primary CTA button)

**Mobile Navigation (`390px`):**
- Compact top bar: **Menu Drawer (Hamburger)** · **KORA Wordmark** · **Cart Badge**
- Sticky bottom bar on Menu/Checkout flows showing live cart subtotal and **View Cart / Checkout** action.

### B. Administrative Dashboard (Protected Route)
**Left Sidebar Navigation (Desktop) / Slide-over Drawer (Mobile):**
- **Overview** (KPIs: Total Orders, Pending, Completed, Simulated Revenue, Outstanding Balances, Catering Enquiries)
- **Orders** (Queue, status filters, order detail & status progression)
- **Menu Management** (Dishes, categories, portions/variants, add-ons, availability toggles)
- **Catering Enquiries** (Enquiry pipeline, internal notes, quotation builder)
- **Content** (Featured meals, testimonials, contact & hours)
- **Settings** (Delivery fees, minimum order, 50% deposit configuration, WhatsApp number)

---

## 4. Reusable UI Component Approach

Customer and administrative interfaces share the exact same colour, typography, and shape tokens from `DESIGN.md`, while adapting **density and hierarchy** to each user's goal:

| Component | Customer Storefront Priority | Admin Dashboard Priority |
| :--- | :--- | :--- |
| **Buttons** | Expressive primary (`Deep Forest Green`) & secondary (`Warm Terracotta`) CTAs with generous `44px+` touch targets. | Compact operational actions (`Confirm Order`, `Prepare Quote`, `Archive`) with clear destructive confirmations. |
| **Cards** | Editorial **Food Cards** (4:3 photo, title, short description, `₦` starting price, portion tag, quick `+ Add` button) and **Catering Package Cards**. | **KPI Summary Cards** with tabular figures, trend indicators, and high-contrast borders. |
| **Inputs & Selectors** | Pill-shaped **Category Filter Chips**, **Portion/Add-on Radio Cards**, and streamlined single-column **Checkout Inputs**. | Search bars, multi-status dropdown filters, and structured **Quotation / Dish Editor Forms**. |
| **Status Indicators** | Reassuring customer-facing progress trackers (`Pending` → `Confirmed` → `Preparing` → `Out for Delivery` → `Delivered`). | Scannable pill badges pairing colour, icon, and label for Order, Payment (`Unpaid`, `Partially Paid`, `Paid`), and Enquiry states. |
| **Tables & Modals** | Clean **Order Summary Breakdown** (Subtotal, Delivery Fee, 50% Deposit Due, Balance) and **Food Detail Modal**. | Dense, sortable **Data Tables** with row actions and slide-over **Order / Enquiry Detail Drawers**. |

---

## 5. Desktop & Mobile Layout Conventions

- **Break the Grid:** Avoid making every section an identical 3- or 4-column card row. Alternate between:
  1. **Asymmetrical Split Hero** (Editorial headline + dual CTAs on Soft Cream beside a full-bleed food composition).
  2. **Curated Signature Showcase** (2x2 or featured-left + stacked-right layout for *KORA Signature Bowl*, *The Heritage Plate*, *Coastal Delight*, *The African Table*).
  3. **Horizontal Category & Menu Grid** (Filterable 3-column grid on desktop, 1-column or compact 2-column on mobile).
  4. **Editorial Band** (Deep Forest Green `#243B30` band with Soft Cream typography for Catering Preview & Brand Story).
- **Mobile-First Rules:** Minimum `16px` body text on inputs (prevents iOS zoom), `44px` minimum tap targets, collapsible order summaries at checkout, and horizontal scrollable category pills.

---

## 6. Staged Screen Roadmap

Following this foundation, screens will be designed and built in planned stages:
1. **Stage 1 — Core Discovery & Ordering:** Homepage (Desktop & Mobile), Menu & Category Browse, Food Details Modal/View.
2. **Stage 2 — Cart, Checkout & Tracking:** Slide-over Cart Drawer, Checkout (Delivery/Pickup + Simulated Full/50% Deposit/Pay-on-Delivery), Order Confirmation & Status Lookup.
3. **Stage 3 — Catering & Brand:** Catering Services & Packages, Catering Enquiry Form, About KORA & Contact.
4. **Stage 4 — Admin Operations:** Admin Overview, Orders Management, Menu & Portion Manager, Catering Enquiries & Quotation Builder, Settings.
