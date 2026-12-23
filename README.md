# CareSync — Next-Gen Telehealth & Specialist Care Booking Platform (Client)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)

CareSync is a full-stack telehealth and specialist care booking platform for Bangladesh. Patients discover verified specialists, compare fees and ratings, book in-person or online consultation slots, pay securely, and manage prescriptions and invoices from a personal dashboard. Doctors (operators) manage their chamber schedule and patient queue, while administrators verify specialists, manage users, departments and support tickets.

This repository contains the **Next.js client**. The Express/MongoDB API lives in the companion server repository.

- **Live app:** https://caresync-health-six.vercel.app
- **API base URL:** https://caresync-api-liard.vercel.app/api
- **Client repository:** https://github.com/mdsafat980-byte/caresync-client
- **Server repository:** https://github.com/mdsafat980-byte/caresync-server
- **API health check:** https://caresync-api-liard.vercel.app/api/health

> **Deployment status:** live on Vercel. The Next.js client is deployed at **https://caresync-health-six.vercel.app** with `NEXT_PUBLIC_API_URL=https://caresync-api-liard.vercel.app/api`, and the Express API runs as a Vercel serverless function backed by MongoDB Atlas (seeded demo data). The live AI Health Assistant is powered by Google Gemini (`gemini-3.5-flash-lite`); payments use the built-in demo gateway because SSLCommerz sandbox keys are not set there. Run both apps locally using the steps below for local development.

