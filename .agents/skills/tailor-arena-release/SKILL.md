---
name: tailor-arena-release
description: >-
  Secret hygiene, .gitignore audit, GitHub push workflow, and Vercel + Render
  production deployment checklist for Tailor Arena. Use before committing,
  pushing to GitHub, or deploying live to Vercel and Render.
---

# Tailor Arena — Release, Secrets & Deployment Skill

## 1. Pre-Push Secret & Hygiene Checklist
- Never commit: `.env`, `.env.*` (except `.env.example`), `node_modules/`, `dist/`, `playwright-report/`, `test-results/`, `.tanstack/`, `backend/uploads/*`, `backend/registered_tailors.json`, `backend/dump_docs.cjs`, local debug/patch scripts (`*.py`, `*.cjs` scratch files), screenshots (`*.png` outside `src/assets` / `public`), `diff.txt`, `dom.html`, `.postman/`.
- Scan staged files before pushing for: `MONGO_URI=`, `JWT_SECRET=`, `EMAIL_PASS=`, `RAZORPAY_KEY_SECRET=`, `WHATSAPP_TOKEN=`, `PHONEPE_SALT_KEY=`, hardcoded Atlas URIs or passwords.
- **Credential rotation**: If a secret or PII file was ever committed in Git history (e.g. legacy `dump_docs.cjs` / `registered_tailors.json`), rotate **MongoDB Atlas password**, **`JWT_SECRET`**, and **Gmail `EMAIL_PASS`** immediately after cleanup.
- Only commit production code, tests (with no hardcoded creds), `render.yaml`, `frontend/vercel.json`, root `.github/workflows/playwright.yml`, `.env.example`, and `.agents/skills/*/SKILL.md`.

## 2. Deployment & CI Architecture
- **CI (GitHub Actions)**: Keep workflows at repo root (`.github/workflows/playwright.yml`), never nested inside `frontend/.github/`. It runs `backend-tests` (`working-directory: backend`) and `frontend-e2e` (`working-directory: frontend`).
- **Backend (`backend/`) → Render**: Uses root `render.yaml` (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
  - Required env vars on Render: `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, `BACKEND_URL`, `EMAIL_USER`, `EMAIL_PASS`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX`, `PHONEPE_API_URL`, `PHONEPE_STATUS_URL`.
  - Optional env vars on Render (`sync: false` in `render.yaml`): `CORS_ALLOWED_ORIGINS` (comma-separated extra allowed origins beyond `FRONTEND_URL`), `ADMIN_EMAIL`, `ADMIN_PASSWORD` (used only when bootstrapping a new admin user).
  - MongoDB Atlas IP allowlist must include `0.0.0.0/0`.
- **Frontend (`frontend/`) → Vercel**: Uses `frontend/vercel.json` (`framework: "tanstack-start"`).
  - Required env vars on Vercel: `VITE_API_URL` (Render backend origin, no trailing slash), `VITE_GCP_API_KEY` (optional for AI chat).
- Post-deploy: update `FRONTEND_URL` (and `CORS_ALLOWED_ORIGINS` if preview/custom domains are needed) on Render to the live Vercel production URL so CORS, email links, and payment callbacks work.

## 3. Branch & Push Policy
- **Always push to `origin/dev` first — only when the user explicitly asks to push.**
- Never push directly to `main` unless the user explicitly asks to promote `dev` → `main`.
- Keep the public repository `README.md` attractive and accurate.

## 4. Rollback & Crash Prevention
- Verify MongoDB Atlas cluster is **active (not paused/deleted)** — `querySrv ENOTFOUND` against `8.8.8.8` will crash Render startup cleanly (`process.exit(1)`).
- Always verify `node --check` on backend files, `cd backend && npm test`, `cd frontend && npm run test:unit`, `npx tsc --noEmit` (0 errors), `npm run build` (0 errors), and Playwright E2E (`npm run test:e2e`) pass before pushing.
