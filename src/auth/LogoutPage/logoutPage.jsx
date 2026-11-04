import { useEffect } from "react";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";
import { GainsightService } from "../../services/GainsightService/gainsightService";
import { getItem, removeAllItems } from "../../utils/StorageUtil/storage-utils";
import { get } from "../../config/prod-config";
import "../../init/App/App.css";

const LogoutComponent = () => {
  useEffect(() => {
    const idToken = getItem("idToken");

    GainsightService.reset();

    if (!idToken) {
      removeAllItems();
      window.location.replace(get("logoutRedirectUrl"));
      return;
    }

    const authService = new AuthenticationService();
    const logoutUrl = authService.LogoutUser();
    removeAllItems();
    window.location.href = logoutUrl;
  }, []);

  return (
    <div className="center-of-screen">
      <modus-wc-loader
        aria-label="Loading ring"
        size="md"
        variant="ring"
        color="primary"
        custom-class=""
      ></modus-wc-loader>
    </div>
  );
};

export default LogoutComponent;
