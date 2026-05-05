import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import AuthenticationPage from "./authenticationPage";
import { BrowserRouter } from "react-router-dom";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";

// Mock the AuthenticationService
vi.mock("../../services/AuthenticationService/authenticationService", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      GetAuthCodeUrl: vi.fn().mockReturnValue("https://mock-auth-url.com"),
    })),
  };
});

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn().mockReturnValue(null),
  setItem: vi.fn(),
};
Object.defineProperty(window, "sessionStorage", {
  value: mockSessionStorage,
});

describe("AuthenticationPage Component", () => {
  beforeEach(() => {
    // Clear mocks
    vi.clearAllMocks();

    // Mock window.location.href
    delete window.location;
    window.location = { href: "" };
  });

  it("should redirect to the authentication URL", async () => {
    // Test
    render(
      <BrowserRouter>
        <AuthenticationPage />
      </BrowserRouter>,
    );

    // Assert - using waitFor because redirection happens in useEffect
    await waitFor(() => {
      expect(window.location.href).toBe("https://mock-auth-url.com");
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
        "authRedirected",
        "true",
      );
    });
  });

  it("should instantiate the AuthenticationService", async () => {
    // Test
    render(
      <BrowserRouter>
        <AuthenticationPage />
      </BrowserRouter>,
    );

    // Assert
    expect(AuthenticationService).toHaveBeenCalled();
  });
});
