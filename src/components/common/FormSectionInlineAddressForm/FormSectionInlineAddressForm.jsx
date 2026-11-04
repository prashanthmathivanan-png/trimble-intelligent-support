import { useMemo, useState } from "react";
import { ModusWcButton, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import FormSectionInput from "../FormSectionInput/FormSectionInput";
import FormSectionTextArea from "../FormSectionTextArea/FormSectionTextArea";
import "./FormSectionInlineAddressForm.css";
import {
  INLINE_ADDRESS_REQUIRED_FIELDS,
  RETURN_ADDRESS_FIELD_LIMITS,
} from "../../../enums/constants";
import {
  getReturnAddressFieldErrors,
  isManualReturnAddressValid,
} from "../../../utils/ReturnAddressUtils/returnAddressValidation";

const FIELD_CONFIG = [
  {
    id: "recipientName",
    label: "Dealer / Customer Name",
    type: "input",
    fullWidth: true,
    maxLength: RETURN_ADDRESS_FIELD_LIMITS.recipientName,
  },
  {
    id: "addressLine1",
    label: "Address Line 1",
    type: "textarea",
    rows: "5",
    maxLength: RETURN_ADDRESS_FIELD_LIMITS.addressLine1,
  },
  {
    id: "addressLine2",
    label: "Address Line 2",
    type: "textarea",
    rows: "5",
    maxLength: RETURN_ADDRESS_FIELD_LIMITS.addressLine2,
  },
  {
    id: "city",
    label: "City",
    type: "input",
    maxLength: RETURN_ADDRESS_FIELD_LIMITS.city,
  },
  {
    id: "state",
    label: "State",
    type: "input",
    maxLength: RETURN_ADDRESS_FIELD_LIMITS.state,
  },
  {
    id: "countryName",
    label: "Country Name",
    type: "input",
    maxLength: RETURN_ADDRESS_FIELD_LIMITS.countryName,
  },
  {
    id: "postalCode",
    label: "Zip Code",
    type: "input",
    maxLength: RETURN_ADDRESS_FIELD_LIMITS.postalCode,
  },
];

const getFieldError = (fieldErrors, fieldId, localErrors) =>
  fieldErrors?.[fieldId] || localErrors[fieldId] || "";

const FormSectionInlineAddressForm = ({
  value = {},
  onChange,
  onDone,
  onCancel,
  disabled = false,
  fieldErrors = {},
  doneLabel = "Done",
  cancelLabel = "Cancel",
  sectionLabel = "",
}) => {
  const [localErrors, setLocalErrors] = useState({});

  const isFormValid = useMemo(() => isManualReturnAddressValid(value), [value]);

  const validate = () => {
    const nextErrors = getReturnAddressFieldErrors(value);
    setLocalErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFieldChange = (fieldId) => (event) => {
    const nextValue = event.target.value;
    if (onChange) {
      onChange(fieldId, nextValue);
    }
    if (localErrors[fieldId]) {
      setLocalErrors((prev) => {
        const updated = { ...prev };
        delete updated[fieldId];
        return updated;
      });
    }
  };

  const handleDoneClick = () => {
    if (disabled || !isFormValid) return;
    if (!validate()) return;
    if (onDone) {
      onDone();
    }
  };

  const handleCancelClick = () => {
    if (disabled) return;
    if (onCancel) {
      onCancel();
    }
  };

  const handleDoneKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleDoneClick();
    }
  };

  const handleCancelKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleCancelClick();
    }
  };

  const mergedErrors = useMemo(
    () => ({
      ...localErrors,
      ...fieldErrors,
    }),
    [localErrors, fieldErrors]
  );

  const renderFieldControl = (field) => {
    const commonProps = {
      id: field.id,
      name: field.id,
      label: field.label,
      disabled,
      value: value?.[field.id] || "",
      required: INLINE_ADDRESS_REQUIRED_FIELDS.includes(field.id),
      maxLength: field.maxLength,
      size: "sm",
      bordered: true,
      fieldMessage: getFieldError(mergedErrors, field.id, {})
        ? { type: "error", text: getFieldError(mergedErrors, field.id, {}) }
        : undefined,
    };

    if (field.type === "textarea") {
      return (
        <FormSectionTextArea
          {...commonProps}
          rows={field.rows}
          onInput={handleFieldChange(field.id)}
        />
      );
    }

    return <FormSectionInput {...commonProps} onInput={handleFieldChange(field.id)} />;
  };

  return (
    <div className="inline-address-form" data-testid="inline-address-form">
      {sectionLabel && (
        <ModusWcTypography
          customClass="inline-address-form__section-label"
          hierarchy="h5"
          weight="bold"
        >
          {sectionLabel}
        </ModusWcTypography>
      )}
      <div className="inline-address-form__fields">
        {FIELD_CONFIG.map((field) => (
          <div
            key={field.id}
            className={`inline-address-form__field${
              field.fullWidth ? " inline-address-form__field--full" : ""
            }`}
          >
            {renderFieldControl(field)}
          </div>
        ))}
      </div>
      <div className="inline-address-form__footer">
        <ModusWcButton
          aria-label={cancelLabel}
          color="tertiary"
          tabIndex={0}
          type="button"
          size="sm"
          variant="borderless"
          disabled={disabled}
          onClick={handleCancelClick}
          onKeyDown={handleCancelKeyDown}
        >
          {cancelLabel}
        </ModusWcButton>
        <ModusWcButton
          aria-label={doneLabel}
          color="primary"
          tabIndex={0}
          type="button"
          size="sm"
          disabled={disabled || !isFormValid}
          onClick={handleDoneClick}
          onKeyDown={handleDoneKeyDown}
        >
          {doneLabel}
        </ModusWcButton>
      </div>
    </div>
  );
};

export default FormSectionInlineAddressForm;
