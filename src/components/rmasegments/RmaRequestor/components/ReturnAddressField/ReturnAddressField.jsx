import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import FormSectionInput from "../../../../common/FormSectionInput/FormSectionInput";
import FormSectionInfoText from "../../../../common/FormSectionInfoText/FormSectionInfoText";
import FormSectionInfoWithActions from "../../../../common/FormSectionInfoWithActions/FormSectionInfoWithActions";
import FormSectionInlineAddressForm from "../../../../common/FormSectionInlineAddressForm/FormSectionInlineAddressForm";
import "./ReturnAddressField.css";

const MANUAL_ADDRESS_DISPLAY = "Address for this return";
const RETURN_ADDRESS_LABEL = "Return Address";
const REQUIRED_ASTERISK = (
  <span className="required-asterisk" aria-hidden="true">
    {" "}
    *
  </span>
);

const ReturnAddressField = ({ formValues, disabled = false, fieldMessage, handlers = {} }) => {
  const uiMode = formValues.returnAddressUiMode || "search";
  const isReturnAddressEnabled = Boolean(
    formValues.distributionPartner &&
    formValues.distributionPartnerAccountId &&
    formValues.contact &&
    formValues.contactInfo
  );

  const handleCreateNewAddressKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handlers.handleCreateNewAddress?.();
    }
  };

  if (uiMode === "form") {
    return (
      <div
        className="return-address-field return-address-field--form"
        data-testid="return-address-field"
      >
        <span className="return-address-field__label">
          {RETURN_ADDRESS_LABEL}
          {REQUIRED_ASTERISK}
        </span>
        <FormSectionInlineAddressForm
          value={formValues.returnAddressSelection || {}}
          onChange={handlers.handleReturnAddressFormChange}
          onDone={handlers.handleReturnAddressFormDone}
          onCancel={handlers.handleReturnAddressFormCancel}
          disabled={disabled}
        />
      </div>
    );
  }

  const showCreateLink = isReturnAddressEnabled && !disabled && uiMode === "search";
  const showApiInfo = uiMode === "search" && !!formValues.returnAddressInfo;
  const showManualInfo = uiMode === "savedManual";

  return (
    <div className="return-address-field" data-testid="return-address-field">
      <div className="return-address-field__columns">
        <div className="return-address-field__primary">
          {uiMode === "savedManual" ? (
            <div className="return-address-field__manual-display">
              <label className="return-address-field__label">
                {RETURN_ADDRESS_LABEL}
                {REQUIRED_ASTERISK}
              </label>
              <ModusWcTypography className="return-address-field__manual-text">
                {MANUAL_ADDRESS_DISPLAY}
              </ModusWcTypography>
            </div>
          ) : (
            <>
              <FormSectionInput
                label={RETURN_ADDRESS_LABEL}
                name="returnAddress"
                id="returnAddress"
                value={formValues.returnAddress || ""}
                disabled={disabled || !isReturnAddressEnabled}
                onInput={handlers.handleReturnAddressInput}
                onEnterClick={handlers.handleOpenReturnAddressModal}
                onIconClick={handlers.handleOpenReturnAddressModal}
                iconForSearch={isReturnAddressEnabled}
                size="sm"
                bordered
                required
                fieldMessage={fieldMessage}
              />
              {showCreateLink && (
                <button
                  type="button"
                  className="return-address-field__create-link"
                  aria-label="Use a different address for this return"
                  tabIndex={0}
                  onClick={handlers.handleCreateNewAddress}
                  onKeyDown={handleCreateNewAddressKeyDown}
                >
                  Use a different address for this return
                </button>
              )}
            </>
          )}
        </div>
        <div className="return-address-field__info">
          {showManualInfo &&
            (disabled ? (
              <FormSectionInfoText value={formValues.returnAddressInfo || ""} />
            ) : (
              <FormSectionInfoWithActions
                value={formValues.returnAddressInfo || ""}
                actions={[
                  {
                    id: "edit",
                    icon: "pencil",
                    ariaLabel: "Edit return address",
                    tooltip: "Edit",
                    onClick: handlers.handleReturnAddressEdit,
                  },
                  {
                    id: "delete",
                    icon: "close",
                    ariaLabel: "Delete return address",
                    tooltip: "Clear",
                    onClick: handlers.handleReturnAddressDelete,
                  },
                ]}
              />
            ))}
          {showApiInfo && <FormSectionInfoText value={formValues.returnAddressInfo} />}
        </div>
      </div>
    </div>
  );
};

export default ReturnAddressField;
