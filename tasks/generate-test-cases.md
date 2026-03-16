# Task: Generate Test Cases

## Agent: Test Case Generator
## Trigger: After test strategy is created, or when a new feature needs test cases

## Inputs Required
- Feature name or module to test
- Test strategy document (if available)
- _(Frontend and backend code paths are auto-discovered — no manual paths needed)_

## Steps

### 1. Project Auto-Discovery (run once, cached for 7 days)
- [ ] Scan workspace for `package.json`, `pom.xml`, `build.gradle`, `requirements.txt`, `go.mod`
- [ ] Detect frontend framework (React/Angular/Vue) and root directory
- [ ] Detect backend framework (Spring Boot/Express/Django/FastAPI) and root directory
- [ ] Map frontend structure: pages, components, API services, types, routes, state, validation
- [ ] Map backend structure: controllers, services, entities/models, DTOs, repositories, enums
- [ ] Save project map to `outputs/test-case-generator/project-structure.json`
- [ ] If cache exists and is < 7 days old, load from cache instead of re-scanning

### 2. Feature Code Analysis
- [ ] Fuzzy-match module name to frontend pages/components (e.g., "Login" → `pages/Login/`)
- [ ] Fuzzy-match module name to backend controllers/services (e.g., "Login" → `AuthController`)
- [ ] Read frontend: page → child components → API service calls → types → routes → validation
- [ ] Read backend: controller → service → repository → entity → DTOs → enums
- [ ] Extract: input fields, validation rules, API endpoints, auth requirements, error messages
- [ ] Identify all user interactions (clicks, inputs, navigation)
- [ ] Identify all validations (client-side and server-side)
- [ ] Identify all possible states and transitions

### 3. Scenario Identification
- [ ] List all positive/happy path scenarios
- [ ] List all negative scenarios (invalid inputs, unauthorized access)
- [ ] List all edge cases (boundary values, empty states, max limits)
- [ ] List all integration scenarios (cross-feature interactions)
- [ ] List all error handling scenarios (network failure, server error)
- [ ] List security-related scenarios (injection, XSS, CSRF)

### 4. Test Case Writing
- [ ] Write test cases using `templates/test-case-template.md`
- [ ] Assign unique IDs: TC-[MODULE]-[NUMBER]
- [ ] Set priority: Critical / High / Medium / Low
- [ ] Define clear preconditions
- [ ] Write step-by-step reproduction steps
- [ ] Define expected results for each step

### 5. Review & Organize
- [ ] Group test cases by module/feature
- [ ] Create summary table with counts by priority
- [ ] Mark test cases suitable for automation
- [ ] Mark test cases requiring specific test data
- [ ] Flag unclear requirements or assumptions

### 6. Output
- [ ] Save test cases to project
- [ ] Handoff automation-suitable cases to Automation Agent
- [ ] Handoff API cases to API Test Agent
- [ ] Request test data from Test Data Agent if needed

## Output Location
Save to: `[project-root]/test-cases/[feature-name]-test-cases.md`
