import { ModusWcCollapse } from "@trimble-oss/moduswebcomponents-react";
import { useCallback, useEffect, useRef } from "react";
import "./FormSectionCollapse.css";

const FormSectionCollapse = ({ children, title, onToggle, ...props }) => {
  const collapseRef = useRef(null);
  const handleToggleEvent = useCallback(() => {
    if (typeof onToggle === "function") {
      onToggle();
    }
  }, [onToggle, title]);

  useEffect(() => {
    const collapseElement = collapseRef.current;
    if (collapseElement) {
      collapseElement.addEventListener("expandedChange", handleToggleEvent);

      return () => {
        collapseElement.removeEventListener(
          "expandedChange",
          handleToggleEvent,
        );
      };
    }
  }, [handleToggleEvent]);

  return (
    <ModusWcCollapse
      ref={collapseRef}
      options={{
        title: title,
      }}
      expanded={props.isExpanded}
    >
      <div slot="content">{children}</div>
    </ModusWcCollapse>
  );
};

export default FormSectionCollapse;
