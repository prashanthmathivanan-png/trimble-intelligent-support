import React from "react";
import "./MiniAlert.css";

const MiniAlert = ({
  type = "info",
  message,
  fontWeight = "bold",
  className = "",
}) => {
  const iconMap = {
    success: "check_circle",
    error: "alert", // Triangle with exclamation (used in dropzone errors)
    warning: "warning",
    info: "info",
  };

  const icon = iconMap[type] || iconMap.info;

  return (
    <div className={`mini-alert mini-alert--${type} ${className}`}>
      <div className="mini-alert__icon-wrapper">
        <modus-wc-icon
          name={icon}
          size="xs"
          aria-label={`${type} icon`}
          class="mini-alert__icon"
        />
        <modus-wc-typography class="mini-alert__message" weight={fontWeight}>
          {message}
        </modus-wc-typography>
      </div>
    </div>
  );
};

export default MiniAlert;
