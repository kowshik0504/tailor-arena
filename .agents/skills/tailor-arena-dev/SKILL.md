---
name: tailor-arena-dev
description: >-
  Complete end-to-end development, architecture, bug-fix, UI polish, testing, and
  Vercel + Render deployment blueprint for the Tailor Arena full-stack application.
  Use this skill when implementing, fixing, connecting, testing, or deploying any
  part of the Tailor Arena backend (Express/MongoDB) or frontend (TanStack Start/React).
---

# Tailor Arena — End-to-End Development Skill

## 1. Architecture & Tech Stack
- **Monorepo root**: `C:\Users\acer\Desktop\tailor`
- **Backend (`backend/`)**: Node.js + Express 4 + Mongoose 8 (MongoDB Atlas) + Multer + Nodemailer + PDFKit + Razorpay/PhonePe. Target host: **Render**.
- **Frontend (`frontend/`)**: React 19 + Vite 7 + TanStack Start + TanStack Router + TanStack Query + Tailwind CSS v4 + Radix UI + Lucide Icons + Recharts. Target host: **Vercel** (with `nitro/vite`).
- **Design System**: *Atelier Suite* aesthetic — Navy (`bg-gradient-navy`, `text-navy`), Gold (`border-gold/40`, `bg-gradient-gold`, `text-gold`), Cream (`bg-cream`, `bg-gradient-cream`), Mocha (`text-mocha`), rounded-2xl/3xl cards with `shadow-luxe`, `Fraunces` display font + `Plus Jakarta Sans` body font.

## 2. Encoding & Safety Rules
- **NEVER** use PowerShell `Get-Content` / `Set-Content` on UTF-8 source files — it corrupts emojis and symbols into Mojibake (`âœ…`, `â€”`, `â‚¹`, `Â·`). Always use `edit_file`, `write_file`, or Python with `encoding='utf-8'`.
- **NEVER** commit `.env`, API keys, passwords, or debug screenshots/scripts to Git.
- Always guard `window` / `sessionStorage` / `localStorage` for SSR compatibility in TanStack Start.
- All frontend API calls go through `@/lib/api` (`baseURL` = `${VITE_API_URL}/api` if set, else `/api`). Never hardcode `http://localhost:5000` or double-prefix `/api/...` on `api.get/post/put/delete`.
- All uploaded image/doc URLs and invoice URLs must use `assetUrl(path)` / `apiUrl(path)` helpers from `@/lib/api` so they resolve cleanly against `VITE_API_URL` in production and Vite proxy in dev.

## 3. Canonical Backend API & Schema Contracts

### Environment Variables
**Backend (Render)**:
`PORT`, `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, `BACKEND_URL`, `CORS_ALLOWED_ORIGINS` (optional comma-separated extra origins), `ADMIN_EMAIL` / `ADMIN_PASSWORD` (optional initial seed only), `EMAIL_USER`, `EMAIL_PASS`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX`, `PHONEPE_API_URL`, `PHONEPE_STATUS_URL`.
**Frontend (Vercel)**:
`VITE_API_URL` (Render backend origin, e.g. `https://tailor-arena-api.onrender.com`, no trailing slash), `VITE_GCP_API_KEY` (optional, for AI chat).

