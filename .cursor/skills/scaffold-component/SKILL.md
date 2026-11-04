---
name: "Component Scaffolder"
description: "Creates new React components for SEP Frontend. Use when the user asks to 'create a component', 'build a UI element', 'add a form section', 'scaffold a new component', 'create a new FormSection', or 'add a new input type'. Also use when adding visual elements to the warranty claim or ticket view."
---

# Component Scaffolding Skill

Follow these steps in order when creating a new component for the SEP Frontend project.

## Required Rules

Before proceeding, ensure these rules from `.cursor/rules/` are loaded. If not auto-loaded via globs, read them:
- `react-19-patterns.mdc`
- `modus-components.mdc`
- `form-sections.mdc`
- `testing.mdc` (if creating tests)

## Decision Framework (Design First)

Before scaffolding any files, make these design decisions in order.

### Decision 1: Does this component already exist?

- Check Modus MCP or current `@trimble-oss/moduswebcomponents-react` usage
- Check `references/formsection-catalog.md` for existing wrapper components
- If an equivalent exists, reuse or extend it instead of creating a duplicate

### Decision 2: What type of component is this?

- Warranty form field/section → use the **Warranty Form Section Path** (data-driven)
- Reusable input wrapper → `FormSection` component pattern
- Reusable generic UI → standard reusable component
- View-only display component → co-locate under the view folder

### Decision 3: What state pattern is needed?

- Local/simple UI state → local React state/hooks
- Multi-step deterministic workflow → XState machine
- Shared cross-component state → lift state or context pattern

### Decision 4: Where should it live?

- Reusable across views → `src/components/common/`
- Specific to one view → `src/views/{ViewName}/components/`
- Warranty segment-specific → `src/components/ticketsegments/`

---

## GENERAL UI COMPONENT PATH

### Step 1: Check Modus Library First

Before creating any UI element, check if the component already exists in the Trimble Modus design system:

1. **If a Modus MCP server is configured**: query it to search for the component by name or purpose
2. **Otherwise**: search the codebase for existing `@trimble-oss/moduswebcomponents-react` imports to see which Modus components are available. Look for patterns like `import { ModusWc* } from "@trimble-oss/moduswebcomponents-react"`

**If the component exists in Modus**: use the React wrapper directly. Do not create a custom version. Example:
```jsx
import { ModusWcButton } from "@trimble-oss/moduswebcomponents-react";
```

### Step 2: Check Existing FormSection Components

Read `references/formsection-catalog.md` in this skill's directory. It lists all existing FormSection wrapper components. If a similar one exists, extend or reuse it instead of creating a duplicate.

### Step 3: Determine Component Location

- **Reusable form input wrappers** → `src/components/common/FormSection{Name}/`
- **Reusable general components** → `src/components/common/{Name}/`
- **Warranty-specific segments** → `src/components/ticketsegments/{Name}/`
- **View-specific components** → `src/views/{ViewName}/components/{Name}/`

### Step 4: Create the Component File

Create `{ComponentName}.jsx` with this structure:

```jsx
import { ModusWcRelevantComponent } from "@trimble-oss/moduswebcomponents-react";
import "./{ComponentName}.css";

const ComponentName = ({ prop1, prop2, onAction, disabled }) => {
  const handleAction = (event) => {
    if (onAction) {
      onAction(event);
    }
  };

  return (
    <div className="component-name-wrapper" data-testid="component-name">
      {/* Use Modus components where possible */}
    </div>
  );
};

export default ComponentName;
```

Requirements:
- Use `handle` prefix for event handlers
- Add `data-testid` attributes for testing
- Add `aria-label` on interactive elements
- Accept `disabled` prop if the component has interactive elements
- Use a wrapping `<div>` with a descriptive `className`

### Step 5: Create the CSS File

Create `{ComponentName}.css` with scoped styles using the wrapper class name.

### Step 6: Create the Test File

Create `{ComponentName}.test.jsx` co-located in the same folder:

```jsx
import { render, screen } from "@testing-library/react";
import ComponentName from "./ComponentName";

describe("ComponentName", () => {
  const defaultProps = {
    // minimal required props
  };

  it("renders without crashing", () => {
    render(<ComponentName {...defaultProps} />);
    expect(screen.getByTestId("component-name")).toBeInTheDocument();
  });

  it("handles user interaction", async () => {
    const mockHandler = vi.fn();
    render(<ComponentName {...defaultProps} onAction={mockHandler} />);
    // test interaction
  });

  it("respects disabled state", () => {
    render(<ComponentName {...defaultProps} disabled />);
    // verify disabled behavior
  });
});
```

