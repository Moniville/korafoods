---
name: "KORA Hospitality System"
description: "Warm, contemporary African editorial design system for KORA's restaurant ordering, catering, and operations platform."
---

## Overview

KORA is a contemporary African restaurant and catering brand based in Port Harcourt, Nigeria. Built around the tagline *"A taste of Africa. A place for everyone"* and supporting message *"Good food brings us together,"* the digital experience balances warm, editorial hospitality with effortless commercial usability.

- **Target Audience:** Everyday diners ordering Nigerian and African meals for themselves or groups; corporate planners and event organisers booking catering for offices, weddings, and celebrations; and KORA administrators managing daily operations.
- **Brand Personality:** Warm and welcoming, contemporary, culturally expressive, accessible and inclusive, quality-conscious, and professional without feeling intimidating or exclusively fine-dining.
- **Design Style:** **Editorial Minimalism meets Warm Tactile Hospitality.** Generous soft-cream breathing room, expressive serif headlines, crisp sans-serif interface controls, and rich, natural food photography framed by subtle tonal layering rather than heavy shadows or dark-mode clichés.

## Colors

The palette is anchored by KORA's five approved brand colours: **Deep Forest Green** (`#243B30`), **Warm Terracotta** (`#D18B50`), **Soft Cream** (`#F3EBDD`), **Charcoal** (`#292722`), and **Muted Gold** (`#B9A16A`).

- **Brand Ground & Ink:** Soft Cream (`#F3EBDD`) serves as the primary page canvas, paired with Charcoal (`#292722`) for high-legibility body copy and headings. Pure white (`#FFFFFF`) is reserved for elevated food cards, checkout summaries, and admin data tables so content lifts gently off the cream ground.
- **Primary & Secondary Actions:** Deep Forest Green (`#243B30`) anchors primary calls to action (such as *Explore Menu* and *Place Order*). Warm Terracotta (`#D18B50`) and its accessible container/text tones highlight catering services, featured badges, and warm hospitality accents. Muted Gold (`#B9A16A`) is used sparingly for subtle dividers, heritage tags, and celebratory accents.
- **Operational Statuses:** Order lifecycle, payment states, and catering enquiry stages pair distinct tonal containers with clear text labels and icons—never relying on colour alone.

```yaml
colors:
  deep-forest-green: "#243B30"
  warm-terracotta: "#D18B50"
  soft-cream: "#F3EBDD"
  charcoal: "#292722"
  muted-gold: "#B9A16A"
  on-warm-terracotta: "#2F1500"
  on-muted-gold: "#251A00"
  success: "#1E352A"
  on-success: "#FFFFFF"
  success-container: "#CEE9D9"
  on-success-container: "#082016"
  warning: "#8A501A"
  on-warning: "#FFFFFF"
  warning-container: "#FFEDE3"
  on-warning-container: "#2F1500"
  primary: "#243B30"
  on-primary: "#F3EBDD"
  primary-container: "#CEE9D9"
  on-primary-container: "#082016"
  secondary: "#8A501A"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFEDE3"
  on-secondary-container: "#2F1500"
  tertiary: "#705C2C"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#FBE0A3"
  on-tertiary-container: "#251A00"
  surface: "#F3EBDD"
  surface-dim: "#E7E2DA"
  surface-bright: "#FFFBFF"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F8F0E2"
  surface-container: "#E9E2D4"
  surface-container-high: "#E7E2DA"
  surface-container-highest: "#CDC6B8"
  on-surface: "#292722"
  on-surface-variant: "#494641"
  outline: "#7A7770"
  outline-variant: "#CBC6BE"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD5"
  on-error-container: "#410002"
```

## Typography

KORA uses a three-role typographic hierarchy that pairs editorial warmth with everyday digital clarity:

- **Headline (`Faustina`):** A contemporary Scotch serif with generous proportions and subtle warmth, used for hero statements, section titles, dish names on detail pages, and editorial storytelling.
- **Body & UI (`Poppins`):** A clean, open-aperture geometric sans-serif used for menu descriptions, navigation, buttons, form labels, checkout flows, and the administrative dashboard.
- **Mono (`Red Hat Mono`):** A crisp monospace companion used with `tabular-nums` for Nigerian Naira (`₦`) pricing, order references (`KORA-2026-XXXX`), guest counts, and admin financial tables.

