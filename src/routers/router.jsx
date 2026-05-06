import { createBrowserRouter, Outlet } from "react-router-dom";
import HomePage from "../views/HomePage/HomePage";
import AuthenticationComponent from "../auth/Authentication/authenticationPage";
import AuthenticatedComponent from "../auth/Authenticated/authenticatedPage";
import AuthGuard from "../guard/AuthGuard";
import LogoutPage from "../auth/LogoutPage/logoutPage";
import WarrantyClaimPage from "../views/WarrantyClaimPage/WarrantyClaimPage";
import Unauthorized from "../views/Unauthorized/Unauthorized";
import WarrantyClaim from "../views/WarrantyClaim/WarrantyClaim";
import WarrantyClaimSelection from "../views/WarrantyClaimSelection/WarrantyClaimSelection";
import TicketView from "../views/TicketView/TicketView";
import ErrorFallback from "../components/common/ErrorBoundary/ErrorFallback";

const routerBasename =
  import.meta.env.BASE_URL && import.meta.env.BASE_URL !== "/"
    ? import.meta.env.BASE_URL.replace(/\/$/, "")
    : undefined;

const router = createBrowserRouter(
  [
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
        path: "/warranty-claim-selection",
        element: (
          <AuthGuard>
            <WarrantyClaimSelection />
          </AuthGuard>
        ),
      },
      {
        path: "/warranty-claim",
        element: (
          <AuthGuard>
            <WarrantyClaimPage />
          </AuthGuard>
        ),
      },
      {
        path: "/warranty-claim-request",
        element: (
          <AuthGuard>
            <WarrantyClaim />
          </AuthGuard>
        ),
      },
      {
        path: "/ticket-view",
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
  ],
  routerBasename ? { basename: routerBasename } : undefined,
);

export default router;
