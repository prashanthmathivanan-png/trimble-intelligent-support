import { ModusWcChip, ModusWcTextInput } from "@trimble-oss/moduswebcomponents-react";
import { useState } from "react";
import "./FormSectionTokenInput.css";

/**
 * Token/chip text input for form fields.
 *
 * Renders a text input that converts the typed text into a removable chip when the
 * user presses Enter, Space, or Comma. The field value is stored as an array of strings.
 *
 * Field config props consumed:
 *  - field.id          - form value key (expects an array of strings)
 *  - field.label       - field label text
 *  - field.required    - shows required asterisk
 *  - field.placeholder - placeholder for the text input
 *  - field.onInput     - callback invoked with { target: { name, value: string[] } } on change
 */
const DELIMITER_KEYS = ["Enter", ",", " "];

const FormSectionTokenInput = ({ field, fieldDisabled, formValues, fieldMessage }) => {
  const chips = Array.isArray(formValues[field.id]) ? formValues[field.id] : [];
  const [inputValue, setInputValue] = useState("");

  const emitChange = (newChips) => {
    if (field.onInput) {
      field.onInput({ target: { name: field.id, value: newChips } });
    }
  };

  const commitChip = (rawValue) => {
    const value = rawValue.trim();
    if (!value) return;
    // Skip duplicates (case-sensitive) to keep the token list clean.
    if (chips.includes(value)) {
      setInputValue("");
      return;
    }
    emitChange([...chips, value]);
    setInputValue("");
  };

  const handleInput = (event) => {
    const value = event.target.value;
    // A pasted value ending in a delimiter is committed immediately.
    const lastChar = value.slice(-1);
    if (DELIMITER_KEYS.includes(lastChar)) {
      commitChip(value.slice(0, -1));
      return;
    }
    setInputValue(value);
  };

  const handleKeyDown = (event) => {
    if (DELIMITER_KEYS.includes(event.key)) {
      if (inputValue.trim()) {
        event.preventDefault();
        commitChip(inputValue);
      } else if (event.key === " ") {
        // Prevent leading spaces from being typed into an empty input.
        event.preventDefault();
      }
      return;
    }

    if (event.key === "Backspace" && !inputValue && chips.length > 0) {
      emitChange(chips.slice(0, -1));
    }
  };

  const handleBlur = () => {
    if (inputValue.trim()) {
      commitChip(inputValue);
    }
  };

  const handleChipRemove = (chip) => {
    if (fieldDisabled) return;
    emitChange(chips.filter((item) => item !== chip));
  };

  return (
    <div className="token-input-field" data-field-message-type={fieldMessage?.type}>
      {field.label && (
        <label className="token-input-label" htmlFor={field.id}>
          {field.label}
          {field.required && <span className="token-input-required">*</span>}
        </label>
      )}

      <div className={`token-input-container${fieldDisabled ? " disabled" : ""}`}>
        {chips.map((chip) => (
          <ModusWcChip
            key={chip}
            label={chip}
            size="sm"
            variant="filled"
            shape="rectangle"
            show-remove={true}
            disabled={fieldDisabled}
            onChipRemove={() => handleChipRemove(chip)}
            aria-label={chip}
          />
        ))}

        <ModusWcTextInput
          id={field.id}
          name={field.id}
          className="token-input-text"
          size="sm"
          bordered={false}
          disabled={fieldDisabled}
          value={inputValue}
          placeholder={field.placeholder || ""}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          aria-label={field.label || "Token input"}
        />
      </div>
    </div>
  );
};

export default FormSectionTokenInput;
