import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionInfoText.css";

/**
 * A component for displaying read-only information text
 * Often used for displaying calculated or fetched data in a form
 *
 * @param {Object} props - Component props
 * @param {String} props.value - The text content to display
 * @param {String} props.label - Optional label for the information field
 * @param {Boolean} props.adjacent - When true, displays label and value side by side
 * @param {String} props.adjacentClass - Custom class to apply when adjacent mode is on
 * @returns {JSX.Element} - Rendered component
 */
const FormSectionInfoText = (props) => {
  const { adjacent = false, adjacentClass = "", customClass = "" } = props;

  const formatValueToArray = (value) => {
    return value.split("\n").map((item) => item.trim());
  };

  const wrapperClass = `form-section-info-wrapper${adjacent ? " form-section-info-adjacent" : ""}${adjacentClass ? ` ${adjacentClass}` : ""}`;

  return (
    <div className={`${wrapperClass} ${customClass ? customClass : ""}`}>
      <div className="form-section-info-label-wrapper">
        {props.label && (
          <ModusWcTypography
            customClass="form-section-info-label"
            size="sm"
            weight="semibold"
          >
            {props.label}
          </ModusWcTypography>
        )}
      </div>
      <div className="form-section-info-text-wrapper">
        {formatValueToArray(props.value).map((line, index) => (
          <span key={index}>
            {line}
            {index < formatValueToArray(props.value).length - 1 && <br />}
          </span>
        ))}
      </div>
    </div>
  );
};

export default FormSectionInfoText;
