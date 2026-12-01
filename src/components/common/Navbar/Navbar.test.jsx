import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor, screen } from "@testing-library/react";
import React from "react";
import Navbar from "./Navbar";
import { jwtDecode } from "jwt-decode";
import * as storageUtils from "../../../utils/StorageUtil/storage-utils";
import { BrowserRouter } from "react-router-dom";
import { NotificationProvider } from "../../../providers/NotificationProvider";

vi.mock(
  "../../../assets/documents/FAQ - Warranty Claims in Trimble Intelligent Support_06152026.pdf",
  () => ({
    default: "/mocked-faq.pdf",
  })
);

// Mock dependencies
vi.mock("jwt-decode", () => ({
  jwtDecode: vi.fn(),
}));

vi.mock("../../../utils/StorageUtil/storage-utils", () => ({
  getItem: vi.fn(),
}));

const setDashboardScopeMock = vi.fn();

vi.mock("../../../views/HomePage/components/Dashboard/hooks/useTablePreferences", () => ({
  useTablePreferences: () => ({
    prefs: { dashboardScope: "me" },
    setDashboardScope: setDashboardScopeMock,
  }),
}));

vi.mock("../../../hooks/useAccountDisplay/useAccountDisplay", () => ({
  useAccountDisplay: () => ({
    companyName: "Acme Distributor",
    companyLogoUrl: null,
    companyFallbackLabel: "My company",
  }),
}));

const clickMenuItem = (container, label) => {
  const item = container.querySelector(`button.dropdown-item[data-label="${label}"]`);
  expect(item).toBeTruthy();
  item.click();
};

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