### Key Data Models (Mongoose)
- **User (`models/User.js`)**: `name`, `email`, `password`, `role` (`customer|tailor|admin`), `phone`, `profilePic`, `location`, `preferences` (`emailNotifications`, `smsReminders`, `twoFactorAuth`, `whatsappUpdates`), `savedTailors` (`[ObjectId -> TailorProfile]`), `savedMeasurements` (`[{ label, type, notes, values, updatedAt }]`).
- **TailorProfile (`models/TailorProfile.js`)**: `user`, `shopId`, `shopName` (NEVER `businessName`), `workType` (`shop|home`), `phone`, `gstin`, `established`, `aadharNumber`, `aadharDocUrl`, `machinePhotoUrl`, `documents` (`govtId, passportPhoto, tailorPhoto, machinePhoto, shopPhoto`), `address`, `location`, `rates`, `addons`, `services`, `designs`, `completedWorks`, `availability`, `isPaused`, `isVerified`, `isAadharVerified`, `status` (`pending|approved|rejected|changes_requested`), `paid`, `paymentStatus`, `registrationFee` (`199`), `walletBalance`, `earnings`, `withdrawals` (`status` enum: `['pending', 'completed', 'failed', 'rejected']`), `pendingFields` (`shopName, address, phone, shopNumber, houseDetails, documentUrl, reason, rates, addons`).
- **Booking (`models/Booking.js`)**: `customer`, `tailor`, `orderId`, `date`, `timeSlot`, `dressType`, `notes`, `measurements`, `designImg`, `amount`, `baseAmountPaid` (default `0`, NEVER blindly `500`!), `paymentStatus` (`pending|paid|failed`), `paymentMethod`, `status` (`pending|acknowledged|confirmed|in-progress|delayed|hold|completed|handed_over|cancelled`).
- **PlatformSetting (`models/PlatformSetting.js`)**: singleton platform config (`platformName`, `commissionRate`, `registrationFee`, `supportEmail`, `maintenanceMode`, `autoApproveVerified`).
- **MongoDB Indexes (`backend/models/*.js`)**:
  - `TailorProfile`: `{ user: 1 }`, `{ status: 1 }`, `{ paid: 1, isVerified: 1 }`
  - `Booking`: `{ tailor: 1, date: 1, status: 1 }`, `{ customer: 1, createdAt: -1 }`, `{ tailor: 1, status: 1, createdAt: -1 }`
  - `Chat`: `{ customer: 1, tailor: 1 }` (unique), `{ tailor: 1, updatedAt: -1 }`
  - `User`: `{ role: 1 }`; `AdminAlert`: `{ status: 1, createdAt: -1 }`

### Shared Backend Utilities & Security Rules
- **Shared utilities (`backend/utils/`)**: Use `constants.js` (`DEFAULT_SLOTS`, `DEFAULT_COMMISSION_RATE`, `DEFAULT_REGISTRATION_FEE`, `INACTIVE_SLOT_STATUSES`), `mailer.js` (singleton transporter, safe logo path, shared HTML shell), and `bookingAuth.js` (`loadTailorOwnedBooking`, `ensureBookingParticipant`).
- **Server boot & CORS (`server.js` & `config/db.js`)**: Validate `MONGO_URI` and `JWT_SECRET` before boot; `await connectDB()` before `app.listen(PORT)`; restrict CORS to `process.env.FRONTEND_URL`, localhost dev origins, and optional `CORS_ALLOWED_ORIGINS` allowlist (never a wildcard `*.vercel.app` regex); mount global Express error middleware, `unhandledRejection`, and graceful `SIGTERM`; seed admin credentials only when creating a new admin user.
- **Security & accounting integrity**: Read `PlatformSetting.commissionRate` dynamically in both checkout (`paymentController.js`) and `adminPayments.js` (never hardcode `0.8`); enforce ownership checks on all payment routes and verify PhonePe `X-VERIFY` checksum in callbacks; escape search regex (`adminController.js`) to prevent ReDoS; allowlist fields in `updateSettings`; derive chat `from` from `req.user.role` (never `req.body.from`); reject unknown upload fieldnames and sanitize filenames in `middleware/upload.js`; never write local `registered_tailors.json`.

