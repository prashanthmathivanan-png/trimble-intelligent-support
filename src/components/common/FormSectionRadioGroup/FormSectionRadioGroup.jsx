import { ModusWcRadio } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionRadioGroup.css";

const FormSectionRadioGroup = (props) => {
  const {
    label,
    name,
    id,
    options = [],
    value,
    disabled = false,
    required = false,
    size = "md",
    onInput,
    onInputChange,
    onChange,
    fieldMessage,
  } = props;

  const handleRadioChange = (optionValue) => () => {
    const handler = onInputChange ?? onInput ?? onChange;
    handler?.({
      target: {
        name,
        value: optionValue,
      },
    });
  };

  return (
    <div className="form-section-radio-group-wrapper" data-field-message-type={fieldMessage?.type}>
      <fieldset className="radio-group">
        {label && (
          <legend className="radio-group-legend">
            {label}
            {required && <span className="required-asterisk"> *</span>}
          </legend>
        )}
        <div className="radio-options">
          {options.map((option, index) => (
            <ModusWcRadio
              key={`${name}-${option.value}-${index}`}
              label={option.label}
              name={name}
              input-id={`${id || name}-${option.value}`}
              size={size}
              disabled={disabled}
              custom-class="radio-option"
              value={value === option.value}
              onInputChange={handleRadioChange(option.value)}
            />
          ))}
        </div>
      </fieldset>
    </div>
  );
};

export default FormSectionRadioGroup;
