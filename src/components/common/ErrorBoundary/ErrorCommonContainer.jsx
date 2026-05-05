import {
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import "./ErrorBoundary.css";

const ErrorCommonContainer = ({ fallbackNavigate }) => {
  return (
    <div className="error-boundary-container">
      <ModusWcTypography size="5xl" weight="light">
        Oops, Something went wrong
      </ModusWcTypography>
      <div className="error-boundary-actions">
        <ModusWcButton variant="borderless" onClick={fallbackNavigate}>
          Go to Home
        </ModusWcButton>
      </div>
    </div>
  );
};

export default ErrorCommonContainer;
