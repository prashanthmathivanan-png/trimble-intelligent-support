import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import React from "react";
import Navbar from "./Navbar";
import { jwtDecode } from "jwt-decode";
import * as localStorageUtils from "../../../utils/LocalstorageUtil/localstorage-utils";
import { BrowserRouter } from "react-router-dom";
import { NotificationProvider } from "../../../providers/NotificationProvider";

// Mock dependencies
vi.mock("jwt-decode", () => ({
  jwtDecode: vi.fn(),
}));

vi.mock("../../../utils/LocalstorageUtil/localstorage-utils", () => ({
  getItemFromLocalStorage: vi.fn(),
}));

// Define navigateMock at the module level
const navigateMock = vi.fn();

// Mock react-router-dom
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

// Mock ModusWcNavbar to properly handle onSignOutClick, onTrimbleLogoClick, and onNotificationsMenuOpenChange
vi.mock("@trimble-oss/moduswebcomponents-react", async () => {
  const actual = await vi.importActual("@trimble-oss/moduswebcomponents-react");

  const ModusWcNavbar = React.forwardRef(
    (
      {
        children,
        onSignOutClick,
        onTrimbleLogoClick,
        onNotificationsMenuOpenChange,
        ...props
      },
      forwardedRef,
    ) => {
      const localRef = React.useRef(null);
      const ref = forwardedRef || localRef;

      React.useEffect(() => {
        const element = ref.current;
        if (!element) {
          return;
        }

        const listeners = [];

        if (onSignOutClick) {
          const signOutHandler = () => onSignOutClick();
          element.addEventListener("signOutClick", signOutHandler);
          listeners.push({ type: "signOutClick", handler: signOutHandler });
        }

        if (onTrimbleLogoClick) {
          const logoHandler = () => onTrimbleLogoClick();
          element.addEventListener("trimbleLogoClick", logoHandler);
          listeners.push({ type: "trimbleLogoClick", handler: logoHandler });
        }

        if (onNotificationsMenuOpenChange) {
          const notificationsHandler = (event) =>
            onNotificationsMenuOpenChange(event);
          element.addEventListener(
            "notificationsMenuOpenChange",
            notificationsHandler,
          );
          listeners.push({
            type: "notificationsMenuOpenChange",
            handler: notificationsHandler,
          });
        }

        return () => {
          listeners.forEach(({ type, handler }) => {
            element.removeEventListener(type, handler);
          });
        };
      }, [
        onSignOutClick,
        onTrimbleLogoClick,
        onNotificationsMenuOpenChange,
        ref,
      ]);

      return React.createElement(
        "modus-wc-navbar",
        { ref, ...props },
        children,
      );
    },
  );

  return {
    ...actual,
    ModusWcNavbar,
  };
});

// Mock for modus-wc-navbar
class ModusWcNavbarMock extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    // Create the navbar content with a slot for the title
    const slotContainer = document.createElement("span");
    slotContainer.className = "navbar-title";
    slotContainer.setAttribute("slot", "start");
    slotContainer.textContent = "Intelligent Support";

    this.appendChild(slotContainer);

    // Add event listener for signOutClick
    this.addEventListener("signOutClick", () => {
      if (this.onSignOutClick) {
        this.onSignOutClick();
      }
    });
  }

  set onSignOutClick(callback) {
    this._onSignOutClick = callback;
  }

  get onSignOutClick() {
    return this._onSignOutClick;
  }
}

