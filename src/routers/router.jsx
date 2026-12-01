import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import HomePage from "../views/HomePage/HomePage";
import AuthenticationComponent from "../auth/Authentication/authenticationPage";
import AuthenticatedComponent from "../auth/Authenticated/authenticatedPage";
import AuthGuard from "../guard/AuthGuard";
import LogoutPage from "../auth/LogoutPage/logoutPage";
import Unauthorized from "../views/Unauthorized/Unauthorized";
import CaseCreationRoute from "../views/CaseCreation/CaseCreationRoute";
import TicketView from "../views/TicketView/TicketView";
import AnalyticsPage from "../views/Analytics/AnalyticsPage";
import ErrorFallback from "../components/common/ErrorBoundary/ErrorFallback";

const router = createBrowserRouter([
  {
    element: <Outlet />,
    errorElement: <ErrorFallback />,
    children: [
      {
        path: "/",
        element: <AuthenticationComponent />,
      },
      {
        path: "/home",
        element: (
          <AuthGuard>
            <HomePage />
          </AuthGuard>
        ),
      },
      {
        path: "/analytics",
        element: (
          <AuthGuard>
            <AnalyticsPage />
          </AuthGuard>
        ),
      },
      {
        path: "/warranty-claim-request",
        element: (
          <AuthGuard>
            <CaseCreationRoute />
          </AuthGuard>
        ),
      },
      {
        path: "/service-admin-support",
        element: (
          <AuthGuard>
            <CaseCreationRoute />
          </AuthGuard>
        ),
      },
      {
        path: "/repair-support",
        element: (
          <AuthGuard>
            <CaseCreationRoute />
          </AuthGuard>
        ),
      },
      {
        path: "/rma-request",
        element: (
          <AuthGuard>
            <CaseCreationRoute />
          </AuthGuard>
        ),
      },
      {
        path: "/support-request",
        element: (
          <AuthGuard>
            <CaseCreationRoute />
          </AuthGuard>
        ),
      },
      {
        path: "/service-parts-support",
        element: (
          <AuthGuard>
            <CaseCreationRoute />
          </AuthGuard>
        ),
      },
      {
        path: "/ticket-view",
        element: (
          <AuthGuard>
            <Navigate to="/home" replace />
          </AuthGuard>
        ),
      },
      {
        path: "/ticket-view/:caseId",
        element: (
          <AuthGuard>
            <TicketView />
          </AuthGuard>
        ),
      },
      {
        path: "/unauthorized",
        element: <Unauthorized />,
      },
      {
        path: "/authenticated",
        element: <AuthenticatedComponent />,
      },
      {
        path: "/authentication",
        element: <AuthenticationComponent />,
      },
      {
        path: "/logout",
        element: <LogoutPage />,
      },
    ],
  },
]);

export default router;
