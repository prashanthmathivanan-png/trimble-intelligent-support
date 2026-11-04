---
name: "Test Generator"
description: "Generates Vitest test files for SEP Frontend components and services. Use when the user asks to 'write tests', 'add test coverage', 'create a test file', 'test this component', 'add unit tests', 'write test cases', or 'increase code coverage'."
---

# Test Generation Skill

Follow these steps in order when creating tests for the SEP Frontend project.

## Required Rules

Before proceeding, ensure these rules from `.cursor/rules/` are loaded. If not auto-loaded via globs, read them:
- `testing.mdc`
- Also load the domain rule for the file being tested (e.g., `modus-components.mdc` for component tests, `services-api.mdc` for service tests, `xstate-machines.mdc` for machine tests)

## Decision Framework (Design First)

Before writing tests, decide on the test strategy for the target file:

### Decision 1: Which test categories matter most?

- UI component with user actions → prioritize interaction + rendering + accessibility states
- API/service module → prioritize error handling + request/response contract + auth edge cases
- Utility/pure logic module → prioritize edge-case matrix and deterministic output assertions

### Decision 2: What should be mocked vs real?

- Mock network, router, and external services by default
- Keep pure utility logic unmocked when possible
- Mock only at boundaries to avoid overfitting tests to internals

### Decision 3: Use shared test utilities or custom setup?

- Use `src/test-utils/` helpers when behavior matches existing patterns
- Use custom mocks only when domain behavior is unique and not represented by shared helpers

## Step 1: Analyze the Source File

Read the target file to understand:
- What it exports (default vs named exports)
- What props/parameters it accepts
- What dependencies it imports (services, hooks, contexts)
- What user interactions it handles
- What edge cases exist (empty states, errors, loading)

## Step 2: Determine Test File Type

- Components (`.jsx`) → create `.test.jsx`
- Services/utils (`.js`) → create `.test.js`
- Place the test file **co-located** in the same folder as the source

## Step 3: Set Up the Test File

Use the template from `assets/test-template.md` as a starting point. Key setup:

```jsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
// Import the component under test
import ComponentName from "./ComponentName";

// Mock dependencies
vi.mock("../../services/TokenService/tokenService", () => ({
  default: { getAuthHeader: vi.fn() },
}));

describe("ComponentName", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // tests go here
});
```

## Step 4: Write Test Categories

### Rendering Tests
- Verify the component renders without crashing
- Verify key UI elements are present
- Verify conditional rendering based on props

### Interaction Tests
- Test click handlers, form inputs, keyboard events
- Use `userEvent` for realistic interactions:
  ```jsx
  const user = userEvent.setup();
  await user.click(screen.getByText("Submit"));
  ```

### State Tests
- Test loading states, error states, empty states
- Test data display after successful fetch

### Edge Cases
- Empty/null/undefined props
- API error responses
- Disabled state behavior

## Step 5: Mock Patterns

### Mock Routing (for components using useNavigate/useLocation)
```jsx
import { BrowserRouter } from "react-router-dom";
render(<BrowserRouter><Component /></BrowserRouter>);
```

### Mock XState Machines
```jsx
vi.mock("@xstate/react", () => ({
  useMachine: vi.fn(() => [mockState, mockSend]),
}));
```

### Mock NotificationProvider
```jsx
vi.mock("../../providers/useNotifications", () => ({
  useNotifications: () => ({
    isInitialized: true,
    initialize: vi.fn(),
    state: { caseNumbers: [] },
  }),
}));
```

### Mock Fetch
```jsx
global.fetch = vi.fn(() =>
  Promise.resolve({
    ok: true,
    json: async () => ({ data: [] }),
  })
);
```

### Use Test Utilities
Import from `src/test-utils/`:
- `testHelpers.js` — `expectDataAttributes`, `createApiErrorTestSuite`, `waitForElement`
- `mockFactories.jsx` — `createMockFetchResponse`, `createMockModusComponent`, `createCommonBeforeEach`

## Step 6: Verify

- Run `vitest run {path-to-test}` to ensure tests pass
- Aim for meaningful coverage — test behavior, not implementation details