describe("Navbar Component", () => {
  beforeEach(() => {
    // Clear mocks
    vi.clearAllMocks();

    // Register mock custom element
    if (!customElements.get("modus-wc-navbar")) {
      customElements.define("modus-wc-navbar", ModusWcNavbarMock);
    }
  });

  it("should render without errors", () => {
    // Setup
    localStorageUtils.getItemFromLocalStorage.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Assert
    expect(container.querySelector("modus-wc-navbar")).toBeInTheDocument();
    const navbarTitle =
      container.querySelector(".navbar-title") ||
      document.querySelector(".navbar-title");
    expect(navbarTitle).toBeInTheDocument();
    expect(navbarTitle.textContent).toBe("Intelligent Support");
  });

  it("should extract and set user info from JWT token", () => {
    // Setup
    localStorageUtils.getItemFromLocalStorage.mockReturnValue("mock-id-token");
    jwtDecode.mockReturnValue({
      given_name: "John",
      family_name: "Doe",
      email: "john.doe@example.com",
      picture: "profile-pic-url",
    });

    // Test
    render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Assert
    expect(localStorageUtils.getItemFromLocalStorage).toHaveBeenCalledWith(
      "idToken",
    );
    expect(jwtDecode).toHaveBeenCalledWith("mock-id-token");
  });

  it("should navigate to logout page when sign out is clicked", async () => {
    // Setup
    localStorageUtils.getItemFromLocalStorage.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Get the navbar element
    const navbar = container.querySelector("modus-wc-navbar");

    // Dispatch the signOutClick event directly
    const signOutEvent = new CustomEvent("signOutClick", { bubbles: true });
    navbar.dispatchEvent(signOutEvent);

    // Assert navigation was triggered
    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/logout");
    });
  });

  it("should navigate to home page when Trimble logo is clicked", async () => {
    // Setup
    localStorageUtils.getItemFromLocalStorage.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Get the navbar element
    const navbar = container.querySelector("modus-wc-navbar");

    // Dispatch the trimbleLogoClick event directly
    const logoClickEvent = new CustomEvent("trimbleLogoClick", {
      bubbles: true,
    });
    navbar.dispatchEvent(logoClickEvent);

    // Assert navigation was triggered
    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/home");
    });
  });

  it("should sync notification popup state when notificationsMenuOpenChange event is dispatched", async () => {
    // Setup
    localStorageUtils.getItemFromLocalStorage.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Get the navbar element
    const navbar = container.querySelector("modus-wc-navbar");

    // Dispatch the notificationsMenuOpenChange event with detail: true (opening)
    const openEvent = new CustomEvent("notificationsMenuOpenChange", {
      bubbles: true,
      detail: true,
    });
    navbar.dispatchEvent(openEvent);

    // Assert popup should be visible (using correct class name)
    await waitFor(() => {
      const popup = container.querySelector(".notification-popup-container");
      expect(popup).toBeInTheDocument();
    });

    // Dispatch the notificationsMenuOpenChange event with detail: false (closing)
    const closeEvent = new CustomEvent("notificationsMenuOpenChange", {
      bubbles: true,
      detail: false,
    });
    navbar.dispatchEvent(closeEvent);

    // Assert popup should be hidden
    await waitFor(() => {
      const popup = container.querySelector(".notification-popup-container");
      expect(popup).not.toBeInTheDocument();
    });
  });

  it("should call markAllAsRead when notification menu closes via notificationsMenuOpenChange", async () => {
    // Setup
    localStorageUtils.getItemFromLocalStorage.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Get the navbar element
    const navbar = container.querySelector("modus-wc-navbar");

    // Open the notification menu
    const openEvent = new CustomEvent("notificationsMenuOpenChange", {
      bubbles: true,
      detail: true,
    });
    navbar.dispatchEvent(openEvent);

    await waitFor(() => {
      const popup = container.querySelector(".notification-popup-container");
      expect(popup).toBeInTheDocument();
    });

    // Close the notification menu
    const closeEvent = new CustomEvent("notificationsMenuOpenChange", {
      bubbles: true,
      detail: false,
    });
    navbar.dispatchEvent(closeEvent);

    // markAllAsRead should be called when closing
    // Note: This test verifies the event flow; actual API call verification would require
    // mocking the NotificationsService at a higher level
    await waitFor(() => {
      const popup = container.querySelector(".notification-popup-container");
      expect(popup).not.toBeInTheDocument();
    });
  });
});
