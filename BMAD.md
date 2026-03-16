# BMAD QA Agent System

## Overview
A multi-agent QA testing system designed to work with Claude Code in VSCode, **specialized for US healthcare EHR/EMR applications**. All agents are domain-aware healthcare specialists with knowledge of HIPAA compliance, clinical workflows (encounters, prescriptions, lab orders, referrals), US coding standards (ICD-10-CM, CPT, LOINC, NPI), insurance models, and revenue cycle management.

**Target:** Any US healthcare EHR/EMR application. Configure your project-specific details in `.env` and `automation/config/`.

**Healthcare Domain Reference:** All agents read and internalize `agents/healthcare-domain-knowledge.md` which contains comprehensive US healthcare domain knowledge including regulatory requirements, clinical workflows, coding standards, insurance models, test data guidelines, and end-to-end workflow patterns.

## How to Use

### Step 1: Set the Context
Before invoking any agent, share your project context:
- Point to your frontend code directory
- Point to your backend code directory
- Describe the application briefly

### Step 2: Choose Your Agent
Invoke the appropriate agent based on what you need:

| Agent | When to Use | Command |
|-------|------------|---------|
| **QA Orchestrator** | **Run the full QA pipeline (Plan → Build → Verify)** | `/qa-orchestrator {Module} {Scope}` |
| **QA Architect** | Starting a new project/feature, need test strategy | `/qa-architect` |
| **Test Case Generator** | Need manual test cases for a feature | `/test-case-generator {Module}` |
| **Automation Agent** | Need Playwright automated tests written | `/automation-agent {Module}` |
| **API Test Agent** | Need backend/API endpoint tests | `/api-test-agent {Module}` |
| **Test Executor** | Run tests and classify failures (no fixing) | `/test-executor {Scope}` |
| **Test Healer** | Auto-fix broken selectors using source code | `/test-healer {FailureManifest}` |
| **Test Runner Agent** | All-in-one: run, fix, escalate (legacy) | `/test-runner-agent` |
| **Bug Reporter** | Found a bug, need structured report | `/bug-reporter` |
| **Test Data Agent** | Need test data, fixtures, or mocks | `/test-data-agent` |
| **Workflow Agent** | End-to-end role-based workflow testing (XLSX test cases + Playwright automation) | `/workflow-agent {Role}` |
| **Coverage Mapper** | Map test coverage, identify gaps | `/coverage-mapper` |
| **Retest Agent** | Verify bug fixes and retest | `/retest-agent` |
| **MOM Agent** | Minutes of Meeting from transcripts/docs | `/mom-agent` |
| **User Stories Agent** | User stories extracted from project docs | `/user-stories-agent` |
| **SRS Agent** | SRS document from project docs | `/srs-agent` |

### Step 3: Use Tasks for Specific Workflows
Each agent has associated tasks in the `tasks/` folder for guided step-by-step workflows.

## Agent Workflow — 3-Tier Pipeline

```
Project Documents (transcripts, recordings, BA workflows, client docs)
       │
       ├──→ MOM Agent ──────────→ Minutes of Meeting
       │                              │
       └──→ User Stories Agent ──→ Epics & User Stories
                │                      │
                ▼                      ▼
       SRS Agent ──────────→ Software Requirements Specification


                    ┌─────────────────────────────┐
                    │     QA ORCHESTRATOR          │
                    │  /qa-orchestrator {Module}   │
                    └────────────┬────────────────┘
                                 │
               Step 0: Source Code Context Build
               (Read TSX pages, services.ts, controllers)
                                 │
         ┌───────────────────────┼───────────────────────┐
         │            TIER 1: PLAN                        │
         │                                                │
         │  QA Architect → Test Strategy & Risk Analysis   │
         │       │                                        │
         │  Test Case Generator → Test Cases (+ negative)  │
         │       │                                        │
         │  Coverage Mapper → Coverage Matrix + Gaps       │
         └───────────────────────┬───────────────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │            TIER 2: BUILD                       │
         │                                                │
         │  Automation Agent → E2E Specs + Page Objects    │
         │  (Source Inspector → reads TSX before selectors)│
         │                                                │
         │  API Test Agent → API Test Specs                │
         │  (Auto-discovers 160+ endpoints from services)  │
         │                                                │
         │  Test Data Agent → Fixtures & Seed Data         │
         └───────────────────────┬───────────────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │            TIER 3: VERIFY                      │
         │                                                │
         │  Test Executor → Run & Classify Failures        │
         │       │                                        │
         │       ├─ SCRIPT_ISSUE → Test Healer             │
         │       │   (reads TSX source → fixes selectors)  │
         │       │                                        │
         │       └─ APP_BUG → Bug Reporter                 │
         │                     (structured bug reports)    │
         │       │                                        │
         │  Retest Agent → Verify Fixes, No Regressions    │
         └───────────────────────┬───────────────────────┘
                                 │
                    Pipeline Report → outputs/qa-orchestrator/
```

