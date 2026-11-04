import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import AuthGuard from "./AuthGuard";
import { BrowserRouter } from "react-router-dom";
import AuthenticationService from "../services/AuthenticationService/authenticationService";
import tokenService from "../services/TokenService/tokenService";
import { checkPermissions, validateAccess } from "../utils/PermissionUtils/perm-utils";
import { GainsightService } from "../services/GainsightService/gainsightService";
import { getItem, setItem } from "../utils/StorageUtil/storage-utils";
import { jwtDecode } from "jwt-decode";
import React from "react";

const { mockInitialize } = vi.hoisted(() => ({
  mockInitialize: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../services/AuthenticationService/authenticationService", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      ValidateAuthentication: vi.fn(),
    })),
  };
});

vi.mock("../services/TokenService/tokenService", () => {
  return {
    default: {
      getValidAccessToken: vi.fn(),
      getAuthHeader: vi.fn(),
      clearTokens: vi.fn(),
    },
  };
});

vi.mock("../utils/PermissionUtils/perm-utils", () => {
  return {
    checkPermissions: vi.fn(),
    validateAccess: vi.fn(),
    clearPermissions: vi.fn(),
  };
});

vi.mock("../services/GainsightService/gainsightService", () => ({
  GainsightService: {
    identifyCurrentUser: vi.fn(),
    reset: vi.fn(),
  },
}));

vi.mock("../utils/StorageUtil/storage-utils", () => ({
  getItem: vi.fn(),
  setItem: vi.fn(),
}));

vi.mock("jwt-decode", () => ({
  jwtDecode: vi.fn(),
}));

vi.mock("../providers/useNotifications", () => ({
  useNotifications: () => ({
    initialize: mockInitialize,
    isInitialized: false,
  }),
}));

const mockNavigate = vi.fn();
const mockLocation = { pathname: "/test-path" };

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
  BrowserRouter: ({ children }) => <div data-testid="browser-router">{children}</div>,
}));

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

const renderAuthGuard = (children = <div data-testid="protected-content">Protected Content</div>) =>
  render(
    <BrowserRouter>
      <AuthGuard>{children}</AuthGuard>
    </BrowserRouter>
  );

const mockSuccessfulAuth = () => {
  tokenService.getValidAccessToken.mockResolvedValue("valid-token");
  tokenService.getAuthHeader.mockResolvedValue({
    Authorization: "Bearer valid-token",
  });
  checkPermissions.mockResolvedValue(undefined);
  validateAccess.mockResolvedValue(true);
  AuthenticationService.mockImplementation(() => ({
    ValidateAuthentication: vi.fn().mockResolvedValue(true),
  }));
};

