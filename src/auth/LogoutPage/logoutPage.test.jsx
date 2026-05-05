import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import LogoutPage from "./logoutPage";
import { BrowserRouter } from "react-router-dom";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";

// Mock the AuthenticationService
vi.mock("../../services/AuthenticationService/authenticationService", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      LogoutUser: vi.fn().mockReturnValue("https://mock-logout-url.com"),
    })),
  };
});

describe("LogoutPage Component", () => {
  beforeEach(() => {
    // Clear mocks
    vi.clearAllMocks();

    // Mock window.location
    delete window.location;
    window.location = {
      href: "",
      replace: vi.fn(),
    };
  });

  it("should redirect to the logout URL", async () => {
    // Test
    render(
      <BrowserRouter>
        <LogoutPage />
      </BrowserRouter>,
    );

    // Wait for the useEffect to run
    await waitFor(() => {
      // Assert
      expect(window.location.href).toBe("https://mock-logout-url.com");
    });
  });

  it("should instantiate the AuthenticationService", () => {
    // Test
    render(
      <BrowserRouter>
        <LogoutPage />
      </BrowserRouter>,
    );

    // Assert
    expect(AuthenticationService).toHaveBeenCalled();
  });
});
