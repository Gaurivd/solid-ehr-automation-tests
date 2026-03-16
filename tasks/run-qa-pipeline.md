# Task: Run Full QA Pipeline via Orchestrator

## Purpose
Execute the complete 3-tier QA pipeline (Plan → Build → Verify) for a specific EHR module using the QA Orchestrator agent.

## Prerequisites
- Frontend source at `Frontend/src/`
- Backend running at `http://localhost:8080` (for API tests)
- Frontend running at `http://localhost:5173` (for E2E tests)
- Playwright installed in `automation/`
- Auth credentials available

## Quick Start

### Full Pipeline for One Module
```
/qa-orchestrator Patient full
```

### Quick Verify (Run Existing Tests Only)
```
/qa-orchestrator Patient quick
```

### API Tests Only
```
/qa-orchestrator Billing api-only
```

### E2E Tests Only
```
/qa-orchestrator Encounter e2e-only
```

## Step-by-Step Manual Pipeline

If you prefer to run agents individually instead of using the orchestrator:

### Tier 1: Plan
1. `/qa-architect` — Generate test strategy for the module
2. `/test-case-generator {Module}` — Generate test cases
3. `/coverage-mapper` — Map coverage and identify gaps

### Tier 2: Build
4. `/automation-agent {Module}` — Generate E2E Playwright specs
5. `/api-test-agent {Module}` — Generate API test specs
6. `/test-data-agent {Module}` — Generate fixtures and test data

### Tier 3: Verify
7. `/test-executor` — Run all tests, classify failures
8. `/test-healer {failure-manifest}` — Fix SCRIPT_ISSUE failures
9. `/bug-reporter` — File APP_BUG reports
10. `/retest-agent` — Verify fixes

## Module Priority Order

Run modules in this clinical risk order:

| Priority | Modules |
|----------|---------|
| P0 (Critical) | Auth, Patient, Encounter, Prescription |
| P1 (High) | Billing, Clinical, Triage |
| P2 (Medium) | Appointment, Task, Referral, Message |
| P3 (Standard) | Notification, Report, Settings, Lookup, Dashboard |

## Output
- Pipeline report: `outputs/qa-orchestrator/pipeline-report-{module}-{date}.md`
- All agent sub-outputs in their respective `outputs/` folders
- Test results in `automation/reports/`

## Invocation
Use the **QA Orchestrator Agent**: `/qa-orchestrator {Module} {Scope}`
