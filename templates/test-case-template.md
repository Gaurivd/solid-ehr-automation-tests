# Test Cases: [Feature/Module Name]

**Module**: [Module Name]
**Created by**: Test Case Generator Agent
**Date**: [Date]
**Total Test Cases**: [Count]

---

## Summary

| Priority | Count |
|----------|-------|
| Critical | [X] |
| High | [X] |
| Medium | [X] |
| Low | [X] |
| **Total** | **[X]** |

| Category | Count |
|----------|-------|
| Positive | [X] |
| Negative | [X] |
| Edge Case | [X] |
| Security | [X] |
| **Total** | **[X]** |

---

## Test Cases

### TC-[MODULE]-001: [Test Case Title]

| Field | Value |
|-------|-------|
| **ID** | TC-[MODULE]-001 |
| **Title** | [Clear descriptive title] |
| **Priority** | Critical / High / Medium / Low |
| **Category** | Positive / Negative / Edge Case / Security |
| **Automatable** | Yes / No |
| **Preconditions** | [What must be true before this test] |
| **Dependencies** | [Module(s) that must pass first, e.g., `SIGNUP` → `LOGIN` → this test. Use `None` if independent] |

**Steps**:

| Step | Action | Expected Result |
|------|--------|----------------|
| 1 | [Action to perform] | [What should happen] |
| 2 | [Action to perform] | [What should happen] |
| 3 | [Action to perform] | [What should happen] |

**Test Data**: [Specific data to use]

**Notes**: [Any additional context]

---

### TC-[MODULE]-002: [Test Case Title]

| Field | Value |
|-------|-------|
| **ID** | TC-[MODULE]-002 |
| **Title** | [Clear descriptive title] |
| **Priority** | Critical / High / Medium / Low |
| **Category** | Positive / Negative / Edge Case / Security |
| **Automatable** | Yes / No |
| **Preconditions** | [What must be true before this test] |
| **Dependencies** | [Module(s) that must pass first, e.g., `SIGNUP` → `LOGIN` → this test. Use `None` if independent] |

**Steps**:

| Step | Action | Expected Result |
|------|--------|----------------|
| 1 | [Action to perform] | [What should happen] |
| 2 | [Action to perform] | [What should happen] |
| 3 | [Action to perform] | [What should happen] |

**Test Data**: [Specific data to use]

**Notes**: [Any additional context]

---

## Execution Tracker

| TC ID | Title | Priority | Status | Tester | Date | Result |
|-------|-------|----------|--------|--------|------|--------|
| TC-[MODULE]-001 | [Title] | High | Not Executed | - | - | - |
| TC-[MODULE]-002 | [Title] | Medium | Not Executed | - | - | - |

**Status Values**: Not Executed | Pass | Fail | Blocked | Skipped

---

## Module Dependency Graph

Shows the execution order — modules listed first must pass before dependent modules can run.

```
[Execution Order]:
1. [MODULE_A] (no dependencies — runs first)
2. [MODULE_B] → depends on: MODULE_A
3. [MODULE_C] → depends on: MODULE_A, MODULE_B
```

| Module | Depends On | Must Pass First |
|--------|-----------|-----------------|
| [MODULE_A] | None | — |
| [MODULE_B] | MODULE_A | MODULE_A signup/create flows |
| [MODULE_C] | MODULE_A, MODULE_B | MODULE_A + MODULE_B must complete |

---

## Assumptions
1. [List any assumptions made during test case creation]

## Open Questions
1. [List any unclear requirements that need clarification]
