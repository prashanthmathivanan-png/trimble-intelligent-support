import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import AuthenticatedPage from "./authenticatedPage";
import { BrowserRouter } from "react-router-dom";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";

// Mock the AuthenticationService
vi.mock("../../services/AuthenticationService/authenticationService", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      GetAuthCodeFromURLAndStoreInLocalStorage: vi.fn().mockResolvedValue(),
      GetAccessToken: vi.fn().mockResolvedValue("mock-access-token"),
    })),
  };
});

// Mock the permission utils
vi.mock("../../utils/PermissionUtils/perm-utils", () => {
  return {
    fetchUserPermissions: vi.fn().mockResolvedValue({
      roles: ["InternalUser"],
      accountId: "test-account-id",
    }),
    validateAccess: vi.fn().mockResolvedValue(true),
    checkPermissions: vi.fn().mockResolvedValue(undefined),
    clearPermissions: vi.fn(),
  };
});

// Mock navigate function
const mockNavigate = vi.fn();

// Mock router hooks
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe("AuthenticatedPage Component", () => {
  beforeEach(() => {
    // Clear mocks
    vi.clearAllMocks();

    // Mock window.location.href
    delete window.location;
    window.location = { href: "https://example.com?code=mock-auth-code" };
  });

  it("should render the loading spinner", async () => {
    // Test
    render(
      <BrowserRouter>
        <AuthenticatedPage />
      </BrowserRouter>
    );

    // Assert
    expect(document.querySelector("modus-wc-loader")).toBeTruthy();
  });

  it("should process the authentication code from URL and navigate to home", async () => {
    // Test
    render(
      <BrowserRouter>
        <AuthenticatedPage />
      </BrowserRouter>
    );

    // Assert
    const authService = AuthenticationService.mock.results[0].value;

    await waitFor(() => {
      expect(authService.GetAuthCodeFromURLAndStoreInLocalStorage).toHaveBeenCalledWith(
        "https://example.com?code=mock-auth-code"
      );
      expect(authService.GetAccessToken).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/home", { replace: true });
    });
  });
});
