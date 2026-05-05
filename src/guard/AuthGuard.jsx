import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import tokenService from "../services/TokenService/tokenService";
import {
  checkPermissions,
  validateAccess,
} from "../utils/PermissionUtils/perm-utils";
import { useNotifications } from "../providers/NotificationProvider";
import { jwtDecode } from "jwt-decode";
import {
  getItemFromLocalStorage,
  setItemInLocalStorage,
} from "../utils/LocalstorageUtil/localstorage-utils";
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
          setItemInLocalStorage("savedRedirectTo", location.pathname);
          navigate("/authentication");
          return;
        }

        // Authentication successful
        setIsAuthenticated(true);
        setIsLoaded(true);

        // Check authorization after successful authentication
        const hasAccess = await checkAuthorization();

        if (hasAccess && !isInitialized && !initializingRef.current) {
          initializingRef.current = true;
          const idToken = getItemFromLocalStorage("idToken");
          if (idToken) {
            try {
              const decoded = jwtDecode(idToken);
              const userId = decoded.sub || decoded.userId || decoded.email;

              if (userId) {
                await initialize(userId);
              } else {
                console.warn("No userId found in token");
                initializingRef.current = false;
              }
            } catch (error) {
              console.error("Error initializing notifications:", error);
              initializingRef.current = false;
            }
          } else {
            console.warn("No idToken found in localStorage");
            initializingRef.current = false;
          }
        }
      } catch (error) {
        console.error("Authentication check failed:", error);
        setIsAuthenticated(false);
        setIsAuthorized(false);
        setItemInLocalStorage("savedRedirectTo", location.pathname);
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
          navigate("/unauthorized");
          return false;
        }

        setIsAuthorized(true);
        return true;
      } catch (error) {
        console.error("Authorization check failed:", error);

        // Handle specific error cases
        if (
          error.message?.includes("Unauthorized") ||
          error.message?.includes("401")
        ) {
          // Token is invalid, redirect to authentication
          tokenService.clearTokens();
          setItemInLocalStorage("savedRedirectTo", location.pathname);
          navigate("/authentication", { state: { from: location.pathname } });
        } else if (
          error.message?.includes("forbidden") ||
          error.message?.includes("403")
        ) {
          // User doesn't have permission
          navigate("/unauthorized");
        } else {
          // Other errors, redirect to unauthorized for safety
          navigate("/unauthorized");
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