### Standalone Agent Usage
Every agent also works independently without the orchestrator:
- `/test-runner-agent` — All-in-one: run, diagnose, fix, escalate (legacy monolithic mode)
- `/test-executor` + `/test-healer` — Split mode: classify first, then fix with source awareness

## Project Structure

```
bmad-qa-agents/
├── BMAD.md                      # This file - master guide
├── agents/                      # Agent prompt definitions
│   ├── healthcare-domain-knowledge.md  # Shared US healthcare domain reference (all agents read this)
├── tasks/                       # Step-by-step task workflows
├── templates/                   # Output templates
├── checklists/                  # Testing checklists
├── project-docs/                # Project documents (input for MOM & User Stories agents)
│   ├── transcripts/             # Meeting transcripts
│   ├── recordings/              # Video recording references
│   ├── ba-workflows/            # BA workflow documents
│   ├── client-documents/        # Client-shared docs, specs
│   └── screenshots/             # Screenshots, wireframes
├── outputs/                     # Agent output files (each agent has its own folder)
│   ├── qa-orchestrator/         # Pipeline reports, context summaries
│   ├── mom-agent/               # MOM .md and .docx files
│   ├── user-stories-agent/      # User stories .md and .xlsx files
│   ├── qa-architect/            # Test strategy documents
│   ├── test-case-generator/     # Test case documents
│   ├── automation-agent/        # Test reports and coverage summaries
│   ├── api-test-agent/          # API inventory and coverage reports
│   ├── bug-reporter/            # Bug reports and summaries
│   ├── test-data-agent/         # Data model docs and inventories
│   ├── retest-agent/            # Retest sweep reports
│   ├── test-runner-agent/       # Test execution reports and fix logs
│   ├── test-executor/           # Failure manifests (JSON)
│   ├── test-healer/             # Fix reports
│   ├── coverage-mapper/         # Coverage matrices
│   ├── workflow-agent/          # Role-based workflow test cases (XLSX) and automation reports
│   └── srs-agent/               # SRS documents
└── automation/                  # Playwright framework
    ├── playwright.config.js
    ├── package.json
    ├── tests/                   # Test files
    ├── pages/                   # Page Object Models
    ├── fixtures/                # Test fixtures
    ├── utils/                   # Helper utilities
    ├── config/                  # Agent config files
    │   └── qa-retest-config.json # Retest agent configuration
    └── reports/                 # Test reports
```

## Quick Start

### Option A: Full Pipeline (Recommended)
1. Open this project in VSCode with Claude Code
2. Run: `/qa-orchestrator Patient full`
3. The orchestrator reads source code, chains all agents, and produces a pipeline report

### Option B: Individual Agents
1. Open this project in VSCode with Claude Code
2. Pick the agent you need from the table above
3. Run its slash command (e.g., `/automation-agent Patient`)

### Option C: Quick Test Verify
1. Already have test specs written? Just verify them:
2. Run: `/qa-orchestrator Patient quick`
3. This runs Test Executor → Test Healer → Bug Reporter (skips planning and building)

### Example Workflows
```
# Full QA for Patient module (Plan + Build + Verify)
/qa-orchestrator Patient full

# Generate API tests for Billing endpoints
/qa-orchestrator Billing api-only

# Just run and heal existing E2E tests
/qa-orchestrator Encounter quick

# Generate test cases for a new feature
/test-case-generator Scheduling

# Fix a specific failing test
/test-healer outputs/test-executor/failure-manifest.json

# Generate role-based workflow test cases + automation
/workflow-agent Provider

# Generate workflows for all roles
/workflow-agent All
```
