import { ModusWcIcon, ModusWcTextInput } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionInput.css";
import { useEffect, useRef } from "react";

// Utility to disable browser autocomplete
const disableBrowserAutocomplete = (element) => {
  const input = element?.querySelector("input");
  if (input) {
    input.setAttribute("autocomplete", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("autocapitalize", "off");
  }
};

const FormSectionInput = (props) => {
  const {
    fieldMessage,
    isLoading,
    showSuccessIcon,
    iconForSearch,
    onIconClick,
    onEnterClick,
    onInput,
    onBlur,
    ...rest
  } = props;

  const textInputRef = useRef(null);

  const handleInput = (event) => {
    if (onInput) {
      const syntheticEvent = {
        target: {
          name: props.name,
          value: event.target.value,
        },
      };
      onInput(syntheticEvent);
    }
  };

  const handleBlur = (event) => {
    if (onBlur) {
      onBlur(event);
    }
  };

  const handleEnterClick = (event) => {
    if (event.key === "Enter" && onEnterClick) {
      onEnterClick();
    }
  };

  const handleIconClick = () => {
    if (onIconClick && !props.disabled) {
      onIconClick();
    }
  };

  useEffect(() => {
    disableBrowserAutocomplete(textInputRef.current);
  }, []);

  // fieldMessage text is rendered once, below the field, via renderField's
  // FeedBackWithoutIcon in form-utils — don't also pass Modus's native
  // `feedback` prop or the message renders twice. The inline status icon
  // below (error/warning, same placement as the success tick) is the only
  // icon shown for a field message.
  const showStatusIcon =
    !isLoading &&
    !showSuccessIcon &&
    Boolean(fieldMessage?.text) &&
    (fieldMessage?.type === "error" || fieldMessage?.type === "warning");

  return (
    <div className="form-section-input-wrapper" data-field-message-type={fieldMessage?.type}>
      <ModusWcTextInput
        ref={textInputRef}
        {...rest}
        autocomplete="new-password"
        onInput={handleInput}
        onBlur={handleBlur}
        onKeyDown={handleEnterClick}
      >
        <span slot="custom-icon" style={{ display: "contents" }}>
          {isLoading ? (
            <modus-wc-loader
              aria-label="Loading spinner"
              color="accent"
              custom-class=""
              size="xs"
              variant="spinner"
            ></modus-wc-loader>
          ) : showSuccessIcon ? (
            <ModusWcIcon
              name="check_circle"
              size="xs"
              variant="outlined"
              className="form-section-input-success-icon"
              aria-label="Lookup successful"
              decorative
            />
          ) : showStatusIcon ? (
            <ModusWcIcon
              name="alert"
              size="xs"
              variant="outlined"
              className="form-section-input-status-icon"
              aria-label={fieldMessage?.type === "error" ? "Error" : "Warning"}
              decorative
            />
          ) : (
            iconForSearch && (
              <ModusWcIcon
                name="search"
                size="xs"
                className={onIconClick ? "clickable-icon" : ""}
                onClick={handleIconClick}
              />
            )
          )}
        </span>
      </ModusWcTextInput>
    </div>
  );
};

export default FormSectionInput;