### Backend Fixes & Endpoints Required
1. **Fix crashes & bugs**:
   - Remove duplicate `sendDelayEmail` overwrite in `controllers/authController.js` (keep unified backward-compatible signature or separate names).
   - Fix `TailorProfile.js` `withdrawals[].status` enum to include `'rejected'`, and check `withdrawal.status === 'pending'` before refunding in `adminPayments.js`.
   - Fix `authController.js`: restrict `sendSignupOTP` from registering `role: 'admin'`; require verified reset OTP/flag in `resetPassword`.
   - Fix `paymentController.js`: replace hardcoded `http://localhost:5000` and `http://localhost:5173` with `process.env.BACKEND_URL` and `process.env.FRONTEND_URL`; guard `mock_order_` / `mock_reg_` auto-approval to non-production (`process.env.NODE_ENV !== 'production'`); guard undefined `razorpay_order_id`; make earnings credit idempotent.
   - Fix `bookingController.js`: add safe null checks for `booking.customer` / `profile`; fix `businessName` -> `shopName`; add `.populate('customer', 'name email phone')`; fix `baseAmountPaid` default to `0`; prevent double-counting `earnings` in `completeBooking`; add ownership checks on sensitive booking routes; return `availableSlots` + `bookedTimes` from `getAvailableSlots` using date-range query (start-of-day to end-of-day) so timezone mismatches never break slot locking.
   - Fix `tailorController.js`: validate `amount > 0 && Number.isFinite(amount)` in `depositToWallet` & `withdrawFromWallet`; fix `getDashboard` `isLocked` masking; parse `address` JSON in `registerTailor`; fix `getAllTailors` `$near` + `.sort()` safety; wire real file handling in `resubmitVerification`; normalize saved upload paths to forward-slash relative `/uploads/...` URLs.
   - Fix `routes/tailorRoutes.js`: replace `multer({ dest: 'uploads/' })` with `require('../middleware/upload')`; move/remove shadowed `/debug-docs`.
   - Fix `middleware/upload.js`: add `'passportPhoto'` to `imageFields`.
   - Fix `adminController.js`: guard null `profile.user` in `deleteTailor`; extend `getChangeRequests` & `approveChangeRequest` to support `phone, shopNumber, houseDetails, documentUrl, reason`; fix `adminStats.js` activeBookings count (exclude `handed_over`).
   - Fix `chatController.js`: verify chat participant ownership on `addMessage` and `updateAiStatus`; verify `tailorId` exists in `getOrCreateChat`.
   - Fix `server.js`: configure CORS to allow `process.env.FRONTEND_URL` + `localhost:5173` + `*.vercel.app` previews; add `GET /api/health` endpoint; lower body limit to `15mb`.
   - Clean Mojibake in `authController.js`, `bookingController.js`, `tailorController.js`.
2. **Add missing real backend endpoints** (so frontend mock/placeholder pages become live):
   - `GET /api/auth/saved-tailors`, `POST /api/auth/saved-tailors/:tailorId` (toggle save)
   - `GET /api/auth/measurements`, `POST /api/auth/measurements`, `PUT /api/auth/measurements/:id`, `DELETE /api/auth/measurements/:id`
   - `PUT /api/bookings/:id/notes` (tailor measurement notes)
   - `GET /api/tailors/reports` (real monthly revenue, popular garments, KPIs)
   - `GET /api/admin/users` (all users with booking counts + role filter)
   - `GET /api/admin/tailors` (all tailors with statuses + verification info)
   - `GET /api/admin/customers` (all customers with order counts)
   - `GET /api/admin/orders` (all bookings across platform)
   - `GET /api/admin/revenue` (real revenue breakdown & monthly growth)
   - `GET /api/admin/settings`, `PUT /api/admin/settings` (persisted `PlatformSetting`)

## 4. Frontend Division of Work & Fix Checklist

