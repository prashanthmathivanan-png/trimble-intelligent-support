# Field Message Styles

This directory contains shared CSS styles for field message type handling across all form components.

## Overview

The `field-message-styles.css` file provides a centralized, maintainable way to handle visual feedback for form fields based on message types (error, info, success, warning).

## Features

- **CSS Variables**: Single source of truth for all message type colors
- **No Class Duplication**: Only colors are shared, components own their structure
- **Maintainable**: Change colors in one place, applies everywhere
- **Extensible**: Easy to add new message types
- **Component Encapsulation**: Each component maintains its own wrapper styles

## Usage

### In Component CSS Files

Import the shared styles at the top of your component's CSS file:

```css
@import "../FieldMessageStyles/field-message-styles.css";
```

Then use the CSS variable in your component-specific styles:

```css
.your-component-wrapper[data-field-message-type] .your-input-element {
  border-color: var(--current-field-border-color);
}
```

### In Component JSX Files

Add the `data-field-message-type` attribute to your wrapper div:

```jsx
<div
  className="your-component-wrapper"
  data-field-message-type={props.fieldMessage?.type}
>
  {/* Your component content */}
</div>
```

## Available Message Types

| Type      | Color  | Hex Code  | CSS Variable                    |
| --------- | ------ | --------- | ------------------------------- |
| `error`   | Red    | `#da212c` | `--field-message-error-color`   |
| `info`    | Blue   | `#0063a3` | `--field-message-info-color`    |
| `success` | Green  | `#1e8a44` | `--field-message-success-color` |
| `warning` | Orange | `#e49325` | `--field-message-warning-color` |

## How It Works

1. When a component receives a `fieldMessage` prop with a `type` property, it sets the `data-field-message-type` attribute on its wrapper
2. The CSS selector `[data-field-message-type="error"]` (or info/success/warning) sets the `--current-field-border-color` variable
3. Component-specific CSS uses `var(--current-field-border-color)` to apply the appropriate border color

## Adding New Message Types

To add a new message type:

1. Add a new CSS variable in `:root`:

```css
--field-message-your-type-color: #hexcode;
```

2. Add a new selector:

```css
[data-field-message-type="your-type"] {
  --current-field-border-color: var(--field-message-your-type-color);
}
```

## Components Using This System

- FormSectionInput
- FormSectionAutocomplete
- FormSectionTextArea
- FormSectionSelect
- FormSectionDate

## Benefits

✅ **DRY Principle**: No code duplication across components  
✅ **Single Source of Truth**: Colors defined once  
✅ **Easy Maintenance**: Update colors in one place  
✅ **Consistency**: All components use the same colors  
✅ **Scalability**: Easy to add new message types or components  
✅ **Type Safety**: Works with the existing `fieldMessage` prop structure
