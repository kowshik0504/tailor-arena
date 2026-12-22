---
name: tailor-arena-release
description: >-
  Secret hygiene, .gitignore audit, GitHub push workflow, and Vercel + Render
  production deployment checklist for Tailor Arena. Use before committing,
  pushing to GitHub, or deploying live to Vercel and Render.
---

# Tailor Arena — Release, Secrets & Deployment Skill

## 1. Pre-Push Secret & Hygiene Checklist
- Never commit: `.env`, `.env.*` (except `.env.example`), `node_modules/`, `dist/`, `playwright-report/`, `test-results/`, `.tanstack/`, `backend/uploads/*`, `backend/registered_tailors.json`, local debug scripts (`*.py`, `*.cjs` scratch files), screenshots (`*.png` outside `src/assets` / `public`), `diff.txt`, `dom.html`, `.postman/`.
- Scan staged files before pushing for: `MONGO_URI=`, `JWT_SECRET=`, `EMAIL_PASS=`, `RAZORPAY_KEY_SECRET=`, `WHATSAPP_TOKEN=`, `PHONEPE_SALT_KEY=`, hardcoded passwords.
- Only commit production code, tests (with no hardcoded creds), `render.yaml`, `frontend/vercel.json`, `.env.example`, and `.agents/skills/*/SKILL.md`.

## 2. Deployment Architecture
- **Backend (`backend/`) → Render**: Uses root `render.yaml` (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
  - Required env vars on Render: `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, `BACKEND_URL`, `EMAIL_USER`, `EMAIL_PASS`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX`, `PHONEPE_API_URL`, `PHONEPE_STATUS_URL`.
  - MongoDB Atlas IP allowlist must include `0.0.0.0/0`.
- **Frontend (`frontend/`) → Vercel**: Uses `frontend/vercel.json` (`framework: "tanstack-start"`).
  - Required env vars on Vercel: `VITE_API_URL` (Render backend origin, no trailing slash), `VITE_GCP_API_KEY` (optional for AI chat).
- Post-deploy: update `FRONTEND_URL` on Render to the live Vercel production URL so CORS, email links, and payment callbacks work.

## 3. Rollback & Crash Prevention
- Always verify `node --check` on backend files, `npx tsc --noEmit` (0 errors), `npm run build` (0 errors), and all automated test suites pass before pushing.
