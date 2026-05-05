import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getItemFromLocalStorage,
  removeItemFromLocalStorage,
} from "../../utils/LocalstorageUtil/localstorage-utils";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";
import {
  fetchUserPermissions,
  validateAccess,
} from "../../utils/PermissionUtils/perm-utils";
import "../../init/App/App.css";

const AuthenticatedComponent = () => {
  const navigate = useNavigate();
  const authService = new AuthenticationService();

  const checkAuthorization = async () => {
    try {
      // Fetch and cache user permissions from the API
      await fetchUserPermissions();

      // Validate that the user has access to the application
      const hasAccess = await validateAccess();
      return hasAccess;
    } catch (error) {
      console.error("Authorization check failed:", error);
      return false;
    }
  };

  const authenticate = async () => {
    try {
      // Step 1: Extract auth code from URL and store in localStorage
      await authService.GetAuthCodeFromURLAndStoreInLocalStorage(
        window.location.href,
      );

      // Step 2: Exchange auth code for access token
      const result = await authService.GetAccessToken();

      if (!result) {
        navigate("/unauthorized");
        return;
      }

      // Step 3: Fetch user permissions and validate access
      const hasAccess = await checkAuthorization();

      if (hasAccess) {
        const savedPath = getItemFromLocalStorage("savedRedirectTo");
        removeItemFromLocalStorage("savedRedirectTo");
        const isValidInternalPath =
          savedPath &&
          savedPath.startsWith("/") &&
          !savedPath.startsWith("//") &&
          !savedPath.includes(":");
        navigate(isValidInternalPath ? savedPath : "/home");
      } else {
        navigate("/unauthorized");
      }
    } catch (error) {
      console.error("Authentication failed:", error);
      navigate("/unauthorized");
    }
  };

  useEffect(() => {
    authenticate();
  }, []);
  return (
    <div className="center-of-screen">
      <modus-wc-loader
        aria-label="Loading ring"
        size="lg"
        variant="ring"
        color="primary"
        custom-class=""
      ></modus-wc-loader>
    </div>
  );
};

export default AuthenticatedComponent;
