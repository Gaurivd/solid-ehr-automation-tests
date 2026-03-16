# Task: Map Application Coverage

## Agent: Coverage Mapper
## Trigger: Before test planning, after bulk test case generation, or before a release

## Inputs Required
- Project workspace path (auto-discovers everything else)
- _(Optional)_ Specific workflows to focus on

## Steps

### 1. Project Auto-Discovery (cached for 7 days)
- [ ] Detect tech stack (frontend framework, backend framework)
- [ ] Locate frontend root and backend root directories
- [ ] Load cached project structure if available (`outputs/test-case-generator/project-structure.json`)

### 2. Module Inventory
- [ ] Discover all frontend pages/views
- [ ] Discover all backend controllers/routes
- [ ] Map each frontend page to its matching backend controller
- [ ] List all API endpoints per module
- [ ] Identify backend-only modules (no UI)
- [ ] Output: Module Inventory Table

### 3. Workflow Mapping
- [ ] Read route definitions and navigation flows
- [ ] Identify auth-guarded vs public pages
- [ ] Trace navigation calls (redirects, links, router.push)
- [ ] Group modules into end-to-end user workflows
- [ ] Assign priority to each workflow (Critical/High/Medium/Low)
- [ ] Output: Workflow Map

### 4. Test Artifact Scan
- [ ] Scan for manual test cases (`test-cases/**/*.md`, `outputs/test-case-generator/**/*`)
- [ ] Scan for E2E scripts (`tests/e2e/**/*.spec.{js,ts}`)
- [ ] Scan for API tests (`tests/api/**/*.spec.{js,ts}`)
- [ ] Scan for unit tests (`**/*.test.{ts,tsx,js,jsx}`, `**/__tests__/**/*`)
- [ ] Map each artifact to its module

### 5. Coverage Matrix
- [ ] Cross-reference modules with test artifacts
- [ ] Calculate coverage score per module (Manual 25% + E2E 30% + API 25% + Unit 20%)
- [ ] Assign status: Covered (80%+) / Partial (40-79%) / Minimal (1-39%) / Missing (0%)
- [ ] Output: Coverage Matrix Table

### 6. Traceability Matrix
- [ ] Link: Module → Frontend Page → Backend Controller → API Endpoint → Test Case IDs → E2E Script → API Test
- [ ] Output: Traceability Matrix Table

### 7. Gap Analysis
- [ ] List modules with 0% coverage (Critical Gaps)
- [ ] List modules with < 80% coverage (Partial Gaps)
- [ ] Check each workflow — are all modules in the chain covered?
- [ ] Generate recommended execution order to fill gaps
- [ ] Output: Gap Report with recommendations

### 8. Generate Reports
- [ ] Generate XLSX with all sheets (Module Inventory, Workflows, Coverage Matrix, Traceability, Gaps, Summary)
- [ ] Generate Markdown files for terminal readability
- [ ] Save to `outputs/coverage-mapper/`

### 9. User Review & Workflow Automation Scripts
- [ ] Present all discovered workflows to the user (chain, priority, coverage status)
- [ ] Ask user to review: correct workflows? add/remove/modify? priorities correct?
- [ ] Ask user: "Shall I start generating automation scripts for these workflows?"
- [ ] **WAIT for user approval before generating any scripts**
- [ ] For each approved workflow, list the page objects needed
- [ ] Create missing page objects in `automation/pages/` (derive selectors from frontend code)
- [ ] Generate one `.workflow.spec.js` per workflow (serial chain, independent, self-contained)
- [ ] Include login helper, shared state variables, unique test data, cleanup in afterAll
- [ ] Run each workflow spec: `npx playwright test tests/e2e/<name>.workflow.spec.js --project=chromium`
- [ ] Diagnose and fix failures (max 3 attempts per spec)
- [ ] Escalate to user if still failing
- [ ] Output: `outputs/coverage-mapper/workflow-automation-summary.md`

## Output Location
Save to: `outputs/coverage-mapper/`

## Handoff

### Automatic (done by this agent)
- **Workflow E2E scripts** → Generated in Step 9 (one `.workflow.spec.js` per workflow)
- **Page objects** → Created for any module missing one

### Recommended to User
- Modules at 0% (no test cases yet) → Run **Test Case Generator Agent** (`/test-case-generator [Module]`)
- Individual modules needing standalone E2E scripts → Run **Automation Agent** (`/automation-agent [Module]`)
- Modules with no API tests → Run **API Test Agent** (`/api-test-agent [Module]`)
- Modules needing test data → Run **Test Data Agent** (`/test-data-agent [Module]`)
