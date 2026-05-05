import {
  ModusWcIcon,
  ModusWcTextInput,
} from "@trimble-oss/moduswebcomponents-react";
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
  const textInputRef = useRef(null);
  const handleInput = (event) => {
    if (props.onInput) {
      const syntheticEvent = {
        target: {
          name: props.name,
          value: event.target.value,
        },
      };
      props.onInput(syntheticEvent);
    }
  };

  const handleBlur = (event) => {
    if (props.onBlur) {
      props.onBlur(event);
    }
  };

  const handleEnterClick = (event) => {
    if (event.key === "Enter" && props.onEnterClick) {
      props.onEnterClick();
    }
  };

  const handleIconClick = () => {
    if (props.onIconClick && !props.disabled) {
      props.onIconClick();
    }
  };

  useEffect(() => {
    disableBrowserAutocomplete(textInputRef.current);
  }, []);

  return (
    <div
      className="form-section-input-wrapper"
      data-field-message-type={props.fieldMessage?.type}
    >
      <ModusWcTextInput
        ref={textInputRef}
        {...props}
        autocomplete="new-password"
        onInput={handleInput}
        onBlur={handleBlur}
        onKeyDown={handleEnterClick}
      >
        {props.isLoading ? (
          <modus-wc-loader
            aria-label="Loading spinner"
            color="accent"
            custom-class=""
            size="xs"
            variant="spinner"
            slot="icon"
          ></modus-wc-loader>
        ) : (
          props.iconForSearch && (
            <ModusWcIcon
              name="search"
              slot="icon"
              size="xs"
              className={props.onIconClick ? "clickable-icon" : ""}
              onClick={handleIconClick}
            />
          )
        )}
      </ModusWcTextInput>
    </div>
  );
};

export default FormSectionInput;
