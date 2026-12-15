# Regression Test Report

Test date: 2026-12-14 (Asia/Saigon)

## Automated results

| Area | Command/check | Result |
| --- | --- | --- |
| Backend | `pytest -q` in disposable backend container | PASS: 133 passed, 55 warnings |
| Clean dependency install | `npm ci` | PASS: 382 packages installed, 0 vulnerabilities |
| ESLint | `npm run lint -- --max-warnings=200` | PASS: 0 errors, 78 pre-existing warnings |
| TypeScript | `npx tsc --noEmit` | PASS |
| Production build | `npm run build` | PASS: Next.js 16.5.1, 32 routes |
| Playwright | `npx playwright test --reporter=list` | PASS: 9/9 in 28.7 seconds |
| Diff hygiene | `git diff --check` | PASS |

## Authentication and authorization

All checks used a temporary candidate account in the isolated test database.

| Check | Expected | Actual |
| --- | ---: | ---: |
| Local registration fallback | Account available | PASS |
| Login and JWT issuance | HTTP 200 | HTTP 200 |
| Authenticated `/users/me` | HTTP 200 | HTTP 200 |
| Candidate development dashboard | HTTP 200 | HTTP 200 |
| Candidate access to admin import status | HTTP 403 | HTTP 403 |
| Anonymous questions access | HTTP 401 | HTTP 401 |
| Wrong password | HTTP 401 | HTTP 401 |

## Functional coverage

The 133 backend tests cover the existing service/API behavior, including authentication dependencies, role checks, quests/tasks, questions, schedules, development, XP/progression, and adaptive/research behavior already present in the repository.

The 9 Playwright tests exercise Schedule, Development, Questions, Focus Mode, objective grading UI, API error monitoring, console error monitoring, and horizontal overflow checks. They completed against the upgraded production build and isolated backend.

Responsive checks passed at:

- 1440 x 1000
- 1920 x 1080
- 768 x 1024
- 390 x 844
- 360 x 800

Twenty-two fresh screenshots are in `REGRESSION_SCREENSHOTS/`. The original 22 Before/After screenshots were not overwritten. The security run used the upgraded stack for both test URL aliases so that no token or request reached the existing local backend/database; visual comparison remains against the preserved evidence set.

## LHU and external integrations

Real LHU synchronization was not attempted because no internal VPN/API access was available. LHU and S4H endpoints were deliberately pointed to a non-listening loopback endpoint in the isolated environment. Cache/race-condition code remained covered only by repository tests and UI behavior.

Status: **BLOCKED for live LHU integration**. No simulated result is reported as a live PASS.
