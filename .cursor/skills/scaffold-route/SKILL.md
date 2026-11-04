---
name: "Route Scaffolder"
description: "Adds new pages and routes to SEP Frontend. Use when the user asks to 'add a new page', 'create a route', 'add a new view', 'scaffold a page', 'create a new screen', or 'add a new feature view'. Also use when creating new feature views for the portal."
---

# Route Scaffolding Skill

Follow these steps in order when adding a new page/route to the SEP Frontend project.

## Required Rules

Before proceeding, ensure these rules from `.cursor/rules/` are loaded. If not auto-loaded via globs, read them:
- `routing.mdc`
- `react-19-patterns.mdc`
- `auth-guard.mdc` (if route is protected)
- `testing.mdc` (if creating tests)

## Decision Framework (Design First)

Before creating files, evaluate these route-level decisions:

### Decision 1: Does this route need authentication?

- Protected business flow → wrap route element with `<AuthGuard>`
- Public auth/support page → render component without `<AuthGuard>`

### Decision 2: Does the view need a state machine?

- Multi-step workflow or strict transition logic → add `machines/{viewName}Machine.js`
- Simple display/filtering flow → keep local hooks/state

### Decision 3: Should data load through route or component logic?

- Route-critical initial data and navigation-coupled fetches → prefer route-level loading
- Local interactions and incremental fetches → component-level hooks/services

### Decision 4: Does this route need custom error handling?

- Domain-specific failure UX → define dedicated error boundary behavior for the view
- Standard route failure behavior → rely on router-level `errorElement`

## Step 1: Create the View Folder

Create the view component under `src/views/{ViewName}/`:

```
src/views/{ViewName}/
├── {ViewName}.jsx
├── {ViewName}.css
└── {ViewName}.test.jsx
```

If the view has sub-components, create a `components/` subfolder:
```
src/views/{ViewName}/
├── {ViewName}.jsx
├── {ViewName}.css
├── {ViewName}.test.jsx
└── components/
    └── {SubComponent}/
        ├── {SubComponent}.jsx
        └── {SubComponent}.test.jsx
```

If the view needs a state machine, create a `machines/` subfolder:
```
src/views/{ViewName}/
├── machines/
│   ├── {viewName}Machine.js
│   └── {viewName}Machine.test.js
```

## Step 2: Create the View Component

```jsx
import "./ViewName.css";

const ViewName = () => {
  return (
    <div className="view-name-container" data-testid="view-name">
      <h1>View Title</h1>
      {/* View content */}
    </div>
  );
};

export default ViewName;
```

Requirements:
- Default export the component
- Add `data-testid` for testing
- Use a descriptive wrapper className

## Step 3: Add the Route to `router.jsx`

Open `src/routers/router.jsx` and:

1. Import the component at the top:
   ```jsx
   import ViewName from "../views/ViewName/ViewName";
   ```

2. Add the route object inside the `children` array:
   ```jsx
   {
     path: "/view-name",
     element: (
       <AuthGuard>
         <ViewName />
       </AuthGuard>
     ),
   }
   ```

3. If the route is public (no auth needed), omit `<AuthGuard>`:
   ```jsx
   {
     path: "/public-view",
     element: <ViewName />,
   }
   ```

## Step 4: Create the Test File

```jsx
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import ViewName from "./ViewName";

vi.mock("../../providers/useNotifications", () => ({
  useNotifications: () => ({
    isInitialized: true,
    initialize: vi.fn(),
  }),
}));

describe("ViewName", () => {
  it("renders without crashing", () => {
    render(
      <BrowserRouter>
        <ViewName />
      </BrowserRouter>
    );
    expect(screen.getByTestId("view-name")).toBeInTheDocument();
  });
});
```

## Step 5: Verify

- Confirm the route path does not conflict with existing routes
- Confirm imports in `router.jsx` use the correct relative path
- If protected, confirm `AuthGuard` import is already present in `router.jsx`