```yaml
typography:
  display-lg:
    fontFamily: "Faustina"
    fontSize: 52px
    fontWeight: 600
    lineHeight: 58px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Faustina"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  display-md:
    fontFamily: "Faustina"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 46px
    letterSpacing: -0.25px
  display-md-mobile:
    fontFamily: "Faustina"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Faustina"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Faustina"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

KORA uses a **Mobile-First Fluid Grid** that scales to a **12-Column Centered Container (`max-width: 1280px`)** on desktop for the public website, and a **Full-Width Operational Workspace** (fixed `240px` left sidebar + fluid main canvas) for the administrative dashboard.

- **Breakpoints:**
  - `390px` (Mobile): Single-column flow, `16px` horizontal page margins, `16px` gutters, sticky bottom action bars for cart and checkout.
  - `768px` (Tablet): 8-column grid, `24px` page margins, 2-column food grids, collapsible admin sidebar drawer.
  - `1280px+` (Desktop): 12-column grid, `48px` page margins, asymmetrical editorial hero & catering splits, 3-column menu grids, persistent admin sidebar.
- **Density:** Public pages use generous vertical rhythm (`48px`–`64px` section spacing) to let food photography breathe. Admin tables and order queues support a tighter operational rhythm (`12px`–`16px` cell padding) for rapid scanning.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 56px
  page-margin: 24px
```

## Elevation & Depth

KORA relies on **Tonal Layering and Crisp Low-Contrast Outlines** rather than heavy drop shadows.

- **Tonal Hierarchy:** The Soft Cream (`#F3EBDD`) canvas sits at the base. Interactive cards, checkout drawers, and admin panels sit on Pure White (`#FFFFFF`) or Light Cream (`#F8F0E2`) with a subtle `1px solid` border in `outline-variant` (`#CBC6BE`).
- **Ambient Lift:** Only floating overlays—such as the slide-over Cart Drawer, Food Detail Modal, and Dropdown Menus—use a soft, warm-tinted ambient shadow (`0 12px 32px -8px rgba(41, 39, 34, 0.12)`).

## Shapes

The shape language balances **structured editorial framing** with **approachable hospitality**.

- **Cards & Containers:** `12px` (`md`) for food cards, catering package cards, and admin panels; `16px` (`lg`) for modals and featured hero image frames.
- **Buttons & Interactive Controls:** `8px` (`DEFAULT`) for standard rectangular buttons and form inputs to keep forms crisp and scannable; `9999px` (`full`) for category filter pills, status badges, and cart quantity steppers.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is **calm, tactile, and purposeful**—never flashy or distracting from the food.

- **What Moves:** Button hover/active states, category pill transitions, cart drawer slide-overs, and subtle image scale (`1.03x`) on food card hover.
- **Restraint:** No looping background animations, no parallax scroll-jacking, and full respect for `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Warm, hospitable, clear, and culturally grounded. Write as a proud, welcoming host in Port Harcourt—never stiff, overly formal, or clichéd.
- **Capitalisation:** Sentence case for all UI buttons, form labels, navigation links, and body copy. Title Case is reserved for dish names (*KORA Signature Jollof*, *The Heritage Plate*) and catering tier names (*Corporate Catering*, *Celebration Catering*).
- **Currency & Formatting:** All prices display in Nigerian Naira (`₦`) with comma-separated thousands and no unnecessary decimals for whole Naira amounts (e.g., `₦6,500`, `₦18,000`), rendered in `tabular-nums`.
- **Action Labels:** Use specific, outcome-oriented verbs (*Explore Menu*, *Add to Cart*, *Book Catering*, *Track Order*, *Confirm Quotation*).
- **Simulated Prototype Transparency:** Checkout and payment screens clearly indicate that transactions are simulated for demonstration, never requesting real card numbers, PINs, or bank credentials.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
