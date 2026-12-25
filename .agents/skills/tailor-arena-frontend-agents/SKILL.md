---
name: tailor-arena-frontend-agents
description: >-
  Parallel frontend development agent architecture for Tailor Arena, mirroring
  the Unit/Integration/E2E testing split. Assigns dedicated sub-agents to Core &
  Auth/Onboarding, Tailor Portal, and Customer/Admin Portals for fast, low-quota
  end-to-end delivery.
---

# Tailor Arena — Frontend Development Agents Skill

## 1. Parallel Sub-Agent Allocation (Low-Quota, Zero Overlap)
Just like the QA split (Unit / Integration / E2E), frontend work is always partitioned into **3 non-overlapping sub-agents** running in parallel:

| Agent | Exclusive Scope | Responsibility |
| --- | --- | --- |
| **Frontend Agent 1 — Core, Auth & Onboarding** | `src/components/**`, `src/lib/**`, `src/context/**`, `src/styles.css`, `index.tsx`, `login.tsx`, `signup.tsx`, `customer-signup.tsx`, `forgot-password.tsx`, `onboarding.*.tsx` | Design tokens, responsive shell, TopBar/Sidebar search, SSR safety, Auth flows, Onboarding 4-step wizard, zero Mojibake |
| **Frontend Agent 2 — Tailor Portal** | `dashboard.tsx`, `orders.tsx`, `order.$id.tsx`, `catalog.tsx`, `portfolio.tsx`, `appointments.tsx`, `availability.tsx`, `billing.tsx`, `wallet.tsx`, `reports.tsx`, `measurements.tsx`, `customers.tsx`, `chat.tsx`, `history.tsx`, `notifications.tsx`, `settings.tsx`, `tailor.verification.tsx` | Full tailor order lifecycle, slot/availability, invoices, wallet/withdrawals, reports, chat, measurements, settings |
| **Frontend Agent 3 — Customer & Admin Portals** | `customer.tsx`, `customer.*.tsx`, `admin.tsx`, `admin.*.tsx` | Customer discovery/booking/slots/payment/chat/measurements/saved/catalog & Admin dashboard/verifications/change-requests/payments/revenue/users/settings |

## 2. Design & Quality Gate (Required for Every Route)
- **Atelier Suite aesthetic**: Navy (`bg-gradient-navy`, `text-navy`), Gold (`border-gold/40`, `bg-gradient-gold`, `text-gold`), Cream (`bg-cream`), Mocha (`text-mocha`), `Fraunces` display + `Plus Jakarta Sans` body, `shadow-luxe`, `rounded-2xl/3xl`.
- **Contrast**: Never place `text-navy` on `bg-gradient-navy` — always use `text-cream` / `text-white`.
- **API & Media**: Use `@/lib/api` (`api`, `apiUrl()`, `assetUrl()`). Never hardcode `http://localhost:5000` or double-prefix `/api/...`.
- **Shared Formatters & Components**: Always import `formatInr`, `formatDate`, `formatTime`, `formatRelativeTime`, `BOOKING_STATUS_LABEL`, `BOOKING_STATUS_TINT`, `PRIORITY_TINT`, and `normalizeBookingStatus` from `@/lib/format`, and `StatCard`, `LoadingState`, `ErrorState`, `EmptyState`, and `StatusBadge` from `@/components/common/*`. Never re-declare local `Stat`/`Kpi` cards, `formatInr`, `formatTime`, or `statusTint` maps inside routes.
- **Resilience & Accessibility**: Every async route must use `LoadingState`, `EmptyState`, and `ErrorState` (with retry) — never hang or crash on API failure. Add `aria-label` on icon-only buttons, `alt` on images (`loading="lazy" decoding="async"` on non-hero images), keyboard handlers on clickable containers, and keep a single font-loading path.
- **No dead controls**: Every visible button, link, tab, and search input must have a real handler.
- **No Mojibake**: Always write files as UTF-8 via `edit_file` / `write_file`.

## 3. Keeping Sheet IDs & Test Metadata Private
- Store Google Sheet IDs strictly inside gitignored root `.env` (`TA_SHEET_TAILOR_ID`, `TA_SHEET_CUSTOMER_ID`, `TA_SHEET_ADMIN_ID`, `TA_SHEET_SECURITY_ID`).
- Never commit spreadsheet IDs, credentials, or test passwords to Git.

## 4. Verification Gate (Run After All 3 Agents Finish)
1. `cd frontend && npm run test:unit` → all pass
2. `cd frontend && npx tsc --noEmit` → 0 errors
3. `cd frontend && npm run build` → 0 errors
4. `cd frontend && npm run test:e2e` (or `npx playwright test tests/e2e --project=chromium`) → all pass