### Sub-Agent 2: Shared Core + Auth/Onboarding + Tailor Routes
- `frontend/src/lib/api.ts`: support `import.meta.env.VITE_API_URL`, export `API_ORIGIN`, `apiUrl(path)`, `assetUrl(path)`.
- `frontend/src/lib/format.ts` & `frontend/src/components/common/{StatCard,AsyncState,StatusBadge}.tsx`: shared formatters (`formatInr`, `formatDate`, `formatTime`, `formatRelativeTime`), status maps, `StatCard`, `LoadingState`/`ErrorState`/`EmptyState`, and `StatusBadge` — always reuse across routes.
- **Root, Fonts & Accessibility**: Keep a single Google Fonts loading path (`styles.css` `@import` OR `__root.tsx` `<link>`, never both), remove leftover `@Lovable` meta tags, set `preload="metadata"` on hero video, `loading="lazy" decoding="async"` on non-hero images, and ensure `aria-label` on icon-only buttons, `alt` on images, and keyboard support on clickable elements.
- `frontend/src/components/TopBar.tsx`: support `searchQuery`, `onSearchChange`, `searchPlaceholder` in `PageShell` & search input; scrub all Mojibake (`â€”`, `â‚¹`, `ðŸš¨`, `â€¦`).
- `frontend/src/components/AppSidebar.tsx`: scrub `Â·` Mojibake.
- `frontend/src/components/RoleGuard.tsx`: fix `text-navy` on `bg-gradient-navy` button -> `text-cream`.
- `frontend/src/components/ReceiptAnimation.tsx`: change default fee `1499` -> `199`.
- `routes/settings.tsx`: fix `/api/tailors/profile` -> `/tailors/profile`, `/api/tailors/profile-change-request` -> `/tailors/profile-change-request`, `res.data.profile` -> `res.data`, replace `window.location.href='/billing'` with `navigate`, fix `\uFFFD` coord symbol, wire support/plan modals or remove dead triggers.
- `routes/tailor.verification.tsx`: fix `/tailor/resubmit-verification` -> `/tailors/resubmit-verification`.
- `routes/notifications.tsx`: import `Clock` from `lucide-react`; match lowercase backend statuses (`pending`, `confirmed`, `completed`, `cancelled`, `hold`, `in-progress`, `delayed`); wire filter badge `onClick` state.
- `routes/catalog.tsx`: replace `'accepted'` with `'confirmed'`; fix `setF(...)` inside `useMemo`; handle missing image gracefully.
- `routes/appointments.tsx`: fix status mapping so `cancelled`, `hold`, `in-progress`, `delayed`, `handed_over` are not mislabeled `"Completed"`.
- `routes/measurements.tsx`: map backend fields (`date`, `dressType`, `notes`, `customer?.name`); wire `saveNote` to `PUT /bookings/:id/notes`; wire `Print` (`window.print()`).
- `routes/order.$id.tsx`: replace hardcoded `http://localhost:5000/api/bookings/.../invoice` with `apiUrl(...)`; pass `changesComment` on `hold`; fix `â€”`.
- `routes/orders.tsx`: keep card click opening Order Detail Sheet (or add explicit button for `/order/$id` so both are reachable); ensure `setStatus` calls backend API cleanly; add loading/error UI.
- `routes/customers.tsx`: read real customer email/spent from populated `bookings/tailor`; fix `PageShell` props; wire filter/search.
- `routes/billing.tsx`: populate invoices from real `GET /bookings/tailor`, render `withdrawals`, replace `window.location.reload()` with state refetch.
- `routes/reports.tsx`: wire to real `GET /tailors/reports` with Recharts, loading & error states.
- `routes/dashboard.tsx`: fix `bg-cream0` -> `bg-cream`, remove hardcoded `"+12%"`, populate `price` from `b.amount`, add loading/error state.
- `routes/signup.tsx`: wire "Resend code" button to call `sendOtp`.
- `routes/customer-signup.tsx`: wire real OTP signup (`sendOtp` / `verifyOtp` with `role: 'customer'`) or clean real registration form — remove hardcoded `Riya Malhotra` dummy state; fix `navigate({ to: "/customer" })` TS error.
- `routes/onboarding.index.tsx` & `onboarding.success.tsx`: align step count `4 of 4`, default fee `199`, fix `Ã‚Â°` Mojibake.
- Deployment config: update `frontend/vite.config.ts` (keep dev proxy), create `frontend/vercel.json` (and root `render.yaml`).

