import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getItem, removeItem } from "../../utils/StorageUtil/storage-utils";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";
import { fetchUserPermissions, validateAccess } from "../../utils/PermissionUtils/perm-utils";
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
    } catch {
      return false;
    }
  };

  const authenticate = async () => {
    try {
      // Step 1: Extract auth code from URL and store in localStorage
      await authService.GetAuthCodeFromURLAndStoreInLocalStorage(window.location.href);

      // Step 2: Exchange auth code for access token
      const result = await authService.GetAccessToken();

      if (!result) {
        navigate("/unauthorized", { replace: true });
        return;
      }

      // Step 3: Fetch user permissions and validate access
      const hasAccess = await checkAuthorization();

      if (hasAccess) {
        const savedPath = getItem("savedRedirectTo");
        removeItem("savedRedirectTo");
        const isValidInternalPath =
          savedPath &&
          savedPath.startsWith("/") &&
          !savedPath.startsWith("//") &&
          !savedPath.includes(":");
        navigate(isValidInternalPath ? savedPath : "/home", { replace: true });
      } else {
        navigate("/unauthorized", { replace: true });
      }
    } catch {
      navigate("/unauthorized", { replace: true });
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
