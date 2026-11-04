---
name: "Skill Router"
description: "Routes user prompts to the most relevant SEP Frontend skill(s). Use this whenever a prompt could involve UI/component work, routes, services/API integrations, testing, or PR drafting. Identify one or more matching skills and read them before implementation."
---

# Skill Router

Use this skill as a meta-dispatcher. For each user prompt, classify intent and activate the right skill set before writing code.

## Step 1: Classify Prompt Intent

Detect one or more intents from the prompt:

| Intent | Typical keywords/phrases | Skill(s) to activate |
|---|---|---|
| UI/component work | component, UI, form field, section, modal, button, layout, style | `scaffold-component/SKILL.md` |
| Routing/navigation | route, page, screen, path, navigation, URL | `scaffold-route/SKILL.md` |
| Service/API work | API, endpoint, fetch, integration, mapper, backend data | `scaffold-service/SKILL.md` |
| Testing work | test, coverage, unit test, integration test, mock | `scaffold-test/SKILL.md` |
| PR summary work | PR, pull request, changelog, summarize changes, release notes | `pr-description/SKILL.md` |

## Step 2: Ensure Required Rules Are Loaded

After identifying intent, also ensure these rules from `.cursor/rules/` are active for each domain. If they were not auto-loaded via globs, read them explicitly:

| Intent | Rules to ensure are loaded |
|---|---|
| UI/component work | `react-19-patterns.mdc`, `modus-components.mdc`, `form-sections.mdc` |
| Routing/navigation | `routing.mdc`, `react-19-patterns.mdc` |
| Service/API work | `services-api.mdc` |
| Testing work | `testing.mdc` |
| Auth-related work | `auth-guard.mdc` |
| Notification work | `notifications.mdc` |
| State machine work | `xstate-machines.mdc` |
| PR/commit work | `commit-conventions.mdc` |

Always-on rules (`project-context.mdc`, `coding-standards.mdc`) are already loaded.

## Step 3: Activate Matching Skills

- Single-intent prompt → read exactly one matching skill
- Multi-intent prompt → read all relevant skills and execute in dependency order:
  1. route/service changes
  2. component changes
  3. tests
  4. PR summary

## Step 4: Resolve Ambiguity

If prompt is broad or underspecified:

1. Infer likely primary intent from changed files and user wording
2. Apply the highest-confidence skill first
3. If two skills are equally likely, ask one concise clarifying question

## Step 5: Fallback Behavior

If no strong skill match exists:

- Proceed using only `.cursor/rules/*.mdc` guidance
- Keep implementation minimal and pattern-compliant
- Do not force a skill when confidence is low

## Step 6: Combination Examples

- "Add a new claim page and wire backend data with tests"  
  → `scaffold-route` + `scaffold-service` + `scaffold-test`
- "Add helper text to warranty form and verify behavior"  
  → `scaffold-component` + `scaffold-test`
- "Summarize this branch for PR"  
  → `pr-description`
