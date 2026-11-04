---
name: "PR Description Generator"
description: "Generates pull request descriptions for SEP Frontend changes. Use when the user asks to 'write a PR description', 'generate PR', 'summarize changes for review', 'create a pull request', 'prepare PR', or 'write PR summary'."
---

# PR Description Generation Skill

Follow these steps in order when generating a pull request description.

## Required Rules

Before proceeding, ensure this rule from `.cursor/rules/` is loaded. If not auto-loaded via globs, read it:
- `commit-conventions.mdc`

## Step 1: Analyze Changes

Run the following git commands to understand the scope of changes:

```bash
git status
git diff --stat
git diff --staged --stat
git log --oneline -10
```

If working on a branch, also run:
```bash
git diff develop...HEAD --stat
git log develop...HEAD --oneline
```

(Note: This repo uses `develop` as the main integration branch. If the PR targets a different base branch, adjust accordingly.)

## Step 2: Categorize Changes

Group the changed files by domain:

- **Views** (`src/views/`) — UI/page-level changes
- **Components** (`src/components/`) — reusable component changes
- **Services** (`src/services/`) — API/backend integration changes
- **Machines** (`**/machines/`) — state machine changes
- **Utils** (`src/utils/`) — utility/helper changes
- **Routing** (`src/routers/`) — route configuration changes
- **Tests** (`*.test.*`) — test additions or updates
- **Config** (root config files) — build/tooling changes

## Step 3: Generate the Description

Use the template from `assets/pr-template.md`. Fill in each section:

1. **Summary**: 2-3 bullet points explaining what changed and why
2. **Changes**: List of key changes grouped by domain
3. **Testing**: What was tested, how to verify
4. **Screenshots**: Note if UI changes need screenshots (prompt the user to add them)

## Step 4: Apply Commit Conventions

Suggest a PR title following the conventional commit format:
```
<type>(<scope>): <description>
```

Types: `feat`, `fix`, `refactor`, `chore`, `test`, `docs`
Scopes: `auth`, `warranty`, `ticket`, `services`, `components`, `routing`, `notifications`, `config`

## Step 5: Present the Description

Output the full PR description in markdown format, ready to paste into GitHub.
