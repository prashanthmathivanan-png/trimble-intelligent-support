import "./Unauthorized.css";
import {
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import { useNavigate } from "react-router-dom";

const Unauthorized = () => {
  const navigate = useNavigate();
  const handleLogout = () => {
    navigate("/logout");
  };
  return (
    <div className="unauthorized-container">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="32"
        height="32"
        fill="currentColor"
        className="mi-outline mi-alert"
        viewBox="0 0 24 24"
      >
        <path d="M12 15.02c.36 0 .62-.26.66-.7l.39-5.04s.01-.1.01-.14c0-.63-.45-1.15-1.06-1.15s-1.06.51-1.06 1.15v.14l.4 5.04c.04.44.28.7.66.7m10.59 2.6L14.6 3.61c-.54-.95-1.51-1.51-2.6-1.51s-2.06.57-2.6 1.51L1.41 17.62c-.54.94-.53 2.06.01 2.99s1.51 1.49 2.59 1.49h15.97c1.08 0 2.05-.56 2.59-1.49s.55-2.05.01-2.99Zm-1.74 1.99c-.09.15-.34.5-.86.5H4.01c-.52 0-.78-.35-.86-.5a.97.97 0 0 1 0-1L11.14 4.6c.26-.45.69-.5.87-.5s.61.05.87.5l7.99 14.01a1 1 0 0 1 0 1ZM12 16.64c-.67 0-1.21.54-1.21 1.19s.54 1.21 1.21 1.21 1.21-.54 1.21-1.21-.54-1.19-1.21-1.19" />
      </svg>
      <ModusWcTypography variant="h1" size="3xl" weight="semibold">
        You are not authorised!
      </ModusWcTypography>
      <ModusWcTypography
        variant="p"
        size="2xl"
        weight="light"
        className="unauthorized-description"
      >
        It seems like you don't have permission to use this portal.
      </ModusWcTypography>
      <ModusWcTypography
        variant="p"
        size="2xl"
        weight="light"
        className="unauthorized-description"
      >
        Please sign in with a different account.
      </ModusWcTypography>
      <ModusWcButton
        variant="borderless"
        className="unauthorized-button"
        onClick={handleLogout}
      >
        Continue Logout
      </ModusWcButton>
    </div>
  );
};

export default Unauthorized;
