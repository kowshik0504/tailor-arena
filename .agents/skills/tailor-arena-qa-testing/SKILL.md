---
name: tailor-arena-qa-testing
description: >-
  Full Testing Pyramid QA workflow for Tailor Arena (Unit >> Integration > E2E
  Playwright) plus Google Sheets test-case tracking matching the LunchMate
  3-tab format (Unit, Integration, E2E). Use when creating, running, auditing,
  or reporting Tailor, Customer, Admin, and Security tests.
---

# Tailor Arena — QA & Testing Skill

## 1. Testing Pyramid Ratio (Strict)
Always maintain **more Unit tests than Integration tests, and more Integration tests than E2E tests**:
- **Unit Tests (~60–70%)**: Pure logic, validators, math (commission, balance, slots), shared utilities (`backend/utils/constants.js`, `backend/utils/bookingAuth.js`, `frontend/src/lib/format.ts`), `adminPayments` commission math, regex escaping, upload path normalization, role/route guards, URL builders, and edge cases. Runner: `node --test` (`backend/tests/unit/*.test.js` & `frontend/tests/unit/*.test.mjs`).
- **Integration Tests (~20–25%)**: Real Express routes, middleware chains (`protect`, `roleCheck`, CORS, error handling, validation), payment ownership & PhonePe signature checks, mocked/in-memory boundaries, HTTP status codes, JSON contracts, health checks. Runner: `node --test` (`backend/tests/integration/*.test.js`).
- **End-to-End Tests (~10–15%)**: Critical Playwright browser flows (Customer, Tailor, Admin, Security/Auth guards, responsive layouts, zero console errors, no Mojibake). Runner: `npm run test:e2e` / `npx playwright test tests/e2e --project=chromium` (`frontend/tests/e2e/*.spec.ts`).

## 2. Google Sheets Structure (Matches LunchMate)
Maintain **4 separate Google Sheets** in Drive, each with 3 tabs (`Unit`, `Integration`, `E2E`):
1. `Tailor Arena - Tailor Test Cases`
2. `Tailor Arena - Customer Test Cases`
3. `Tailor Arena - Admin Test Cases`
4. `Tailor Arena - Security Test Cases`

Each tab uses columns:
- `Completion Status` — `Completed` (only when backed by a real passing automated test) or `Not Completed` (when blocked by live third-party secrets/manual infra, with reason).
- `Test Cases (Brief)` — Clear, specific behavior & edge case description.

## 3. Agent & Sub-Agent Allocation
Split testing into 4 non-overlapping sub-agents for speed and short quota usage:
- **Unit Test Agent**: `backend/tests/unit/**` and `frontend/tests/unit/**`
- **Integration Test Agent**: `backend/tests/integration/**`
- **E2E Playwright Agent**: `frontend/tests/e2e/**` and `frontend/playwright.config.ts` (portable paths, zero hardcoded passwords!)
- **Sheet & QA Reporter**: Aggregates real test runner output into the 4 Google Sheets (`gsheets` CLI) — never marks a failing or unrun test `Completed`.

## 4. Secret Hygiene in Tests
- NEVER hardcode emails, passwords, API keys, JWT secrets, or MongoDB URIs inside `.spec.ts` or `.test.js` files.
- Always read test credentials from `process.env.*` loaded via `.env` (gitignored).
- Tests must gracefully skip (not crash or leak credentials) when optional live credentials are absent.

## 5. Verification Commands & CI
- Backend Unit + Integration: `cd backend && npm test` (`node --test tests/unit/*.test.js tests/integration/*.test.js`)
- Frontend Unit: `cd frontend && npm run test:unit` (`node --test tests/unit/*.test.mjs`)
- Frontend E2E (Playwright): `cd frontend && npm run test:e2e` (`playwright test tests/e2e --project=chromium`)
- TypeScript & Build Gate: `cd frontend && npx tsc --noEmit && npm run build`
- **CI Workflow**: Root `.github/workflows/playwright.yml` runs `backend-tests` (`working-directory: backend`) and `frontend-e2e` (`working-directory: frontend`) automatically on push/PR.
