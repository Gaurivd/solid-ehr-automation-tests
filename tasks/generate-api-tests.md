# Task: Generate API Test Suites from Frontend Service Discovery

## Purpose
Auto-discover all API endpoints from the project's frontend services and backend controllers, then generate comprehensive Playwright API test suites organized by domain module.

## Prerequisites
- Backend running at `http://localhost:8080`
- Frontend source available at `Frontend/src/`
- Auth credentials available (from `automation/.auth/test-credentials.json` or environment)
- Playwright installed in `automation/`

## Steps

### Step 1: Discover All Endpoints
1. Read `Frontend/src/api/services.ts` — extract all 23 API modules
2. Read `Frontend/src/api/axios.ts` — understand auth pattern (Bearer JWT, /api prefix)
3. For each module, catalog:
   - Function name, HTTP method, URL path, query params
   - Request body type (from `Frontend/src/types/`)
   - Auth requirement (all except `authApi.login` and `authApi.register`)
4. Output inventory to `outputs/api-test-agent/api-inventory-{date}.md`

### Step 2: Cross-Reference with Backend (Optional but Recommended)
1. Read backend controllers (discover path from project structure)
2. Verify endpoints exist, check validation annotations
3. Check role-based access annotations (@PreAuthorize)
4. Note any endpoints in backend NOT in frontend (admin-only, batch jobs)

### Step 3: Generate Test Suites by Priority

**P0 — Critical (generate FIRST):**
- `tests/api/auth.api.spec.js` — login, register, password reset, OTP, token refresh
- `tests/api/patients.api.spec.js` — CRUD, search, tags, intake forms, timeline
- `tests/api/encounters.api.spec.js` — CRUD, sign, diagnoses, CPT, telehealth
- `tests/api/prescriptions.api.spec.js` — create, list, delete, allergy checks

**P1 — High:**
- `tests/api/billing.api.spec.js` — invoices, payments, superbills, CMS-1500
- `tests/api/clinical.api.spec.js` — allergies, vitals, medications, history
- `tests/api/triage.api.spec.js` — create, update, complete

**P2 — Medium:**
- `tests/api/appointments.api.spec.js` — scheduling, status, checkout
- `tests/api/tasks.api.spec.js` — CRUD, comments, attachments
- `tests/api/referrals.api.spec.js` — create, status
- `tests/api/messages.api.spec.js` — conversations, messaging

**P3 — Standard:**
- `tests/api/notifications.api.spec.js`
- `tests/api/reports.api.spec.js`
- `tests/api/settings.api.spec.js`
- `tests/api/lookup.api.spec.js`
- `tests/api/consultations.api.spec.js`
- `tests/api/waitlist.api.spec.js`
- `tests/api/scheduling.api.spec.js`

### Step 4: For Each Test Suite, Cover These Categories
1. **Success (2xx)** — Valid CRUD operations with correct auth
2. **Auth (401/403)** — No token, expired token, wrong role
3. **Validation (400)** — Missing fields, invalid formats, boundary values
4. **Not Found (404)** — Non-existent resource IDs
5. **Healthcare-Specific** — Invalid ICD/CPT codes, unsigned encounters, allergy alerts
6. **PHI Security** — No PHI in error responses, sensitive fields masked
7. **Performance** — Response time baselines (2s for GET, 3s for POST)

### Step 5: Verify
```bash
cd automation

# Run all API tests
npx playwright test --project=api

# Run specific module
npx playwright test tests/api/patients.api.spec.js --project=api

# Run with reporter
npx playwright test --project=api --reporter=html
```

### Step 6: Report Coverage
Output coverage report to `outputs/api-test-agent/api-coverage-{date}.md`:
```markdown
| Module | Total Endpoints | Tests Written | Coverage % | Missing |
|--------|----------------|---------------|------------|---------|
| auth | 6 | 18 | 100% | — |
| patients | 12 | 36 | 100% | — |
```

## Invocation
Use the **API Test Agent**: `/api-test-agent`

Or target specific modules:
```
/api-test-agent Generate API tests for patients and encounters modules (P0 priority)
```

## Output
- Test files: `automation/tests/api/*.api.spec.js`
- API inventory: `outputs/api-test-agent/api-inventory-{date}.md`
- Coverage report: `outputs/api-test-agent/api-coverage-{date}.md`