## Test Credentials

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@caresync.com` | `Admin@1234` |
| Doctor / Operator (demo specialist) | `doctor@caresync.com` | `Doctor@1234` |
| Patient | `patient@caresync.com` | `Patient@1234` |

The login page has one-tap **demo credential cards** that fill these details for you. All seeded specialists use `Doctor@1234`; all seeded patients use `Patient@1234`.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack, React 19) |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS v4, custom semantic design tokens, glass surfaces, mesh gradients |
| Animation | `motion` (Motion for React) — hero, scroll reveals, counters, staggered cards |
| Charts | Recharts 3 (revenue area, volume bars, status donut, specialty bars, weekly bars) |
| Icons | Lucide React |
| Notifications | Sonner toasts — no `alert()`, `confirm()` or `prompt()` anywhere |
| Theme | `next-themes` — light / dark / system toggle, persisted |
| PDF | jsPDF — downloadable payment invoices |
| Auth | JWT stored in `localStorage` (`caresync_token`), role guards via `RequireAuth`, optional Google Identity Services |

## Getting Started

### Prerequisites

- Node.js 20+
- The CareSync API running (see the server repo). Without a `.env` file it starts with an in-memory MongoDB, auto-seeded demo data, demo payments and a built-in AI triage engine.

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
NEXT_PUBLIC_IMGBB_API_KEY=
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the Express API, including `/api` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | No | Enables the Google Identity Services button. When empty, the button shows a toast explaining how to enable it. |
| `NEXT_PUBLIC_IMGBB_API_KEY` | No | Enables direct ImgBB photo uploads on the profile page. When empty, a validated image-URL field is shown instead. |

### 3. Run the app

> **Windows note:** if the project folder path contains an em dash (`—`), `npm run dev` / `npm run build` can fail inside the `.cmd` shim. Run the Next binary directly from the `client/` folder:

```bash
node node_modules/next/dist/bin/next dev      # development server on http://localhost:3000
node node_modules/next/dist/bin/next build    # production build
node node_modules/next/dist/bin/next start    # serve the production build
```

On paths without special characters, `npm run dev` and `npm run build` work as usual.

## Pages & Routes

| Route | Access | Highlights |
| --- | --- | --- |
| `/` | Public | Animated hero with live specialist search, featured specialists, departments, 4-step care workflow, animated trust metrics, testimonial slider, AI CTA |
| `/specialists` | Public | Search, filters (department, city, fee range, rating, sort), pagination, wishlist hearts |
| `/specialists/[id]` | Public | Full specialist profile, reviews, available slot picker, booking form → payment init |
| `/clinics` | Public | Clinics & departments directory with conditions and specialist counts |
| `/how-it-works` | Public | Patient journey, payment & refund guide, FAQs |
| `/about` | Public | Mission, clinical standards, team, partner centres |
| `/contact` | Public | Ticket form, hotlines, support channels, map, ticket reference |
| `/ai-assistant` | Public | Gemini-powered (or built-in) health triage chat with urgency badges, recommended department, suggested specialists and medical disclaimers |
| `/login`, `/register` | Guest | Email/password, demo quick-fill cards, Google sign-in, patient/operator registration with live password rules |
| `/profile` | Any role | Personal info, ImgBB photo upload, specialist profile & verification re-submission (operators), password change |
| `/specialists/[id]` → `/payment/...` | Patient | Booking creates an appointment then starts SSLCommerz sandbox or the built-in demo checkout |
| `/payment/demo/[id]` | Patient | Demo checkout (card / bKash / Nagad) with pay, simulate failure and cancel paths |
| `/payment/success`, `/payment/fail`, `/payment/cancel` | Patient | Payment result screens with receipt, reconciliation notice and PDF invoice |
| `/dashboard/patient` | `user` | Appointments (upcoming/completed/cancelled), pay now, cancel, prescriptions, notes, reviews, payment history, invoices, saved specialists |
| `/dashboard/operator` | `operator` | Analytics dashboard with charts, slot manager (create/edit/delete with collision errors), patient queue, status flow, consultation notes, digital prescriptions |
| `/dashboard/admin` | `admin` | Platform overview, specialist verification queue, users, appointments, transactions, departments CRUD, support tickets |
| `/dashboard` | Any role | Redirects to the role dashboard |

## Key Features

- **Role-based routing** — `RequireAuth` guards every private route by role and redirects to `/login?redirect=...` when unauthenticated; API 401/403 responses are handled cleanly.
- **Booking flow** — choose a date and available slot, describe symptoms, confirm booking, pay immediately. Slot collisions and double booking are rejected by the API with clear toasts and the UI refreshes the slot list.
- **Payments** — SSLCommerz sandbox redirect when configured; otherwise a realistic in-app demo checkout lets you exercise success, failure and cancel outcomes. Every transaction is stored and visible in payment history and admin transaction audit.
- **PDF invoices** — jsPDF-generated invoice with clinic header, booking and transaction references, patient and specialist details and amount.
- **Wishlist** — heart any specialist; saved specialists appear on the patient dashboard.
- **Analytics** — operator earnings/volume/ratings and platform-wide admin dashboards rendered with Recharts from MongoDB aggregation pipelines.
- **AI Health Assistant** — structured triage response with urgency level, recommended department, next step and up to 3 matching specialists for one-tap booking, always with a disclaimer and emergency guidance.
- **Accessibility & polish** — keyboard-dismissible modals, focus rings, `aria-label`s, reduced-motion-safe transitions, skeleton loaders, empty states, 404 page.
- **Zero lorem ipsum** — every heading, paragraph, FAQ, testimonial and policy is real, CareSync-specific copy.

## Technical Challenges Addressed

1. **Operator analytics with MongoDB aggregation** — the operator dashboard consumes `$match → $group → $project` pipelines (monthly revenue/volume/ratings, weekly trend, status breakdown, recent reviews) rendered as interactive charts.
2. **Slot collision & double-booking prevention** — the slot manager surfaces server-side `409` collision errors; the booking page only offers available slots and handles race-condition rejections gracefully.
3. **Centralized JWT authentication & role-based authorization** — auth context, `RequireAuth` role guards on the client and verified JWT middleware with role checks on the API (`401` unauthenticated / `403` forbidden).
4. **Compound doctor search with sort & pagination** — `/specialists` drives search, department/city/fee/rating filters, sorting and pagination entirely through query parameters backed by indexed MongoDB queries with `.skip()`/`.limit()`.

## Project Structure

```
client/
├── src/
│   ├── app/                     # App Router pages (public, auth, payment, dashboard)
│   ├── components/
│   │   ├── auth/                # Google button, auth aside, RequireAuth guard
│   │   ├── dashboard/           # Recharts wrappers and shared dashboard UI
│   │   ├── home/                # Hero, featured specialists, departments, workflow, trust, AI CTA
│   │   ├── layout/              # Navbar and footer
│   │   └── payment/             # Shared payment result screen
│   ├── context/                 # Auth and wishlist providers
│   └── lib/                     # API client, types, utilities, content, PDF invoice
├── public/
├── .env.example
└── next.config.ts
```

## Related Repository

- **Server (Express 5 + MongoDB):** https://github.com/caresync/caresync-server — full API reference, database schema, environment variables and Render deployment blueprint.
