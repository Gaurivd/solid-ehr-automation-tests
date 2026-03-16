# Bug Report: [BUG-MODULE-XXX]

## [Bug Title - Clear and Descriptive]

**Bug ID**: BUG-[MODULE]-[NUMBER]
**Jira Ticket**: [PROJ-XXX] _(filled after Jira creation)_
**Reported by**: Bug Reporter Agent
**Date**: [Date]
**Test Case**: TC-[MODULE]-[NUMBER] (if applicable)
**Detected By**: Manual / Automation Script / Workflow Script / API Test

---

## Classification

| Field | Value |
|-------|-------|
| **Severity** | S1 (Blocker) / S2 (Critical) / S3 (Major) / S4 (Minor) |
| **Priority** | P1 (Immediate) / P2 (High) / P3 (Medium) / P4 (Low) |
| **Type** | Functional / UI / API / Performance / Security |
| **Module** | [Module Name] |
| **Status** | Open / In Progress / Fixed / Verified / Closed |

## Environment

| Field | Value |
|-------|-------|
| **Browser** | Chrome / Firefox / Safari / Edge [version] |
| **OS** | macOS / Windows / Linux [version] |
| **App Version** | [version or commit hash] |
| **Environment** | Local / Staging / Production |
| **Screen Resolution** | [if UI bug] |

## Summary
[One or two sentence description of the bug]

## Steps to Reproduce
1. [Navigate to specific page/URL]
2. [Perform specific action with specific data]
3. [Click specific button/element]
4. [Observe the issue]

## Expected Result
[What should happen when following the steps above]

## Actual Result
[What actually happens - include error messages verbatim]

## Evidence

### Error Logs
```
[Paste relevant console errors, stack traces, or server logs]
```

### API Request/Response (if applicable)
```
Request:
  Method: [GET/POST/PUT/DELETE]
  URL: [endpoint]
  Headers: [relevant headers]
  Body: [request body]

Response:
  Status: [status code]
  Body: [response body]
```

### Screenshots
[Describe what would be visible or reference screenshot files]

## Root Cause Analysis

**File**: `[path/to/file.js]`
**Line**: [line number]
**Issue**: [Description of the code problem]

```javascript
// Problematic code
[paste the relevant code snippet]
```

## Suggested Fix
```javascript
// Suggested fix
[paste the corrected code]
```

**Files to modify**:
1. `[path/to/file1.js]` - [what to change]
2. `[path/to/file2.js]` - [what to change]

## Impact Assessment
- **Users Affected**: [All users / Specific role / Edge case]
- **Feature Impact**: [What feature is broken or degraded]
- **Workaround**: [Is there a workaround? Describe it]
- **Related Issues**: [Links to related bugs if any]

## Automation Context (if detected by automation)

| Field | Value |
|-------|-------|
| **Spec File** | [e.g., `tests/e2e/patient-management.workflow.spec.js`] |
| **Test Name** | [e.g., `Step 3: View the created patient`] |
| **Workflow** | [e.g., `Patient Management (Step 3 of 5)`] or N/A |
| **Failure Type** | Application Bug / Test Issue / Environment Issue |
| **Playwright Trace** | [e.g., `test-results/patient-management-Step-3/trace.zip`] |
| **Screenshot** | [e.g., `test-results/patient-management-Step-3/screenshot.png`] |
| **Fix Attempts** | [e.g., `3 attempts — selector fix, wait fix, still failing`] |

## Jira Ticket Details (filled after creation)

| Field | Value |
|-------|-------|
| **Jira Ticket ID** | [PROJ-XXX] |
| **Jira Status** | Open |
| **Jira Labels** | automation-detected, qa-agent |
| **Created Date** | [Date] |

## Additional Notes
[Any other relevant context, observations, or concerns]
