import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import tokenService from "../services/TokenService/tokenService";
import { checkPermissions, validateAccess } from "../utils/PermissionUtils/perm-utils";
import { GainsightService } from "../services/GainsightService/gainsightService";
import { useNotifications } from "../providers/useNotifications";
import { jwtDecode } from "jwt-decode";
import { getItem, setItem } from "../utils/StorageUtil/storage-utils";
import "../init/App/App.css";

const AuthGuard = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isAuthorized, setIsAuthorized] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const initializingRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { initialize, isInitialized } = useNotifications();

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        // First check if we have a valid access token
        const validToken = await tokenService.getValidAccessToken();

        if (!validToken) {
          // If no valid token, redirect to authentication
          tokenService.clearTokens();
          setItem("savedRedirectTo", location.pathname);
          navigate("/authentication", { replace: true });
          return;
        }

        // Authentication successful
        setIsAuthenticated(true);
        setIsLoaded(true);

        // Check authorization after successful authentication
        const hasAccess = await checkAuthorization();

        if (hasAccess) {
          const idToken = getItem("idToken");
          let decoded = null;

          if (idToken) {
            try {
              decoded = jwtDecode(idToken);
              GainsightService.identifyCurrentUser(decoded);
            } catch {
              // Ignore token decode / Gainsight errors; auth flow continues
            }
          }

          if (!isInitialized && !initializingRef.current) {
            initializingRef.current = true;
            const userId = decoded?.sub || decoded?.userId || decoded?.email;

            if (userId) {
              await initialize(userId);
            } else {
              initializingRef.current = false;
            }
          }
        }
      } catch {
        setIsAuthenticated(false);
        setIsAuthorized(false);
        setItem("savedRedirectTo", location.pathname);
        navigate("/authentication", { state: { from: location.pathname } });
      }
    };

    const checkAuthorization = async () => {
      try {
        // Check permissions (uses cache if available, otherwise fetches from API)
        await checkPermissions();

        // Validate that the user has access to the application
        const hasAccess = await validateAccess();

        if (!hasAccess) {
          setIsAuthenticated(false);
          setIsAuthorized(false);
          navigate("/unauthorized", { replace: true });
          return false;
        }

        setIsAuthorized(true);
        return true;
      } catch (error) {
        // Handle specific error cases
        if (error.message?.includes("Unauthorized") || error.message?.includes("401")) {
          // Token is invalid, redirect to authentication
          tokenService.clearTokens();
          setItem("savedRedirectTo", location.pathname);
          navigate("/authentication", { replace: true, state: { from: location.pathname } });
        } else if (error.message?.includes("forbidden") || error.message?.includes("403")) {
          // User doesn't have permission
          navigate("/unauthorized", { replace: true });
        } else {
          // Other errors, redirect to unauthorized for safety
          navigate("/unauthorized", { replace: true });
        }

        return false;
      }
    };

    checkAuthentication();
  }, [navigate, location.pathname, initialize, isInitialized]);

  if (!isAuthenticated || !isLoaded || !isAuthorized) {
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
  } else {
    return children;
  }
};

export default AuthGuard;