describe("AuthGuard Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInitialize.mockResolvedValue(undefined);
    getItem.mockReturnValue(null);
    jwtDecode.mockReset();
    GainsightService.identifyCurrentUser.mockReset();
  });

  it("should render loading state when authentication is in progress", async () => {
    vi.spyOn(React, "useState")
      .mockImplementationOnce(() => [false, vi.fn()])
      .mockImplementationOnce(() => [false, vi.fn()]);

    AuthenticationService.mockImplementation(() => ({
      ValidateAuthentication: vi.fn().mockImplementation(() => new Promise(() => {})),
    }));

    renderAuthGuard(<div>Protected Content</div>);

    expect(screen.getByTestId("loader")).toBeInTheDocument();
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
  });

  it("should render children when user is authenticated and loaded", async () => {
    vi.restoreAllMocks();
    mockSuccessfulAuth();

    renderAuthGuard();

    await waitFor(() => {
      expect(tokenService.getValidAccessToken).toHaveBeenCalled();
      expect(checkPermissions).toHaveBeenCalled();
      expect(validateAccess).toHaveBeenCalled();
    });

    await waitFor(
      () => {
        expect(screen.getByTestId("protected-content")).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it("should identify the Gainsight user when auth succeeds and id token is present", async () => {
    mockSuccessfulAuth();
    const decodedToken = {
      sub: "user-123",
      email: "user@example.com",
      given_name: "Jane",
      family_name: "Doe",
    };
    getItem.mockImplementation((key) => (key === "idToken" ? "mock-id-token" : null));
    jwtDecode.mockReturnValue(decodedToken);

    renderAuthGuard();

    await waitFor(() => {
      expect(jwtDecode).toHaveBeenCalledWith("mock-id-token");
      expect(GainsightService.identifyCurrentUser).toHaveBeenCalledWith(decodedToken);
    });

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
  });

  it("should initialize notifications with the identified user id after Gainsight identify", async () => {
    mockSuccessfulAuth();
    getItem.mockImplementation((key) => (key === "idToken" ? "mock-id-token" : null));
    jwtDecode.mockReturnValue({
      sub: "user-456",
      email: "user@example.com",
    });

    renderAuthGuard();

    await waitFor(() => {
      expect(GainsightService.identifyCurrentUser).toHaveBeenCalled();
      expect(mockInitialize).toHaveBeenCalledWith("user-456");
    });
  });

  it("should not identify Gainsight when id token is missing", async () => {
    mockSuccessfulAuth();
    getItem.mockReturnValue(null);

    renderAuthGuard();

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });

    expect(jwtDecode).not.toHaveBeenCalled();
    expect(GainsightService.identifyCurrentUser).not.toHaveBeenCalled();
  });

  it("should still authorize the user when Gainsight identify throws", async () => {
    mockSuccessfulAuth();
    getItem.mockImplementation((key) => (key === "idToken" ? "mock-id-token" : null));
    jwtDecode.mockReturnValue({
      sub: "user-789",
      email: "user@example.com",
    });
    GainsightService.identifyCurrentUser.mockImplementation(() => {
      throw new Error("Gainsight unavailable");
    });

    renderAuthGuard();

    await waitFor(() => {
      expect(GainsightService.identifyCurrentUser).toHaveBeenCalled();
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });

    expect(mockNavigate).not.toHaveBeenCalledWith("/unauthorized", expect.anything());
    expect(mockNavigate).not.toHaveBeenCalledWith("/authentication", expect.anything());
  });

  it("should still authorize the user when id token decode fails", async () => {
    mockSuccessfulAuth();
    getItem.mockImplementation((key) => (key === "idToken" ? "bad-token" : null));
    jwtDecode.mockImplementation(() => {
      throw new Error("Invalid token");
    });

    renderAuthGuard();

    await waitFor(() => {
      expect(jwtDecode).toHaveBeenCalledWith("bad-token");
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });

    expect(GainsightService.identifyCurrentUser).not.toHaveBeenCalled();
  });

  it("should not identify Gainsight when the user is unauthorized", async () => {
    tokenService.getValidAccessToken.mockResolvedValue("valid-token");
    checkPermissions.mockResolvedValue(undefined);
    validateAccess.mockResolvedValue(false);
    getItem.mockImplementation((key) => (key === "idToken" ? "mock-id-token" : null));
    jwtDecode.mockReturnValue({ sub: "user-123" });

    renderAuthGuard(<div>Protected Content</div>);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/unauthorized", { replace: true });
    });

    expect(GainsightService.identifyCurrentUser).not.toHaveBeenCalled();
  });

  it("should navigate to authentication page when token is invalid", async () => {
    tokenService.getValidAccessToken.mockResolvedValue(null);
    const mockValidateAuthentication = vi.fn();
    AuthenticationService.mockImplementation(() => ({
      ValidateAuthentication: mockValidateAuthentication,
    }));

    renderAuthGuard(<div>Protected Content</div>);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/authentication", { replace: true });
    });

    expect(mockValidateAuthentication).not.toHaveBeenCalled();
    expect(GainsightService.identifyCurrentUser).not.toHaveBeenCalled();
    expect(setItem).toHaveBeenCalledWith("savedRedirectTo", "/test-path");
  });

  it("should navigate to unauthorized page when user does not have access", async () => {
    tokenService.getValidAccessToken.mockResolvedValue("valid-token");
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer valid-token",
    });
    checkPermissions.mockResolvedValue(undefined);
    validateAccess.mockResolvedValue(false);
    AuthenticationService.mockImplementation(() => ({
      ValidateAuthentication: vi.fn().mockResolvedValue(false),
    }));

    renderAuthGuard(<div>Protected Content</div>);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/unauthorized", { replace: true });
    });

    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
    expect(GainsightService.identifyCurrentUser).not.toHaveBeenCalled();
  });
});
