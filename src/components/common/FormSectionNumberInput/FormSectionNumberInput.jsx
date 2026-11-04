import { ModusWcNumberInput } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionNumberInput.css";

const BLOCKED_KEYS = ["-", "e", "E", "+"];

const FormSectionNumberInput = ({ onInputChange, hideSpinners, fieldMessage, ...props }) => {
  const handleKeyDown = (e) => {
    if (BLOCKED_KEYS.includes(e.key)) {
      e.preventDefault();
    }
  };

  const handleInputChange = (e) => {
    if (onInputChange) {
      onInputChange(e);
    }
  };

  return (
    <div
      className="form-section-number-input"
      data-hide-spinners={hideSpinners || undefined}
      data-field-message-type={props.disabled ? "disabled" : fieldMessage?.type}
    >
      <ModusWcNumberInput {...props} onKeyDown={handleKeyDown} onInputChange={handleInputChange} />
    </div>
  );
};

export default FormSectionNumberInput;
