# Cursor AI Rules & Skills — SEP Frontend

This document describes the AI-assisted development setup for the Smart Entry Portal Frontend. It covers what rules and skills exist, how they are triggered, what data belongs in each, and how to maintain them as the codebase grows.

---

## Table of Contents

- [Overview](#overview)
- [Directory Structure](#directory-structure)
- [How Rules and Skills Differ](#how-rules-and-skills-differ)
- [How Auto-Picking Works](#how-auto-picking-works)
- [Rules Reference](#rules-reference)
  - [Always-On Rules](#always-on-rules)
  - [Glob-Triggered Rules](#glob-triggered-rules)
  - [Description-Triggered Rules](#description-triggered-rules)
- [Skills Reference](#skills-reference)
  - [Skill Router (Meta-Skill)](#skill-router-meta-skill)
  - [Domain Skills](#domain-skills)
  - [Skill Assets](#skill-assets)
- [How Rules and Skills Work Together](#how-rules-and-skills-work-together)
- [Maintaining as the Repository Grows](#maintaining-as-the-repository-grows)
  - [When to Update Existing Rules](#when-to-update-existing-rules)
  - [When to Create New Rules](#when-to-create-new-rules)
  - [When to Update Existing Skills](#when-to-update-existing-skills)
  - [When to Create New Skills](#when-to-create-new-skills)
  - [Keeping the Skill Router in Sync](#keeping-the-skill-router-in-sync)
  - [Keeping Skill Assets Up to Date](#keeping-skill-assets-up-to-date)
- [Checklist for Contributors](#checklist-for-contributors)
- [Troubleshooting](#troubleshooting)

---

## Overview

The `.cursor/` directory contains two types of AI configuration:

| Type | Purpose | Analogy |
|------|---------|---------|
| **Rules** (`.cursor/rules/*.mdc`) | Code patterns, syntax constraints, and best practices the AI must follow | A style guide pinned to the wall |
| **Skills** (`.cursor/skills/*/SKILL.md`) | Step-by-step procedures, design decision frameworks, and scaffolding workflows | A recipe book on the shelf |

Rules are **passive context** — they tell the AI *how* to write code.
Skills are **active procedures** — they tell the AI *what steps to take* when building something.

---

## Directory Structure

```
.cursor/
├── rules/                              # Code pattern rules (.mdc files)
│   ├── project-context.mdc             # Always on — project architecture overview
│   ├── coding-standards.mdc            # Always on — general coding conventions
│   ├── react-19-patterns.mdc           # Glob — React/JSX patterns
│   ├── modus-components.mdc            # Glob — Trimble Modus component library usage
│   ├── routing.mdc                     # Glob — React Router v7 patterns
│   ├── xstate-machines.mdc             # Glob — XState v5 state machine rules
│   ├── form-sections.mdc              # Glob — FormSection component architecture
│   ├── services-api.mdc               # Glob — API service and DataMapper patterns
│   ├── testing.mdc                    # Glob — Vitest and Testing Library patterns
│   ├── auth-guard.mdc                 # Glob — Authentication/authorization patterns
│   ├── notifications.mdc             # Glob — Notification system patterns
│   └── commit-conventions.mdc        # Description — Conventional Commits format
│
└── skills/                            # Procedural skills (SKILL.md + assets)
    ├── skill-router/
    │   └── SKILL.md                   # Meta-skill: routes prompts to other skills
    ├── scaffold-component/
    │   ├── SKILL.md                   # How to create React components
    │   └── references/
    │       └── formsection-catalog.md # Inventory of existing FormSection wrappers
    ├── scaffold-route/
    │   └── SKILL.md                   # How to add pages and routes
    ├── scaffold-service/
    │   └── SKILL.md                   # How to create API service modules
    ├── scaffold-test/
    │   ├── SKILL.md                   # How to generate test files
    │   └── assets/
    │       └── test-template.md       # Copy-paste test boilerplate
    └── pr-description/
        ├── SKILL.md                   # How to write PR descriptions
        └── assets/
            └── pr-template.md         # PR description template
```

---

## How Rules and Skills Differ

| Aspect | Rules (`.mdc`) | Skills (`SKILL.md`) |
|--------|---------------|---------------------|
| **Contains** | Syntax patterns, import conventions, prohibited patterns, code structure constraints | Decision frameworks, step-by-step procedures, folder scaffolding instructions, design trade-offs |
| **Triggered by** | `alwaysApply`, file `globs`, or `description` matching | Skill `description` matching + Skill Router dispatch |
| **Loaded as** | Background context injected into the AI's working memory | Procedural instructions the AI reads and follows step-by-step |
| **Example content** | "Use `useActionState` for form submissions", "Do NOT use `React.forwardRef()`" | "Step 1: Check if a Modus component exists. Step 2: Determine component location. Step 3: Create the file..." |
| **When to add data here** | A new coding pattern, API convention, or prohibited practice applies across files | A new multi-step workflow needs to be standardized (new domain, new integration pattern) |

**Rule of thumb:** If you can express it as "always do X / never do Y", it belongs in a rule. If it requires "first check A, then decide B, then create C", it belongs in a skill.

---

## How Auto-Picking Works

The system uses three layers to ensure the right context is loaded for every prompt:

### Layer 1: Cursor's Built-In Mechanisms

Cursor loads rules automatically based on three frontmatter fields in each `.mdc` file:

| Mechanism | Frontmatter | How It Works | Reliability |
|-----------|-------------|--------------|-------------|
| **Always Apply** | `alwaysApply: true` | Loaded for every prompt, regardless of context | Guaranteed |
| **Glob Match** | `globs: ["src/**/*.jsx"]` | Loaded when a file matching the pattern is open or being edited | High (requires matching file in editor) |
| **Description Match** | `description: "Use when..."` | Loaded when the prompt text semantically matches the description | Medium (depends on prompt wording) |

### Layer 2: Enriched Description Triggers

Every glob-based rule also has a rich `description` field with explicit action phrases that match natural user prompts. This creates a fallback: even if no matching file is open, the rule can still activate via semantic matching.

Example from `testing.mdc`:
```
description: "Use when writing, modifying, or reviewing tests, test files, mocks,
or test utilities. Apply when the user mentions 'test', 'coverage', 'unit test',
'mock', 'vitest', 'testing library', 'assert', 'verify behavior', or 'add tests'."
```

### Layer 3: Skill Router + Required Rules

The `skill-router` meta-skill acts as a centralized dispatcher. It is triggered on every prompt via `project-context.mdc` (which is `alwaysApply: true`). When it identifies a matching skill, it also instructs the AI to load associated rules that may not have been auto-loaded.

Each individual skill also declares its own **"Required Rules"** section, creating a redundant safety net.

**Flow for any prompt:**

```
User types a prompt
       │
       ▼
┌─────────────────────────┐
│ Layer 1: alwaysApply     │──→ project-context.mdc, coding-standards.mdc (always loaded)
│ Layer 1: glob match      │──→ rules matching open files (if any)
│ Layer 1: description     │──→ rules matching prompt keywords
└─────────────────────────┘
       │
       ▼
┌─────────────────────────┐
│ Layer 2: skill-router    │──→ classifies prompt intent
│   (via project-context)  │──→ maps intent → skill(s) + required rules
└─────────────────────────┘
       │
       ▼
┌─────────────────────────┐
│ Layer 3: skill reads     │──→ skill's "Required Rules" section
│   its own required rules │──→ loads any still-missing rules
└─────────────────────────┘
       │
       ▼
   AI proceeds with full context
```

---

## Rules Reference

### Always-On Rules

These load for every prompt. They provide foundational context the AI always needs.

#### `project-context.mdc`

| Field | Value |
|-------|-------|
| **Trigger** | `alwaysApply: true` |
| **Scope** | Project architecture, tech stack, provider hierarchy, entry points, config access, API route enums |
| **Also contains** | Skill Routing trigger — instructs the AI to evaluate `skill-router/SKILL.md` for every prompt |

**What belongs here:** High-level architectural facts that apply universally — stack versions, folder conventions, provider order, config access patterns. Update when the tech stack changes, a new provider is added to the hierarchy, or a new API route domain is introduced in `apiRoutes.js`.

#### `coding-standards.mdc`

| Field | Value |
|-------|-------|
| **Trigger** | `alwaysApply: true` |
| **Scope** | DRY principle, early returns, naming conventions (`handle*` prefix), accessibility requirements, import/export conventions, ESLint config notes |

**What belongs here:** Universal coding conventions that apply to every file in the project. Update when team coding standards evolve, new linting rules are enforced, or naming conventions change.

---

### Glob-Triggered Rules

These load when a matching file is open or being edited. They also have enriched `description` fields for semantic fallback matching.

#### `react-19-patterns.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `src/**/*.jsx`, `src/**/*.tsx` |
| **Description triggers** | "build UI", "add a component", "create a form", "update a view", "refactor a component", React hooks, refs, rendering logic |
| **Scope** | React 19 hooks (`useActionState`, `useTransition`, `use()`), ref-as-prop pattern (no `forwardRef`), Web Component interop, component structure rules, existing SEP patterns for data fetching |

**What belongs here:** React version-specific syntax and hook patterns. Update when React version changes, new hooks are adopted, or existing fetching patterns evolve.

#### `modus-components.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `src/components/**/*.jsx`, `src/components/**/*.css` |
| **Description triggers** | "Modus", "design system", "component library", "UI element", "form input", "add a button", "style a component" |
| **Scope** | Modus import patterns (`@trimble-oss/moduswebcomponents-react`), React 19 property passing, custom event handling, prohibitions against unnecessary wrappers |

**What belongs here:** Modus component library import conventions and interop rules. Update when the Modus library releases breaking changes, new components are added, or wrapper conventions change.

#### `form-sections.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `src/components/common/FormSection*/**/*.jsx`, `src/components/ticketsegments/**/data/*GridFields.jsx`, `src/components/ticketsegments/**/conditions/*Conditions.js`, `src/components/ticketsegments/**/utils/*Utils.jsx`, `src/components/ticketsegments/**/*.jsx` |
| **Description triggers** | "form field", "FormSection", "warranty form", "add input", "add field", "condition matrix", "grid fields", "ticketsegment" |
| **Scope** | FormSection component catalog (14 wrappers), common props pattern, condition matrix integration, architecture overview |

**What belongs here:** The inventory of existing FormSection wrappers and their props contracts. Update when a new `FormSection*` wrapper is created, existing wrappers gain new props, or the condition matrix pattern changes.

#### `routing.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `src/routers/**/*.jsx`, `src/routers/**/*.js` |
| **Description triggers** | "add a page", "create a route", "navigate to", "redirect", "protect a route", "add a new view" |
| **Scope** | `createBrowserRouter` usage, route object pattern with `AuthGuard`, navigation hooks (`useNavigate`, `useLocation`, `useSearchParams`), prohibited legacy patterns |

**What belongs here:** Router configuration syntax and navigation patterns. Update when React Router version changes, route guarding patterns evolve, or new navigation patterns are introduced.

#### `xstate-machines.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `**/machines/**/*.js` |
| **Description triggers** | "XState", "state machine", "machine state", "transition", "warranty flow", "ticket review flow", "multi-step" |
| **Scope** | XState v5 `createMachine` syntax, prohibited v4 patterns (`services` → `actors`, destructured `assign` signature), `useMachine` hook usage |

**What belongs here:** XState version-specific syntax constraints. Update when XState version changes, new machine patterns are adopted, or new machines are created that introduce novel patterns.

#### `services-api.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `src/services/**/*.js` |
| **Description triggers** | "API", "service", "endpoint", "fetch data", "data mapper", "backend", "integration", "tokenService" |
| **Scope** | Service module structure, `tokenService` + `prod-config` + `API_ROUTES` dependency trio, standard service pattern with error handling, DataMapper conventions, HTTP status handling |

**What belongs here:** API service boilerplate patterns and error handling conventions. Update when the auth pattern changes, new HTTP status handling is standardized, or the DataMapper convention evolves.

#### `testing.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `**/*.test.jsx`, `**/*.test.js` |
| **Description triggers** | "test", "coverage", "unit test", "mock", "vitest", "testing library", "assert", "verify behavior", "add tests" |
| **Scope** | Vitest 3.x stack details, file conventions, mock patterns (modules, XState, fetch, notifications), test utility imports from `src/test-utils/`, routing in tests |

**What belongs here:** Testing framework conventions, mock patterns, and shared test utility references. Update when test utilities change, new mock patterns are established, or the testing stack is upgraded.

#### `auth-guard.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `src/auth/**/*.jsx`, `src/auth/**/*.js`, `src/guard/**/*.jsx`, `src/guard/**/*.js` |
| **Description triggers** | "auth", "login", "token", "guard", "permission", "unauthorized", "redirect to login", "protected route" |
| **Scope** | `AuthGuard` wrapping pattern, `tokenService` methods, permission checking utilities, storage wrappers, prohibitions against bypassing auth |

**What belongs here:** Auth flow coding patterns and security constraints. Update when the authentication mechanism changes, new permission patterns are added, or token storage strategy changes.

#### `notifications.mdc`

| Field | Value |
|-------|-------|
| **Globs** | `src/providers/**/*.js`, `src/providers/**/*.jsx` |
| **Description triggers** | "toast", "notification", "alert", "polling", "notify user", "useNotifications" |
| **Scope** | `useNotifications()` hook consumption, centralized polling in `NotificationProvider`, prohibitions against duplicate notification systems, `initialize(userId)` call pattern |

**What belongs here:** Notification system consumption patterns. Update when the notification provider API changes, new notification types are added, or polling behavior is modified.

---

### Description-Triggered Rules

These have no file globs and rely entirely on prompt intent matching.

#### `commit-conventions.mdc`

| Field | Value |
|-------|-------|
| **Trigger** | `description` only (no globs, `alwaysApply: false`) |
| **Description triggers** | "commit code", "generate a commit message", "prepare changes for version control", "create a git commit" |
| **Scope** | Conventional Commits format (`type(scope): subject`), type definitions (`feat`, `fix`, `refactor`, etc.), scope list, imperative mood rules, JIRA ticket references |

**What belongs here:** Git commit message formatting rules. Update when commit conventions change, new scopes are introduced, or CI/CD enforces new commit message requirements.

---

## Skills Reference

### Skill Router (Meta-Skill)

**File:** `.cursor/skills/skill-router/SKILL.md`

The Skill Router is the only skill that runs on every prompt. It is triggered by a directive in `project-context.mdc` (which is `alwaysApply: true`).

**What it does:**
1. Classifies the prompt into one or more intents (UI work, routing, services, testing, PR)
2. Maps each intent to the required rules that should be loaded
3. Activates the matching skill(s) in dependency order
4. Resolves ambiguity when multiple skills could apply
5. Falls back to rules-only guidance when no skill matches

**Intent-to-Skill-and-Rules mapping:**

| Intent | Skill(s) Activated | Rules Ensured |
|--------|-------------------|---------------|
| UI/component work | `scaffold-component` | `react-19-patterns`, `modus-components`, `form-sections` |
| Routing/navigation | `scaffold-route` | `routing`, `react-19-patterns` |
| Service/API work | `scaffold-service` | `services-api` |
| Testing work | `scaffold-test` | `testing` |
| Auth-related work | *(handled by other skills)* | `auth-guard` |
| Notification work | *(handled by other skills)* | `notifications` |
| State machine work | *(handled by other skills)* | `xstate-machines` |
| PR/commit work | `pr-description` | `commit-conventions` |

**When to update:** When a new skill is created, a new intent category emerges, or the rule associations for an intent change.

---

### Domain Skills

#### `scaffold-component` — Component Scaffolding

**File:** `.cursor/skills/scaffold-component/SKILL.md`

| Field | Value |
|-------|-------|
| **Triggered by** | "create a component", "build a UI element", "add a form section", "scaffold a new component", "add a new input type", adding visual elements to warranty/ticket views |
| **Required Rules** | `react-19-patterns`, `modus-components`, `form-sections`, `testing` (if tests) |

**Contains:**
- Decision framework: does it exist already? What type? What state pattern? Where should it live?
- **General UI Component Path** — steps 1–6 for standard components (check Modus, check FormSection catalog, determine location, create JSX/CSS/test)
- **Warranty Form Section Path** — steps 1–6 for data-driven warranty form fields (GridFields metadata, condition matrix, field handlers, FormSection wrapper rendering, machine integration)

**When to update:** When a new component pattern emerges (e.g., a "dashboard widget" pattern), when the warranty form architecture changes, or when new FormSection wrappers are created (also update `references/formsection-catalog.md`).

#### `scaffold-route` — Route Scaffolding

**File:** `.cursor/skills/scaffold-route/SKILL.md`

| Field | Value |
|-------|-------|
| **Triggered by** | "add a new page", "create a route", "add a new view", "scaffold a page", "create a new screen", "add a new feature view" |
| **Required Rules** | `routing`, `react-19-patterns`, `auth-guard` (if protected), `testing` (if tests) |

**Contains:**
- Decision framework: needs auth? Needs state machine? Route-level vs component-level data loading? Custom error handling?
- Steps 1–5: Create view folder structure, create view component, add route to `router.jsx`, create test file, verify

**When to update:** When the routing pattern changes (e.g., adding nested layouts, lazy loading routes), when new route-level features are introduced, or when the base branch or error boundary strategy changes.

#### `scaffold-service` — Service Scaffolding

**File:** `.cursor/skills/scaffold-service/SKILL.md`

| Field | Value |
|-------|-------|
| **Triggered by** | "add a service", "create an API call", "add a new endpoint", "create a data mapper", "connect to an API", "add a new API integration", "create a backend service layer" |
| **Required Rules** | `services-api`, `testing` (if tests) |

**Contains:**
- Decision framework: Does the API domain exist? Need a DataMapper? Which error scenarios? Pagination?
- Steps 1–5: Add API route enum, create service folder, write service module (with full code pattern), create test file, create DataMapper if needed

**When to update:** When the API authentication pattern changes, when a new base URL strategy is introduced, when the DataMapper convention evolves, or when new API domains are added to `apiRoutes.js`.

#### `scaffold-test` — Test Generation

**File:** `.cursor/skills/scaffold-test/SKILL.md`

| Field | Value |
|-------|-------|
| **Triggered by** | "write tests", "add test coverage", "create a test file", "test this component", "add unit tests", "write test cases", "increase code coverage" |
| **Required Rules** | `testing`, plus the domain rule for the file being tested (e.g., `modus-components` for component tests, `services-api` for service tests) |

**Contains:**
- Decision framework: Which test categories? What to mock vs keep real? Shared test utilities vs custom setup?
- Steps 1–6: Analyze source file, determine test file type, set up test file, write test categories (rendering/interaction/state/edge cases), apply mock patterns, verify

**When to update:** When new mock patterns are established, when `src/test-utils/` utilities change, or when the testing strategy evolves (e.g., adding integration tests, E2E patterns).

#### `pr-description` — PR Description Generation

**File:** `.cursor/skills/pr-description/SKILL.md`

| Field | Value |
|-------|-------|
| **Triggered by** | "write a PR description", "generate PR", "summarize changes for review", "create a pull request", "prepare PR", "write PR summary" |
| **Required Rules** | `commit-conventions` |

**Contains:**
- Steps 1–5: Analyze changes (git commands), categorize by domain, generate description using template, apply commit conventions for title, present the result

**When to update:** When the PR template changes, when the base branch changes (currently `develop`), or when new domain categories emerge.

---

### Skill Assets

Skills can include supporting files in their directories:

| Asset | Location | Purpose |
|-------|----------|---------|
| `formsection-catalog.md` | `scaffold-component/references/` | Inventory of all existing FormSection wrapper components with paths and prop contracts |
| `test-template.md` | `scaffold-test/assets/` | Copy-paste Vitest test boilerplate with common mock patterns |
| `pr-template.md` | `pr-description/assets/` | PR description markdown template with section placeholders |

**When to update assets:**
- `formsection-catalog.md` — whenever a new `FormSection*` component is created or an existing one's API changes
- `test-template.md` — whenever the standard mock setup or test boilerplate changes
- `pr-template.md` — whenever the PR review process requires new sections

---

## How Rules and Skills Work Together

Here is what happens for a typical multi-intent prompt:

**Prompt:** *"Add a helper text below serial number in warranty claim, keep existing UI style and add tests"*

```
1. Always-on rules load automatically:
   → project-context.mdc (has skill routing trigger)
   → coding-standards.mdc

2. project-context.mdc triggers skill-router:
   → Classifies intent: UI/component work + testing work
   → Maps to skills: scaffold-component + scaffold-test
   → Maps to rules: react-19-patterns, modus-components, form-sections, testing

3. Description matching (Layer 2) may also catch:
   → form-sections.mdc (matches "warranty claim")
   → testing.mdc (matches "add tests")
   → modus-components.mdc (matches "UI style")

4. scaffold-component/SKILL.md is read:
   → Its "Required Rules" section confirms react-19-patterns,
     modus-components, form-sections are loaded
   → Decision framework runs: component exists? type? state? location?
   → Warranty Form Section Path is followed

5. scaffold-test/SKILL.md is read:
   → Its "Required Rules" section confirms testing.mdc is loaded
   → Decision framework runs: test categories? mock strategy?
   → Test file is generated

6. All code follows patterns from the loaded rules
```

---

## Maintaining as the Repository Grows

### When to Update Existing Rules

| Trigger | Action | Example |
|---------|--------|---------|
| New coding convention adopted | Add to `coding-standards.mdc` | Team decides to enforce `const` over `let` |
| React version upgrade | Update `react-19-patterns.mdc` | React 20 introduces new hooks |
| Modus library upgrade | Update `modus-components.mdc` | New Modus components available |
| New FormSection wrapper created | Add to `form-sections.mdc` catalog table | `FormSectionSwitch` added |
| New API route domain added | Add to `services-api.mdc` enum example | `INVENTORY_MANAGEMENT` added to `apiRoutes.js` |
| New XState pattern adopted | Update `xstate-machines.mdc` | Actor-based patterns introduced |
| Test utility added/changed | Update `testing.mdc` | New helper in `testHelpers.js` |
| Auth mechanism changed | Update `auth-guard.mdc` | Switch from PKCE to device code flow |
| Notification API changed | Update `notifications.mdc` | New notification types added |
| Commit format changed | Update `commit-conventions.mdc` | New scopes or types required |

### When to Create New Rules

Create a new `.mdc` rule file when:

1. **A new domain-specific coding pattern emerges** that doesn't fit existing rules. Example: if the project adopts WebSocket connections, create `websockets.mdc` with connection patterns, reconnection logic, and message handling conventions.

2. **A new file type or directory is introduced** that has its own conventions. Example: if GraphQL is adopted, create `graphql.mdc` with query/mutation patterns.

3. **A technology is upgraded to a version with breaking syntax changes.** Sometimes updating the existing rule is sufficient, but if the scope is large enough, a new rule may be cleaner.

**New rule checklist:**
- [ ] Set appropriate `alwaysApply`, `globs`, and/or `description` in frontmatter
- [ ] Write a rich `description` with explicit trigger phrases
- [ ] Keep content focused on patterns and prohibitions (not procedures)
- [ ] Add the rule to the Skill Router's intent-to-rules mapping table
- [ ] Update this documentation file

### When to Update Existing Skills

| Trigger | Action |
|---------|--------|
| New step added to a workflow | Add step to the relevant `SKILL.md` |
| New design decision discovered | Add decision to the "Decision Framework" section |
| Required rules for a skill change | Update the "Required Rules" section |
| A step's code template changes | Update the code example in the skill |
| An asset file becomes stale | Update the asset in the skill's `assets/` or `references/` directory |

### When to Create New Skills

Create a new `SKILL.md` when:

1. **A new multi-step workflow needs standardization.** Example: if the team starts building dashboard widgets with a specific widget registration process, create `scaffold-widget/SKILL.md`.

2. **A new integration pattern has design decisions.** Example: if the project adds a real-time collaboration feature, create `scaffold-realtime/SKILL.md` with decisions about WebSocket vs SSE, reconnection strategy, and conflict resolution.

3. **A repeated manual process can be codified.** Example: if database migrations require specific steps, create `run-migration/SKILL.md`.

**New skill checklist:**
- [ ] Create `skill-name/SKILL.md` under `.cursor/skills/`
- [ ] Add frontmatter with `name` and `description` (with trigger phrases)
- [ ] Add a "Required Rules" section listing associated `.mdc` rules
- [ ] Add a "Decision Framework" section with numbered design decisions
- [ ] Add numbered steps with code templates
- [ ] Create `assets/` or `references/` subdirectories for supporting files if needed
- [ ] Add the skill to the Skill Router's intent mapping table (Step 1)
- [ ] Add the skill's associated rules to the Skill Router's rules mapping table (Step 2)
- [ ] Update this documentation file

### Keeping the Skill Router in Sync

The Skill Router (`skill-router/SKILL.md`) is the central dispatch table. It must be updated whenever:

- A new skill is created → add a row to the Step 1 intent table
- A new rule is created that should be associated with a skill → add to the Step 2 rules table
- An existing skill's trigger phrases change → update the keywords column
- A new combination example is discovered → add to Step 6

**The Skill Router should always reflect the complete, current inventory of skills and their rule dependencies.**

### Keeping Skill Assets Up to Date

| Asset | Update Trigger |
|-------|---------------|
| `formsection-catalog.md` | New `FormSection*` component is created in `src/components/common/` |
| `test-template.md` | Standard mock setup changes or new test patterns are established |
| `pr-template.md` | PR review process requires new sections or the template format changes |

---

## Checklist for Contributors

When making changes to the codebase that could affect AI context:

- [ ] **New component pattern?** → Update `modus-components.mdc` or `form-sections.mdc` with the new pattern. If it's a new FormSection wrapper, also update `formsection-catalog.md`.
- [ ] **New view/page added?** → Verify `routing.mdc` still reflects current route patterns. No need to list every route, but ensure the pattern example is current.
- [ ] **New API domain?** → Add the route key to the `services-api.mdc` enum example. If there's a DataMapper, note the convention.
- [ ] **New state machine?** → Verify `xstate-machines.mdc` patterns still apply. If a new pattern was introduced, document it.
- [ ] **New test utility?** → Add it to the `testing.mdc` utilities table and update `test-template.md` if the boilerplate changes.
- [ ] **New provider added?** → Update `project-context.mdc` provider hierarchy if the order matters.
- [ ] **Tech stack upgrade?** → Update the relevant rule file(s) with new syntax and prohibited legacy patterns.
- [ ] **New multi-step workflow?** → Consider creating a new skill and adding it to the Skill Router.

---

## Troubleshooting

### Rules not loading for a prompt

**Symptom:** The AI generates code that violates a rule you expected to be active.

**Possible causes:**
1. No file matching the rule's `globs` was open in the editor
2. The prompt wording didn't match the rule's `description` triggers
3. The skill router didn't classify the intent correctly

**Fixes:**
- Open a relevant file before typing the prompt (activates glob matching)
- Use keywords from the rule's `description` in your prompt
- Check that the Skill Router's intent table has the correct rule association

### Skills not activating

**Symptom:** The AI implements something from scratch instead of following a skill's step-by-step procedure.

**Possible causes:**
1. The prompt wording didn't match the skill's `description` triggers
2. The `project-context.mdc` skill routing section was modified or removed
3. The Skill Router doesn't have an entry for the intent

**Fixes:**
- Include intent-rich keywords in your prompt (e.g., "create a component" instead of "add some UI")
- Verify `project-context.mdc` still contains the "Skill Routing" section
- Check the Skill Router's intent mapping table for gaps

### Too many rules loading (context bloat)

**Symptom:** AI responses are slow or seem confused by conflicting guidance.

**Possible cause:** Rules with overly broad `description` fields matching unrelated prompts.

**Fix:** Narrow the `description` triggers to be more specific. Remove generic phrases and keep only domain-specific keywords.

### Stale asset files

**Symptom:** AI uses outdated component catalogs or test templates.

**Fix:** Review and update files in `skills/*/assets/` and `skills/*/references/` whenever the source patterns change. Set a periodic review cadence (e.g., once per sprint).
