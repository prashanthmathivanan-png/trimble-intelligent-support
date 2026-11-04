import React, { useEffect } from "react";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";
import "../../init/App/App.css";

const AuthenticationComponent = () => {
  const authService = new AuthenticationService();

  useEffect(() => {
    const authUrl = authService.GetAuthCodeUrl();
    sessionStorage.setItem("authRedirected", "true");
    window.location.href = authUrl;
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

export default AuthenticationComponent;