### Sub-Agent 3: Customer Routes (`customer*.tsx` excluding `customer-signup.tsx` & `customers.tsx`)
- `customer.index.tsx`: make `validateSearch` return `{ view?: string }` (fixes TS2345 everywhere!); replace all hardcoded mock data with real `GET /tailors/all`, `GET /bookings/customer`, `GET /auth/saved-tailors`, `GET /auth/measurements`; wire all buttons (`Book`, `Heart`, `Details`, `Update`, `Share`).
- `customer.book.$id.tsx`: fetch real `GET /bookings/slots?tailorId=...&date=...` and disable booked slots; read real `tailor.rates` & `GET /auth/measurements`; add loading/error states; keep working booking + payment flow.
- `customer.chat.tsx`: fix `/customer/book/${active}` bug (use tailor ID, NOT chat ID!); render `booking_link` action button; wire search input; show proper loading/empty states instead of blank screen; remove dead mock constants.
- `customer.discover.tsx`: normalize `shopPhoto` with `assetUrl(...)`; fix category filter so it doesn't return 0 on valid tailors; wire `toggleSave` to `POST /auth/saved-tailors/:id`; remove `Math.random()` fake distance; add error state.
- `customer.dummy-payment.tsx`: fix unreachable `<FailedCard />` ternary (`failed ? <FailedCard /> : success ? <SuccessCard /> : <CheckoutCard />`).
- `customer.order.$id.tsx`: fix `â€”` Mojibake; pass `?tailorId=` when navigating to `/customer/chat`; normalize `designImg` with `assetUrl`.
- `customer.orders.tsx`: fix nested `<Button>Chat tailor</Button>` inside `<Link>` (`e.preventDefault(); e.stopPropagation(); navigate(...)`); fix `businessName` -> `shopName`; render `loading` & error states.
- `customer.pay-cash.tsx`: ensure clean navigation after TS fix.
- `customer.profile.tsx`: compute real counts for `"Saved measurements"` and `"Total bookings"` from API; replace `alert()` with inline feedback.
- `customer.measurements.tsx`: wire full CRUD to `/api/auth/measurements` with loading/error states.
- `customer.saved.tsx`: wire to `GET /auth/saved-tailors` & `POST /auth/saved-tailors/:id`; wire `View`, `Book`, `Chat` buttons.
- `customer.notifications.tsx`: remove fake hardcoded notifications; build real notifications list from `GET /bookings/customer`; wire `Mark all as read` & link to settings.
- `customer.settings.tsx`: wire preferences to `PUT /auth/preferences` via `AuthContext` with inline save feedback.
- `customer.tailor.$id.tsx`: add loading & error states, normalize image URLs with `assetUrl`, add success toast on `RequestDesignDialog`.
- `customer.appointments.tsx`: replace placeholder `SectionShell` with real upcoming appointments view from `GET /bookings/customer`.
- `customer.catalog.tsx`: replace placeholder `SectionShell` with real browsable designs catalog from `GET /tailors/all`.

### Sub-Agent 4: Admin Routes (`admin*.tsx`)
- `admin.change-requests.tsx`: fix `/admin/change-requests/:id/approve` -> `/admin/approve-change/:id` and `.../reject` -> `/admin/reject-change/:id`; render `rates`/`addons`/`phone`/`documentUrl`; normalize `img` with `assetUrl`; add loading/error states.
- `admin.dashboard.tsx`: remove hardcoded trend badges or derive real values; add loading & error UI.
- `admin.notifications.tsx`: add loading, error, and empty states.
- `admin.payments.tsx`: fix TS7006 implicit `any`, scrub U+FFFD Mojibake, add error UI, wire `nameFilter` search input.
- `admin.registrations.tsx`: replace hardcoded KPIs with real counts; fix modal document previews (real `assetUrl` links); pass rejection `reason` via prompt/input; render `loading` & error UI.
- `admin.verifications.tsx`: replace hardcoded KPIs with real counts; normalize `viewingDocUrl` with `assetUrl`; add loading & error UI.
- `admin.reports.tsx`: add error state.
- `admin.revenue.tsx`: wire to real `GET /admin/revenue` with Recharts & loading/error states.
- `admin.settings.tsx`: wire to real `GET /admin/settings` & `PUT /admin/settings` with controlled state & save feedback.
- `admin.users.tsx`: wire to real `GET /admin/users` with role filtering & loading/error states.
- `admin.customers.tsx`: replace placeholder `SectionShell` with real customers directory (`GET /admin/customers`).
- `admin.orders.tsx`: replace placeholder `SectionShell` with real platform orders table (`GET /admin/orders`).
- `admin.tailors.tsx`: replace placeholder `SectionShell` with real all-tailors management table (`GET /admin/tailors`).
- `admin.support.tsx`: replace placeholder `SectionShell` with real admin alerts & support queue (`GET /admin/alerts`, `PUT /admin/alerts/:id/resolve`).

## 5. Verification Checklist
1. **Backend syntax & tests**: `node --check` on every `.js` file in `backend/`, then `cd backend && npm test`.
2. **Frontend unit & TypeScript**: `cd frontend && npm run test:unit && npx tsc --noEmit` (**0 errors**).
3. **Frontend production build**: `cd frontend && npm run build` (must succeed cleanly).
4. **Frontend E2E**: `cd frontend && npx playwright test tests/e2e --project=chromium` (must pass with zero console errors; CI runs via root `.github/workflows/playwright.yml`).
5. **Deployment checks**: `render.yaml` & `frontend/vercel.json` present, `.env` gitignored, no hardcoded `localhost` or secrets in repo.
