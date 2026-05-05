import {
  ModusWcButton,
  ModusWcIcon,
} from "@trimble-oss/moduswebcomponents-react";
import "./StatusBadges.css";
import { PRODUCT_INFORMATION_REGISTRATION_STATUS } from "../../../../../enums/productInformationEnum";

const StatusBadges = ({ formValues, isCaseData, validationState }) => {
  const badges = [];

  if (formValues.serialNumber) {
    const isActive = formValues.serialNumberStatus === "Active";
    badges.push(
      <ModusWcButton
        key="serial"
        size="xs"
        color="secondary"
        customClass={isActive ? "status-badge-success" : "status-badge-error"}
      >
        <ModusWcIcon name={isActive ? "check_circle" : "warning"} size="xs" />
        {isActive ? "Serial Number Active" : "Serial Number Not Active"}
      </ModusWcButton>,
    );

    const isRegistered = Object.values(
      PRODUCT_INFORMATION_REGISTRATION_STATUS,
    ).includes(formValues.registrationStatus);
    if (!isCaseData) {
      badges.push(
        <ModusWcButton
          key="device"
          size="xs"
          color="secondary"
          customClass={
            isRegistered ? "status-badge-success" : "status-badge-error"
          }
        >
          <ModusWcIcon
            name={isRegistered ? "check_circle" : "warning"}
            size="xs"
          />
          {isRegistered ? "Device Registered" : "Device Not Registered"}
        </ModusWcButton>,
      );
    }
  }

  return badges.length > 0 ? (
    <div className="status-badges-container">{badges}</div>
  ) : null;
};

export default StatusBadges;
