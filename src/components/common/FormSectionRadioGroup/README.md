# FormSectionRadioGroup Component

A reusable radio group component built with Modus Web Components, following the same pattern as `FormSectionInput`.

## Features

- Renders a group of radio buttons using `ModusWcRadio`
- Supports required field indicator
- Integrates with form validation system via `fieldMessage` prop
- Follows the same styling patterns as other form components
- Handles all standard radio group events (input, blur, focus)

## Usage

```jsx
import FormSectionRadioGroup from "../../components/common/FormSectionRadioGroup/FormSectionRadioGroup";

<FormSectionRadioGroup
  label="Select an option"
  name="myRadioGroup"
  id="myRadioGroup"
  options={[
    { label: "Option 1", value: "option1" },
    { label: "Option 2", value: "option2" },
  ]}
  value="option1"
  required={true}
  disabled={false}
  size="md"
  onInput={handleInput}
  fieldMessage={{ type: "error", text: "Please select an option" }}
/>;
```

## Props

| Prop            | Type     | Default | Description                                      |
| --------------- | -------- | ------- | ------------------------------------------------ |
| `label`         | string   | -       | Label for the radio group                        |
| `name`          | string   | -       | Name attribute for the radio group               |
| `id`            | string   | -       | ID for the radio group                           |
| `options`       | array    | []      | Array of option objects with `label` and `value` |
| `value`         | string   | ""      | Currently selected value                         |
| `required`      | boolean  | false   | Whether the field is required                    |
| `disabled`      | boolean  | false   | Whether the radio group is disabled              |
| `size`          | string   | "md"    | Size of the radio buttons                        |
| `onInput`       | function | -       | Handler for input change events                  |
| `onInputChange` | function | -       | Additional handler for input change events       |
| `onBlur`        | function | -       | Handler for blur events                          |
| `onFocus`       | function | -       | Handler for focus events                         |
| `fieldMessage`  | object   | -       | Validation message object with `type` and `text` |

## Integration with form-utils.jsx

The component is integrated into the form rendering system via the `renderRadioGroupInput` function in `form-utils.jsx`. To use it in a field definition:

```javascript
{
  id: "myField",
  label: "My Radio Group",
  type: "radio",
  required: true,
  options: [
    { label: "Yes", value: "yes" },
    { label: "No", value: "no" },
  ],
  section: "mySection",
}
```

## Conditional Field Visibility

Fields can be conditionally shown/hidden based on radio group selection using the `showWhen` property:

```javascript
{
  id: "conditionalField",
  label: "Conditional Field",
  type: "text",
  showWhen: (formValues) => formValues.myField === "yes",
}
```

This is automatically evaluated by the `updateFieldsById` utility function in `ProblemDescriptionUtils.jsx`.
