import { ModusWcButton, ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import "./StatusBadges.css";
import { PRODUCT_INFORMATION_REGISTRATION_STATUS } from "../../../../../enums/productInformationEnum";

const createSerialNumberBadge = (isActive) => (
  <ModusWcButton
    key="serial"
    size="xs"
    color="secondary"
    customClass={isActive ? "status-badge-success" : "status-badge-error"}
  >
    <ModusWcIcon name={isActive ? "check_circle" : "warning"} size="xs" variant="outlined" />
    {isActive ? "Serial Number Active" : "Serial Number Not Active"}
  </ModusWcButton>
);

const createDeviceRegistrationBadge = (isRegistered) => (
  <ModusWcButton
    key="device"
    size="xs"
    color="secondary"
    customClass={isRegistered ? "status-badge-success" : "status-badge-error"}
  >
    <ModusWcIcon name={isRegistered ? "check_circle" : "warning"} size="xs" variant="outlined" />
    {isRegistered ? "Device Registered" : "Device Not Registered"}
  </ModusWcButton>
);

const StatusBadges = ({ formValues, isCaseData }) => {
  const badges = [];

  if (!formValues.serialNumber) {
    return null;
  }

  const isActive = formValues.serialNumberStatus === "Active";
  badges.push(createSerialNumberBadge(isActive));

  if (!isCaseData) {
    const isRegistered = Object.values(PRODUCT_INFORMATION_REGISTRATION_STATUS).includes(
      formValues.registrationStatus
    );
    badges.push(createDeviceRegistrationBadge(isRegistered));
  }

  return badges.length > 0 ? <div className="status-badges-container">{badges}</div> : null;
};

export default StatusBadges;
