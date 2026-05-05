import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import AuthGuard from "./AuthGuard";
import { BrowserRouter } from "react-router-dom";
import AuthenticationService from "../services/AuthenticationService/authenticationService";
import tokenService from "../services/TokenService/tokenService";
import {
  checkPermissions,
  validateAccess,
} from "../utils/PermissionUtils/perm-utils";
import React from "react";
import { NotificationProvider } from "../providers/NotificationProvider";

// Mock the AuthenticationService
vi.mock("../services/AuthenticationService/authenticationService", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      ValidateAuthentication: vi.fn(),
    })),
  };
});

// Mock the TokenService
vi.mock("../services/TokenService/tokenService", () => {
  return {
    default: {
      getValidAccessToken: vi.fn(),
      getAuthHeader: vi.fn(),
      clearTokens: vi.fn(),
    },
  };
});

// Mock the permission utils
vi.mock("../utils/PermissionUtils/perm-utils", () => {
  return {
    checkPermissions: vi.fn(),
    validateAccess: vi.fn(),
    clearPermissions: vi.fn(),
  };
});

// Define a mock navigate function
const mockNavigate = vi.fn();
// Define a mock location object
const mockLocation = { pathname: "/test-path" };

// Mock react-router-dom
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
  BrowserRouter: ({ children }) => (
    <div data-testid="browser-router">{children}</div>
  ),
}));

// Mock the loader component
const originalCreateElement = document.createElement.bind(document);
document.createElement = (tagName) => {
  if (tagName === "modus-wc-loader") {
    const element = originalCreateElement("div");
    element.setAttribute("aria-label", "Loading ring");
    element.setAttribute("data-testid", "loader");
    element.innerText = "Loading...";
    return element;
  }
  return originalCreateElement(tagName);
};

describe("AuthGuard Component", () => {
  beforeEach(() => {
    // Clear mocks
    vi.clearAllMocks();
  });

  it("should render loading state when authentication is in progress", async () => {
    // Mock useState for isAuthenticated and isLoaded
    vi.spyOn(React, "useState")
      .mockImplementationOnce(() => [false, vi.fn()]) // isAuthenticated
      .mockImplementationOnce(() => [false, vi.fn()]); // isLoaded

    // Mock the authentication service but don't resolve the promise yet
    const mockValidateAuthentication = vi
      .fn()
      .mockImplementation(() => new Promise(() => {})); // Never resolves
    const mockAuthService = {
      ValidateAuthentication: mockValidateAuthentication,
    };
    AuthenticationService.mockImplementation(() => mockAuthService);

    // Render the component
    render(
      <BrowserRouter>
        <NotificationProvider>
          <AuthGuard>
            <div>Protected Content</div>
          </AuthGuard>
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Check that the loading indicator is shown
    expect(screen.getByTestId("loader")).toBeInTheDocument();
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
  });

  it("should render children when user is authenticated and loaded", async () => {
    // Reset the useState spy from previous test
    vi.restoreAllMocks();

    // Instead of mocking useState, let's mock the successful authentication path
    tokenService.getValidAccessToken.mockResolvedValue("valid-token");
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer valid-token",
    });

    // Mock the permission checks to succeed
    checkPermissions.mockResolvedValue(undefined);
    validateAccess.mockResolvedValue(true);

    // Mock the authentication service to return true
    const mockValidateAuthentication = vi.fn().mockResolvedValue(true);
    const mockAuthService = {
      ValidateAuthentication: mockValidateAuthentication,
    };
    AuthenticationService.mockImplementation(() => mockAuthService);

    // Render the component
    render(
      <BrowserRouter>
        <NotificationProvider>
          <AuthGuard>
            <div data-testid="protected-content">Protected Content</div>
          </AuthGuard>
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Wait for authentication to complete
    await waitFor(() => {
      expect(tokenService.getValidAccessToken).toHaveBeenCalled();
      expect(checkPermissions).toHaveBeenCalled();
      expect(validateAccess).toHaveBeenCalled();
    });

    // The content should eventually be shown after the state updates
    await waitFor(
      () => {
        expect(screen.getByTestId("protected-content")).toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });
});

it("should navigate to authentication page when token is invalid", async () => {
  // Reset mocks
  vi.restoreAllMocks();
  mockNavigate.mockClear();

  // Mock the token service to return no valid token
  tokenService.getValidAccessToken.mockResolvedValue(null);

  // Mock the authentication service (shouldn't be called in this case)
  const mockValidateAuthentication = vi.fn();
  const mockAuthService = {
    ValidateAuthentication: mockValidateAuthentication,
  };
  AuthenticationService.mockImplementation(() => mockAuthService);

  // Render the component
  render(
    <BrowserRouter>
      <NotificationProvider>
        <AuthGuard>
          <div>Protected Content</div>
        </AuthGuard>
      </NotificationProvider>
    </BrowserRouter>,
  );

  // Wait for the authentication check to complete
  await waitFor(() => {
    // Verify navigation to authentication page
    expect(mockNavigate).toHaveBeenCalledWith("/authentication");
  });

  // The authentication service should not be called if token is invalid
  expect(mockValidateAuthentication).not.toHaveBeenCalled();
});

it("should navigate to unauthorized page when user does not have access", async () => {
  // Clear previous mock calls
  mockNavigate.mockClear();

  // Mock the token service to return a valid token
  tokenService.getValidAccessToken.mockResolvedValue("valid-token");
  tokenService.getAuthHeader.mockResolvedValue({
    Authorization: "Bearer valid-token",
  });

  // Mock the permission checks - checkPermissions succeeds but validateAccess returns false
  checkPermissions.mockResolvedValue(undefined);
  validateAccess.mockResolvedValue(false);

  // Mock the authentication service to return false
  const mockValidateAuthentication = vi.fn().mockResolvedValue(false);
  const mockAuthService = {
    ValidateAuthentication: mockValidateAuthentication,
  };
  AuthenticationService.mockImplementation(() => mockAuthService);

  // Render the component
  render(
    <BrowserRouter>
      <NotificationProvider>
        <AuthGuard>
          <div>Protected Content</div>
        </AuthGuard>
      </NotificationProvider>
    </BrowserRouter>,
  );

  // Wait for the authentication check to complete
  await waitFor(() => {
    expect(mockNavigate).toHaveBeenCalledWith("/unauthorized");
  });

  // The protected content should not be rendered
  expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
});
