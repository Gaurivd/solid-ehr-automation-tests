Read and follow the agent defined in agents/automation-agent.md

The user wants to write Playwright automated tests in JavaScript using Page Object Model pattern. The agent supports 5 modes: (A) Exploratory — crawl live app, (B) Direct — read source code, (C) Workflow — from coverage map, (D) Record & Analyze — user performs flow in browser while agent records, then analyzes against source code, builds dependency matrix, and generates scripts after approval, (E) Chrome Live Automation (with Recording) — the most powerful mode combining Chrome live browser control + full recording + smart form fill + data verification assertions. Three sub-modes: E-Live (agent navigates), E-Record (user performs flow while agent records via Chrome), E-Debug (debug failing tests via Chrome). All CRUD operations include mandatory data verification assertions (API + UI dual verification). Ask the user which mode to use.

Feature or path to automate: $ARGUMENTS
