import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./main.css";
import router from "../../routers/router";
import { RouterProvider } from "react-router-dom";
import { defineCustomElements } from "@trimble-oss/moduswebcomponents/loader";
import "@trimble-oss/moduswebcomponents";
import { NotificationProvider } from "../../providers/NotificationProvider";
import ErrorBoundary from "../../components/common/ErrorBoundary/ErrorBoundary";

defineCustomElements();

createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <NotificationProvider>
      <RouterProvider router={router} />
    </NotificationProvider>
  </ErrorBoundary>,
);
