import { ModusWcDate, ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import { useEffect, useRef } from "react";
import "./FormSectionDate.css";

const FormSectionDate = (props) => {
  const dateRef = useRef(null);
  const wrapperRef = useRef(null);

  const { statusIconName, statusIconClassName = "", statusIconSize = "xs", ...dateProps } = props;

  useEffect(() => {
    if (!statusIconName) {
      return undefined;
    }

    const wrapperElement = wrapperRef.current;
    const dateElement = dateRef.current;

    if (!wrapperElement || !dateElement) {
      return undefined;
    }

    let frameId;
    let attempts = 0;

    const findInputContainer = () => {
      const shadowContainer = dateElement.shadowRoot?.querySelector(".date-input-container");
      if (shadowContainer) {
        return shadowContainer;
      }

      return dateElement.querySelector?.(".date-input-container") ?? null;
    };

    const updateIconPosition = () => {
      const inputContainer = findInputContainer();
      if (!inputContainer) {
        return false;
      }

      const wrapperRect = wrapperElement.getBoundingClientRect();
      const inputRect = inputContainer.getBoundingClientRect();
      const iconTop = inputRect.top - wrapperRect.top + inputRect.height / 2;

      if (Number.isFinite(iconTop)) {
        wrapperElement.style.setProperty("--form-section-date-status-icon-top", `${iconTop}px`);
      }

      return true;
    };

    const scheduleUpdate = () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
      }

      frameId = requestAnimationFrame(() => {
        updateIconPosition();
      });
    };

    const initializePosition = () => {
      const positioned = updateIconPosition();
      if (!positioned && attempts < 12) {
        attempts += 1;
        frameId = requestAnimationFrame(initializePosition);
      }
    };

    initializePosition();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleUpdate) : null;

    resizeObserver?.observe(wrapperElement);
    resizeObserver?.observe(dateElement);

    const inputContainer = findInputContainer();
    if (inputContainer) {
      resizeObserver?.observe(inputContainer);
    }

    window.addEventListener("resize", scheduleUpdate);

    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
      }

      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
      wrapperElement.style.removeProperty("--form-section-date-status-icon-top");
    };
  }, [statusIconName]);

  return (
    <div
      ref={wrapperRef}
      className={`form-section-date-wrapper${statusIconName ? " form-section-date-wrapper-with-status-icon" : ""}`}
      data-field-message-type={dateProps.fieldMessage?.type}
    >
      <ModusWcDate ref={dateRef} {...dateProps} />
      {statusIconName && (
        <span className={`form-section-date-status-icon ${statusIconClassName}`.trim()}>
          <ModusWcIcon name={statusIconName} size={statusIconSize} variant="outlined" decorative />
        </span>
      )}
    </div>
  );
};

export default FormSectionDate;