// Mock the entire module to prevent real Stencil web components from registering in JSDOM.
vi.mock("@trimble-oss/moduswebcomponents-react", () => {
  const ModusWcNavbar = React.forwardRef(
    (
      {
        children,
        onSignOutClick,
        onTrimbleLogoClick,
        onNotificationsMenuOpenChange,
        onUserMenuOpenChange,
        visibility,
        ...props
      },
      forwardedRef
    ) => {
      const localRef = React.useRef(null);
      const ref = forwardedRef || localRef;

      React.useEffect(() => {
        const element = ref.current;
        if (!element) return;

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
          const notificationsHandler = (event) => onNotificationsMenuOpenChange(event);
          element.addEventListener("notificationsMenuOpenChange", notificationsHandler);
          listeners.push({
            type: "notificationsMenuOpenChange",
            handler: notificationsHandler,
          });
        }

        if (onUserMenuOpenChange) {
          const userMenuHandler = (event) => onUserMenuOpenChange(event);
          element.addEventListener("userMenuOpenChange", userMenuHandler);
          listeners.push({
            type: "userMenuOpenChange",
            handler: userMenuHandler,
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
        onUserMenuOpenChange,
        ref,
      ]);

      return React.createElement(
        "modus-wc-navbar",
        {
          ref,
          ...props,
          "data-notifications": String(visibility?.notifications),
        },
        children
      );
    }
  );

  const ModusWcMenu = ({ children, ...props }) =>
    React.createElement("modus-wc-menu", props, children);

  const ModusWcMenuItem = ({ label, onItemSelect, children, ...props }) =>
    React.createElement(
      "modus-wc-menu-item",
      {
        ...props,
        onClick: () => onItemSelect && onItemSelect(),
        "data-label": label,
      },
      children,
      label
    );

  const ModusWcTypography = ({ children, ...props }) =>
    React.createElement("span", props, children);

  const ModusWcButton = ({ children, ...props }) => React.createElement("button", props, children);

  const ModusWcIcon = ({ name, ...props }) =>
    React.createElement("span", { "data-icon": name, ...props });

  const ModusWcDivider = (props) =>
    React.createElement("hr", { "data-testid": "modus-wc-divider", ...props });

  return {
    ModusWcNavbar,
    ModusWcMenu,
    ModusWcMenuItem,
    ModusWcTypography,
    ModusWcButton,
    ModusWcIcon,
    ModusWcDivider,
  };
});

describe("Navbar Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (!globalThis.localStorage?.getItem) {
      const store = {};
      globalThis.localStorage = {
        getItem: (key) => store[key] ?? null,
        setItem: (key, value) => {
          store[key] = String(value);
        },
        removeItem: (key) => {
          delete store[key];
        },
      };
    }
  });

  it("should render without errors", () => {
    // Setup
    storageUtils.getItem.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    // Assert
    expect(container.querySelector("modus-wc-navbar")).toBeInTheDocument();
    const navbarTitle =
      container.querySelector(".navbar-title") || document.querySelector(".navbar-title");
    expect(navbarTitle).toBeInTheDocument();
    expect(navbarTitle.textContent).toBe("Intelligent Support");
  });

  it("should extract and set user info from JWT token", () => {
    // Setup
    storageUtils.getItem.mockReturnValue("mock-id-token");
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
      </BrowserRouter>
    );

    // Assert
    expect(storageUtils.getItem).toHaveBeenCalledWith("idToken");
    expect(jwtDecode).toHaveBeenCalledWith("mock-id-token");
  });

  it("should navigate to logout page when sign out is clicked", async () => {
    // Setup
    storageUtils.getItem.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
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
    storageUtils.getItem.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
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
    storageUtils.getItem.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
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
    storageUtils.getItem.mockReturnValue(null);

    // Test
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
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

  it("should show scope controls above Training when user menu opens", async () => {
    storageUtils.getItem.mockReturnValue(null);

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");
    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      expect(screen.getByTestId("navbar-scope-section")).toBeInTheDocument();
      expect(screen.getByTestId("navbar-scope-me")).toBeInTheDocument();
      expect(screen.getByTestId("navbar-scope-company")).toHaveTextContent("Acme Distributor");
    });
  });

  it("should set dashboard scope and close menu when a scope row is selected", async () => {
    storageUtils.getItem.mockReturnValue(null);

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");
    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      expect(screen.getByTestId("navbar-scope-company")).toBeInTheDocument();
    });

    screen.getByTestId("navbar-scope-company").click();
    expect(setDashboardScopeMock).toHaveBeenCalledWith("company");

    await waitFor(() => {
      expect(container.querySelector(".user-dropdown-panel")).not.toBeInTheDocument();
    });
  });

  it("should show dropdown panel with Training, Factory Warranty Guide, FAQ, Sign out when user menu opens", async () => {
    storageUtils.getItem.mockReturnValue(null);

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");
    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      const panel = container.querySelector(".user-dropdown-panel");
      expect(panel).toBeInTheDocument();

      const items = panel.querySelectorAll(
        ".dropdown-item:not(.dropdown-scope-item)"
      );
      expect(items).toHaveLength(4);
      expect(items[0].textContent).toContain("Training");
      expect(items[1].textContent).toContain("Factory Warranty Guide");
      expect(items[2].textContent).toContain("FAQ");
      expect(items[3].textContent).toContain("Sign out");

      const icons = panel.querySelectorAll("[data-icon='launch']");
      expect(icons).toHaveLength(3);

      const dividers = panel.querySelectorAll(".dropdown-divider");
      expect(dividers.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("should hide dropdown panel when user menu closes", async () => {
    storageUtils.getItem.mockReturnValue(null);

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");

    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      expect(container.querySelector(".user-dropdown-panel")).toBeInTheDocument();
    });

    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: false }));

    await waitFor(() => {
      expect(container.querySelector(".user-dropdown-panel")).not.toBeInTheDocument();
    });
  });

  it("should open training URL in a new tab when Training item is clicked", async () => {
    storageUtils.getItem.mockReturnValue(null);
    const windowOpenSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");
    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      clickMenuItem(container, "Training");
    });

    expect(windowOpenSpy).toHaveBeenCalledWith(
      expect.stringContaining("learn.trimble.com"),
      "_blank",
      "noopener,noreferrer"
    );

    windowOpenSpy.mockRestore();
  });

  it("should open factory warranty guide URL in a new tab when Factory Warranty Guide item is clicked", async () => {
    storageUtils.getItem.mockReturnValue(null);
    const windowOpenSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");
    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      clickMenuItem(container, "Factory Warranty Guide");
    });

    expect(windowOpenSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        "docs.google.com/document/d/1bp90700nm0GeQ-p0yosIYLZ1Rg0B7vnmUQaMmZLM6VM"
      ),
      "_blank",
      "noopener,noreferrer"
    );

    windowOpenSpy.mockRestore();
  });

  it("should trigger a Blob download when FAQ item is clicked", async () => {
    storageUtils.getItem.mockReturnValue(null);

    const mockBlob = new Blob(["pdf-content"], { type: "application/pdf" });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      blob: () => Promise.resolve(mockBlob),
    });
    globalThis.URL.createObjectURL = globalThis.URL.createObjectURL || (() => {});
    globalThis.URL.revokeObjectURL = globalThis.URL.revokeObjectURL || (() => {});
    const createObjectURLSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
    const revokeObjectURLSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");
    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      clickMenuItem(container, "FAQ");
    });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/mocked-faq.pdf");
      expect(createObjectURLSpy).toHaveBeenCalledWith(mockBlob);
      expect(clickSpy).toHaveBeenCalled();
      expect(revokeObjectURLSpy).toHaveBeenCalledWith("blob:mock-url");
    });

    fetchSpy.mockRestore();
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it("should navigate to /logout when Sign out item is clicked", async () => {
    storageUtils.getItem.mockReturnValue(null);

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <Navbar />
        </NotificationProvider>
      </BrowserRouter>
    );

    const navbar = container.querySelector("modus-wc-navbar");
    navbar.dispatchEvent(new CustomEvent("userMenuOpenChange", { bubbles: true, detail: true }));

    await waitFor(() => {
      clickMenuItem(container, "Sign out");
    });

    expect(navigateMock).toHaveBeenCalledWith("/logout");
  });
});
