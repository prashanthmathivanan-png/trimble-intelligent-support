import { ModusWcSelect } from "@trimble-oss/moduswebcomponents-react";
import { useRef, useEffect } from "react";
import "./FormSectionSelect.css";

const FormSectionSelect = (props) => {
  const { autoOpen, ...restProps } = props;
  const selectRef = useRef(null);

  // Auto-open functionality
  useEffect(() => {
    if (autoOpen && selectRef.current) {
      const selectElement = selectRef.current.querySelector("select");

      if (selectElement) {
        // Small delay to ensure component is fully mounted
        const timer = setTimeout(() => {
          // Modern approach - works in Chrome, Edge, Safari
          if (selectElement.showPicker) {
            selectElement.showPicker();
          } else {
            // Fallback for older browsers
            selectElement.focus();
            selectElement.click();
          }
        }, 100);

        // Close dropdown when an option is selected
        const handleChange = () => {
          if (selectElement) {
            selectElement.blur(); // Remove focus to close dropdown
          }
        };

        selectElement.addEventListener("change", handleChange);

        return () => {
          clearTimeout(timer);
          selectElement.removeEventListener("change", handleChange);
        };
      }
    }
  }, [autoOpen]);

  return (
    <div
      ref={selectRef}
      className={`form-section-select-wrapper ${restProps.isLoading ? "loading" : ""}`}
      data-field-message-type={restProps.fieldMessage?.type}
    >
      <ModusWcSelect {...restProps} />
      {restProps.isLoading && (
        <modus-wc-loader
          aria-label="Loading spinner"
          color="accent"
          custom-class=""
          size="xs"
          variant="spinner"
          slot="icon"
        ></modus-wc-loader>
      )}
    </div>
  );
};

export default FormSectionSelect;
