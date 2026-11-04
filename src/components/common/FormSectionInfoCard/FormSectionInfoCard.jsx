import { ModusWcAlert } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionInfoCard.css";

const FormSectionInfoCard = ({
  variant = "info",
  title = "",
  description = "",
  icon,
  dismissible = false,
  onDismiss,
  role = "status",
  customClass = "",
}) => {
  const handleDismissClick = () => {
    onDismiss?.();
  };

  if (!title && !description) {
    return null;
  }

  return (
    <div
      className={`form-section-info-card ${customClass}`.trim()}
      data-testid="form-section-info-card"
    >
      <ModusWcAlert
        variant={variant}
        alertTitle={title}
        alertDescription={description}
        icon={icon}
        dismissible={dismissible}
        role={role}
        onDismissClick={handleDismissClick}
      />
    </div>
  );
};

export default FormSectionInfoCard;
