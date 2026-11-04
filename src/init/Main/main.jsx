import { createRoot } from "react-dom/client";
import "./main.css";
import router from "../../routers/router";
import { RouterProvider } from "react-router-dom";
import { defineCustomElements } from "@trimble-oss/moduswebcomponents/loader";
import "@trimble-oss/moduswebcomponents";
import { NotificationProvider } from "../../providers/NotificationProvider";
import ErrorBoundary from "../../components/common/ErrorBoundary/ErrorBoundary";
import { injectTypographyTokens } from "../../utils/FormUtils/typographyInjector";
import { initGainsightPx } from "../../services/GainsightService/gainsightBootstrap";

initGainsightPx();
injectTypographyTokens();
defineCustomElements();

createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <NotificationProvider>
      <RouterProvider router={router} />
    </NotificationProvider>
  </ErrorBoundary>
);
