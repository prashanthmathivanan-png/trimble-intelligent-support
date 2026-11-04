import {
  ModusWcButton,
  ModusWcIcon,
  ModusWcTooltip,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionInfoWithActions.css";

const FormSectionInfoWithActions = ({
  value = "",
  label = "",
  actions = [],
  customClass = "",
  disabled = false,
}) => {
  const formatValueToArray = (text) =>
    text
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

  const handleActionKeyDown = (event, onClick) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick(event);
    }
  };

  const lines = formatValueToArray(value);

  return (
    <div
      className={`form-section-info-with-actions ${customClass}`.trim()}
      data-testid="form-section-info-with-actions"
    >
      <div className="form-section-info-with-actions__content">
        {label && (
          <ModusWcTypography
            customClass="form-section-info-with-actions__label"
            hierarchy="h5"
            weight="bold"
          >
            {label}
          </ModusWcTypography>
        )}
        <div className="form-section-info-with-actions__text">
          {lines.map((line, index) => (
            <span key={`${line}-${index}`}>
              {line}
              {index < lines.length - 1 && <br />}
            </span>
          ))}
        </div>
      </div>
      {actions.length > 0 && (
        <div className="form-section-info-with-actions__actions">
          {actions.map(({ id, icon, ariaLabel, onClick, tooltip }) => (
            <ModusWcTooltip key={id} content={tooltip || ariaLabel} position="bottom">
              <ModusWcButton
                ariaLabel={ariaLabel}
                color="tertiary"
                variant="borderless"
                size="sm"
                shape="square"
                disabled={disabled}
                onClick={onClick}
                onKeyDown={(event) => handleActionKeyDown(event, onClick)}
              >
                <ModusWcIcon name={icon} size="sm" decorative />
              </ModusWcButton>
            </ModusWcTooltip>
          ))}
        </div>
      )}
    </div>
  );
};

export default FormSectionInfoWithActions;
