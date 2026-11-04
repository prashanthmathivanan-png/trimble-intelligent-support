# FormSection Component Catalog

This catalog lists all existing FormSection wrapper components in the SEP Frontend project. Check here before creating a new form input wrapper to avoid duplication.

## Text & Number Inputs

| Component | Path | Wraps | Use For |
|-----------|------|-------|---------|
| `FormSectionInput` | `src/components/common/FormSectionInput/` | `ModusWcTextInput` | Standard text inputs with icon/loading support |
| `FormSectionNumberInput` | `src/components/common/FormSectionNumberInput/` | `ModusWcNumberInput` | Numeric-only inputs |
| `FormSectionTextArea` | `src/components/common/FormSectionTextArea/` | `ModusWcTextArea` | Multi-line text fields |
| `FormSectionChipsInput` | `src/components/common/FormSectionChipsInput/` | `ModusWcChipInput` | Tag/chip-style inputs |

## Selection Inputs

| Component | Path | Wraps | Use For |
|-----------|------|-------|---------|
| `FormSectionSelect` | `src/components/common/FormSectionSelect/` | `ModusWcSelect` | Dropdown select menus |
| `FormSectionAutocomplete` | `src/components/common/FormSectionAutocomplete/` | `ModusWcAutocomplete` | Search-as-you-type dropdowns |
| `FormSectionRadioGroup` | `src/components/common/FormSectionRadioGroup/` | `ModusWcRadioGroup` | Radio button groups |

## Date & File Inputs

| Component | Path | Wraps | Use For |
|-----------|------|-------|---------|
| `FormSectionDate` | `src/components/common/FormSectionDate/` | `ModusWcDatePicker` | Date selection |
| `FormSectionFileUpload` | `src/components/common/FormSectionFileUpload/` | Custom | File upload buttons |
| `FormSectionDropzone` | `src/components/common/FormSectionDropzone/` | Custom | Drag-and-drop file areas |

## Layout & Display

| Component | Path | Wraps | Use For |
|-----------|------|-------|---------|
| `FormSectionCollapse` | `src/components/common/FormSectionCollapse/` | Custom | Collapsible section containers |
| `FormSectionInfoCard` | `src/components/common/FormSectionInfoCard/` | `ModusWcAlert` | In-form status/eligibility alerts |
| `FormSectionInfoText` | `src/components/common/FormSectionInfoText/` | Custom | Read-only information display |
| `FormSectionPolicyBadge` | `src/components/common/FormSectionPolicyBadge/` | Custom | Policy status indicators |

## Complex Inputs

| Component | Path | Wraps | Use For |
|-----------|------|-------|---------|
| `FormSectionSearchTableModal` | `src/components/common/FormSectionSearchTableModal/` | `SplitPanelSearchTable` | Modal dialogs with searchable data tables |
| `FormSectionTableWizard` | `src/components/common/FormSectionTableWizard/` | Custom | Multi-step table-based wizards |

## Common Props Pattern

All FormSection components accept these standard props:
- `label` — field label text
- `name` — field name for form data binding
- `value` — current field value
- `onInput` — input change handler (receives synthetic event with `{ target: { name, value } }`)
- `onBlur` — blur handler for validation
- `disabled` — disables the field
- `required` — marks as required
- `fieldMessage` — object with `{ type, message }` for validation display
