# Field Validation Hook

This document explains how to use the field validation hook (`useFieldValidationState`) to track validation state for form fields across different components in the application.

## Overview

The `useFieldValidationState` hook provides a simple "switch box" pattern for tracking validation state of required form fields. It is designed to work with the state machine architecture used in the application while maintaining flexibility for different validation requirements.

## Usage

### Hook Parameters

- `fields`: An array of field definitions, each containing at least `id` and `required` properties
- `section`: A string identifier for the form section (used in state machine events)
- `send`: The XState send function for state machine updates
- `formValues`: (Optional) The current form values object

### Returned Values

- `isFormValid`: Boolean indicating if all required fields are valid
- `validationState`: Object with validation state for each field
- `setFieldValid`: Function to mark a field as valid
- `setFieldInvalid`: Function to mark a field as invalid
- `setFieldValidation`: Function to set a field's validation state directly
- `resetValidation`: Function to reset all validation states
- `isFieldValid`: Function to check if a specific field is valid
- `requiredFieldIds`: Array of field IDs that are required

## Integration with Existing Utils

To integrate with existing utility functions, pass the validation helpers as a parameter:

```jsx
// Inside your component
const validationHelpers = useFieldValidationState({
  fields: yourFields,
  section: "yourSection",
  send,
  formValues,
});

const { handlers, fields: fieldsWithHandlers } = useYourFormUtils(
  componentState,
  stateSetters,
  send,
  staticFields,
  validationHelpers, // Pass validation helpers here
);
```

## Adding Visual Feedback

Add visual feedback for validation states in your components:

```jsx
<div className={`form-field ${!isFieldValid(field.id) ? "field-invalid" : ""}`}>
  {renderField({
    field,
    formValues,
    isDisabled,
    isLoading,
  })}
  {field.required && !isFieldValid(field.id) && formValues[field.id] && (
    <div className="field-validation-message">
      {field.validationMessage || "This field needs validation"}
    </div>
  )}
</div>
```

## Best Practices

1. Initialize the validation hook early in your component
2. Validate fields on both change and blur events for better user experience
3. Use custom validation functions for complex validation rules
4. Reset validation when a form is reset or key dependencies change
5. Add helpful validation messages specific to each field
