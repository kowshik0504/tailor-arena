---
name: tailor-arena-refactor
description: >-
  Refactoring, deduplication, dead-code removal, and dependency pruning rules
  for Tailor Arena. Use when cleaning up backend/frontend code, extracting
  shared utilities or UI components, or verifying zero regressions after edits.
---

# Tailor Arena — Refactor & Deduplication Skill

## 1. Shared Backend Utility Rules (`backend/utils/`)
Never duplicate constants, Nodemailer setup, or booking authorization checks inside controllers:
- **`utils/constants.js`**: Single source of truth for `DEFAULT_SLOTS`, `DEFAULT_COMMISSION_RATE` (`0.07`), `DEFAULT_REGISTRATION_FEE` (`199`), and `INACTIVE_SLOT_STATUSES` (`['cancelled', 'completed', 'handed_over']`).
- **`utils/mailer.js`**: Singleton Nodemailer transporter, safe `logoPath` resolution (checks `frontend/public/logo.jpeg` and falls back cleanly without crashing on Render), and shared HTML email shell. Never call `nodemailer.createTransport(...)` inline in controllers.
- **`utils/bookingAuth.js`**: Use `loadTailorOwnedBooking(bookingId, userId, res)` and `ensureBookingParticipant(booking, user, res)` instead of repeating tailor profile lookup and ownership guards across `bookingController.js` or `paymentController.js`.

## 2. Shared Frontend Utility & UI Rules (`frontend/src/`)
Never re-declare formatting helpers, status tint maps, or KPI stat cards inside route files:
- **`lib/format.ts`**: Always import `formatInr`, `formatDate`, `formatTime`, `formatRelativeTime`, `BOOKING_STATUS_LABEL`, `BOOKING_STATUS_TINT`, `PRIORITY_TINT`, and `normalizeBookingStatus` instead of writing inline `Intl.NumberFormat` / date / status maps.
- **`components/common/`**:
  - `StatCard.tsx` — shared KPI/stat card (replaces local `Stat` / `Kpi` components).
  - `AsyncState.tsx` — shared `LoadingState`, `ErrorState` (with Retry action), and `EmptyState` matching the *Atelier Suite* theme.
  - `StatusBadge.tsx` — status pill powered by `BOOKING_STATUS_TINT` and `BOOKING_STATUS_LABEL`.

## 3. Dead-Code & Dependency Pruning Checklist
1. Search the full codebase (`rg` / `Select-String`) across `src/` and `tests/` before deleting any component, helper, route, or asset — confirm **0 references**.
2. Keep `package.json` clean: remove unreferenced template/UI packages, and ensure test/build dependencies imported in configs or specs (such as `@playwright/test` and `dotenv` in `frontend/package.json` `devDependencies`) are explicitly declared.
3. Scrub unused imports, dead variables, commented-out blocks, and leftover template tags (`@Lovable`, `SectionShell`, unused ESM/scratch scripts).
4. Enforce `no-unused-vars` / TypeScript strict checks so dead imports do not creep back in.

## 4. Mandatory Post-Refactor Crash Gates
Run every check after refactoring before declaring done:
1. **Backend syntax**: `node --check` on every `.js` file in `backend/`.
2. **Backend tests**: `cd backend && npm test` (unit + integration).
3. **Frontend unit tests**: `cd frontend && npm run test:unit`.
4. **TypeScript**: `cd frontend && npx tsc --noEmit` (0 errors).
5. **Production build**: `cd frontend && npm run build` (0 errors; also verify with `VERCEL=1` when testing Nitro output).
6. **Playwright E2E**: `cd frontend && npx playwright test tests/e2e --project=chromium` (0 failures, 0 console/page errors).
