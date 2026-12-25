<div align="center">

# Tailor Arena — Atelier Suite

**A full-stack luxury tailoring marketplace connecting customers, independent tailors, boutiques, and platform administrators.**

[![Frontend](https://img.shields.io/badge/Frontend-Vercel-000000?style=for-the-badge&logo=vercel)](https://tailor-arena.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render&logoColor=000)](https://render.com)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev)
[![TanStack Start](https://img.shields.io/badge/TanStack_Start-SSR-FF4154?style=for-the-badge)](https://tanstack.com/start)
[![Node & Express](https://img.shields.io/badge/Express-4.21-000000?style=for-the-badge&logo=express)](https://expressjs.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=fff)](https://www.mongodb.com/atlas)
[![Playwright](https://img.shields.io/badge/Tests-130%2B_Passing-2EAD33?style=for-the-badge&logo=playwright)](https://playwright.dev)

*Precision · Style · Stitching*

</div>

---

## Live Demo

- **Frontend (Vercel):** [https://tailor-arena.vercel.app/](https://tailor-arena.vercel.app/)
- **Backend API (Render):** Configure `VITE_API_URL` to your deployed Render service (`GET /api/health`)

---

## Key Features by Role

### Customer Portal (`/customer`)
- **Discover Ateliers:** Search and filter tailors by work type, service, style, and location.
- **Dynamic Slot Booking:** Real-time booked-slot locking (`GET /api/bookings/slots`) so double-booking is prevented.
- **Saved Measurements & Favorites:** Full CRUD for reusable measurement profiles and saved tailors.
- **Payments & Orders:** Online / cash-on-delivery booking flows, order tracking timeline, cancel confirmation, and downloadable PDF invoices.
- **Tailor Chat Assistant:** Direct messaging with tailors plus AI-assisted tailoring Q&A with graceful fallback.
- **Personal Catalog & Appointments:** Browse portfolio designs across ateliers and manage upcoming fittings.

### Tailor Portal (`/dashboard`)
- **Atelier Dashboard & Kanban Orders:** Manage orders from `pending` → `confirmed` → `in-progress` → `completed` → `handed_over`, plus `hold` / `delayed` / `cancelled`.
- **Availability & Rates:** Pause/resume orders, manage stitching rates, addons, and schedules.
- **Portfolio & Design Catalog:** Showcase completed works, featured designs, and track customer design views.
- **Wallet, Billing & Invoices:** Live earnings ledger, 7% dynamic platform commission math, payout withdrawal requests, and PDF invoice downloads.
- **Analytics & Reports:** Revenue charts and garment popularity powered by real MongoDB bookings (`Recharts`).
- **4-Step Onboarding & Verification:** Document upload (`govtId`, photos) and resubmission workflow.

### Admin Portal (`/admin`)
- **Platform Dashboard & System Health:** Live DB latency, uptime, memory, pending verifications, and alert queue.
- **Tailor Verification & Change Requests:** Review KYC documents, approve/reject/request changes with inline feedback, and approve profile/rate updates.
- **Payments & Withdrawals:** Track platform commission revenue and safely approve/reject withdrawal requests (with idempotent refund protection).
- **Directories & Settings:** Manage Users, Tailors, Customers, Orders, Revenue Analytics, and persistent `PlatformSetting` config (commission rate, activation fee, maintenance mode).

---

## Architecture

```mermaid
flowchart LR
  U[Browser / Mobile] --> V["Vercel (TanStack Start + Nitro SSR)<br/>frontend/"]
  V -->|"VITE_API_URL (HTTPS)"| R["Render Web Service (Express API)<br/>backend/"]
  R --> DB[("MongoDB Atlas<br/>Mongoose + Indexes")]
  R --> PAY["Razorpay / PhonePe"]
  R --> MAIL["Nodemailer SMTP"]
```

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, TanStack Start + Nitro, TanStack Router, TanStack Query, Tailwind CSS v4, Radix UI, Lucide Icons, Recharts, Framer Motion |
| **Backend** | Node.js (>=20), Express 4, Mongoose 8, JWT + bcryptjs, Multer, Nodemailer, PDFKit, Razorpay |
| **Database** | MongoDB Atlas with compound indexes on `TailorProfile`, `Booking`, `Chat`, `User`, and `AdminAlert` |
| **Testing & CI** | Node built-in `node --test` (Unit & Integration), Playwright (Chromium E2E), GitHub Actions (`.github/workflows/playwright.yml`) |
| **Hosting** | Vercel (frontend) · Render (backend via `render.yaml`) |

---

## Project Structure

```text
tailor-arena/
├── .github/workflows/playwright.yml   # Backend + Frontend CI pipeline
├── .agents/skills/                    # Project architecture, QA, refactor & release SKILL.md guides
├── backend/
│   ├── config/db.js                   # MongoDB connection with DNS fallback
│   ├── controllers/                   # Route handlers (auth, tailor, booking, payment, admin, chat)
│   ├── middleware/                    # JWT protect, roleCheck, Multer upload validation
│   ├── models/                        # User, TailorProfile, Booking, Chat, AdminAlert, PlatformSetting
│   ├── routes/                        # Express API routers
│   ├── scripts/seedTestUsers.js       # Idempotent test account seeder (reads from .env)
│   ├── tests/{unit,integration}/      # Automated Node test suites
│   ├── utils/                         # Shared constants, mailer, bookingAuth, pdfGenerator
│   └── server.js                      # Express bootstrap, CORS, /api/health, error handling
├── frontend/
│   ├── src/components/common/         # Reusable StatCard, AsyncState, StatusBadge
│   ├── src/lib/                       # api.ts (VITE_API_URL + assetUrl), format.ts, auth.ts, role.ts
│   ├── src/routes/                    # File-based TanStack Router pages (Tailor, Customer, Admin, Auth)
│   ├── tests/{unit,e2e}/              # Unit helpers + Playwright E2E specs
│   └── vercel.json                    # Vercel framework preset
├── render.yaml                        # Render free-tier Blueprint
└── .env.example                       # Template (secrets never committed)
```

---

## Quick Start (Local Development)

### 1. Clone & Install
```bash
git clone https://github.com/kowshik0504/tailor-arena.git
cd tailor-arena
npm run install:all
```

### 2. Configure Environment Variables
Copy the `.env.example` templates and fill in your credentials (never commit real `.env` files):
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 3. Seed Test Accounts (Optional)
Set `TEST_TAILOR_EMAIL`, `TEST_TAILOR_PASSWORD`, `TEST_CUSTOMER_EMAIL`, and `TEST_CUSTOMER_PASSWORD` in `backend/.env`, then run:
```bash
npm run seed:test --prefix backend
```

### 4. Run Both Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000` (`GET /api/health`)

---

## Testing Pyramid

| Layer | Command | Coverage |
| :--- | :--- | :--- |
| **Unit + Integration (Backend)** | `npm test --prefix backend` | Schema validation, slot math, commission, HMAC signatures, auth/role guards, shared utils |
| **Unit (Frontend)** | `npm run test:unit --prefix frontend` | URL/asset normalization, role routing, currency/date/status formatters |
| **E2E (Playwright Chromium)** | `npm run test:e2e --prefix frontend` | Auth redirects, discovery search, signup, mobile layout, tailor↔customer flows |
| **Typecheck & Build** | `npx tsc --noEmit && npm run build` | Zero TypeScript or SSR bundling errors |

View the Playwright HTML report anytime:
```bash
cd frontend && npx playwright show-report
```

---

## Deployment (Vercel + Render)

1. **Backend (Render):** Import this repository as a **Blueprint** — Render reads [`render.yaml`](render.yaml) (`plan: free`, `branch: dev`, `rootDir: backend`, health check `/api/health`). Ensure MongoDB Atlas cluster is **active** and Network Access allows `0.0.0.0/0`.
2. **Frontend (Vercel):** Import the repository with **Root Directory** `frontend` and **Framework Preset** `TanStack Start`, and set `VITE_API_URL` to your live Render URL.
3. **Post-Deploy:** Set `FRONTEND_URL` on Render to your live Vercel URL so CORS, email links, and payment redirects align.

---

## Security Practices
- `.env` files and local uploads are strictly gitignored; only `.env.example` templates are committed.
- Password hashing (`bcryptjs`), JWT verification, role-based access control (`roleCheck`), Razorpay HMAC-SHA256 & PhonePe `X-VERIFY` checksum validation, regex escaping (`escapeRegex`), and strict CORS origin allowlisting.
- **Branch policy:** New changes land on `dev` first before promoting to `main`.

---

<div align="center">
  <sub>Built with care by <strong>Kowshik</strong> · Tailor Arena © 2026</sub>
</div>