Use Vitest globals (`describe`, `it`, `expect`, `vi`) — no need to import them.

---

## WARRANTY FORM SECTION PATH

**Use this path when adding fields to the warranty claim form** (ticketsegments like ProductInformation, ProblemDescription, Requestor, Expenses).

SEP warranty form fields follow a strict data-driven architecture. **Do NOT create direct Modus component JSX for warranty fields.** Instead, scaffold the full warranty section pipeline:

### Step 1: Create the Ticketsegment Folder Structure

```
src/components/ticketsegments/{SectionName}/
├── {SectionName}.jsx                    # Main section component
├── {SectionName}.css                    # Section styles
├── data/
│   └── {SectionName}GridFields.jsx      # Field metadata array
├── conditions/
│   └── {SectionName}Conditions.js       # Visibility/required rules (condition matrix)
├── utils/
│   └── {SectionName}Utils.jsx           # Field-specific handlers (onChange, onBlur, etc.)
└── components/                          # Optional: custom sub-components
```

### Step 2: Define Field Metadata in `data/*GridFields.jsx`

Create static field definitions with metadata. Do NOT include event handlers here:

```jsx
export const sectionNameGridFields = [
  {
    id: "fieldName",
    label: "Field Label",
    type: "text",  // text, autocomplete, select, date, number, textarea, etc.
    section: "groupName",
    required: false,  // static required state (dynamic state comes from conditions)
  },
  // ... more fields
];
```

### Step 3: Create Condition Matrix in `conditions/*Conditions.js`

Define visibility and dynamic required rules using `conditionMatrixUtils`:

```jsx
import { conditionMatrixUtils } from "../../../utils/ConditionMatrix/conditionMatrixUtils";

export const sectionNameConditions = {
  fieldName: {
    visible: (formData) => formData.someOtherField === "value",
    required: (formData) => formData.someOtherField === "value",
  },
};

export const applyMatrixBehaviors = (formData) => {
  return conditionMatrixUtils.applyMatrixBehaviors(
    sectionNameConditions,
    formData
  );
};
```

### Step 4: Create Field Handlers in `utils/*Utils.jsx`

Attach event handlers and dynamic data (like options, autocomplete sources):

```jsx
export const attachFieldHandlers = (
  field,
  formData,
  handleFieldChange,
  handleBlur,
  optionsData = {}
) => {
  const handlers = {
    onInput: (e) => handleFieldChange(field.id, e.target.value),
    onBlur: () => handleBlur(field.id),
  };

  // Add field-specific options or data
  if (field.type === "select") {
    handlers.options = optionsData[field.id] || [];
  }

  return { ...field, ...handlers, value: formData[field.id] };
};
```

### Step 5: Render Fields Using FormSection Wrappers

In the main section component, use `useFormGrid` and `renderField` with FormSection wrappers:

```jsx
import { useFormGrid } from "../../hooks/useFormGrid";
import { sectionNameGridFields } from "./data/SectionNameGridFields";
import { applyMatrixBehaviors } from "./conditions/SectionNameConditions";
import { attachFieldHandlers } from "./utils/SectionNameUtils";

const SectionName = ({ formData, onFieldChange, validation }) => {
  const { renderField } = useFormGrid();

  const fieldsWithBehaviors = applyMatrixBehaviors(formData);

  const renderSection = (sectionKey) => {
    return sectionNameGridFields
      .filter((f) => f.section === sectionKey && fieldsWithBehaviors[f.id]?.visible !== false)
      .map((field) => {
        const fieldWithHandlers = attachFieldHandlers(
          { ...field, ...fieldsWithBehaviors[field.id] },
          formData,
          onFieldChange,
          handleBlur
        );
        return renderField(fieldWithHandlers, validation);
      });
  };

  return (
    <div className="section-name-container">
      <div className="form-grid">{renderSection("groupName")}</div>
    </div>
  );
};
```

### Step 6: Integrate with Warranty Claim Machine

Add the section to `src/views/WarrantyClaimForm/machines/warrantyClaimMachine.js` and the form view.

### Key Rules for Warranty Form Sections

- **NEVER** create direct `<ModusWcTextInput>` or similar JSX in warranty section components
- **ALWAYS** define fields in `*GridFields.jsx` metadata
- **ALWAYS** use condition matrices for visibility/required logic
- **ALWAYS** render fields via `renderField` with FormSection wrappers
- Validation is machine-driven and applied via `fieldMessage` prop
