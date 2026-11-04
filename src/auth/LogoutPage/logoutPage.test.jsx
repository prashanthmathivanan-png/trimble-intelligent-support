import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import LogoutPage from "./logoutPage";
import { BrowserRouter } from "react-router-dom";
import AuthenticationService from "../../services/AuthenticationService/authenticationService";
import { GainsightService } from "../../services/GainsightService/gainsightService";
import { getItem, removeAllItems } from "../../utils/StorageUtil/storage-utils";
import { get } from "../../config/prod-config";

// Mock the AuthenticationService
vi.mock("../../services/AuthenticationService/authenticationService", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      LogoutUser: vi.fn().mockReturnValue("https://mock-logout-url.com"),
    })),
  };
});

vi.mock("../../utils/StorageUtil/storage-utils", () => {
  return {
    getItem: vi.fn(),
    removeAllItems: vi.fn(),
  };
});

vi.mock("../../services/GainsightService/gainsightService", () => ({
  GainsightService: {
    reset: vi.fn(),
  },
}));

vi.mock("../../config/prod-config", () => {
  return {
    get: vi.fn(),
  };
});

describe("LogoutPage Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    get.mockReturnValue("https://mock-app-base.com/authentication");

    delete window.location;
    window.location = {
      href: "",
      replace: vi.fn(),
    };
  });

  it("should redirect to the logout URL when id token exists", async () => {
    getItem.mockReturnValue("mock-id-token");

    render(
      <BrowserRouter>
        <LogoutPage />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(window.location.href).toBe("https://mock-logout-url.com");
      expect(removeAllItems).toHaveBeenCalled();
      expect(GainsightService.reset).toHaveBeenCalled();
    });
  });

  it("should redirect to configured auth page when id token is missing", async () => {
    getItem.mockReturnValue(null);

    render(
      <BrowserRouter>
        <LogoutPage />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(window.location.replace).toHaveBeenCalledWith(
        "https://mock-app-base.com/authentication"
      );
      expect(removeAllItems).toHaveBeenCalled();
      expect(GainsightService.reset).toHaveBeenCalled();
    });

    expect(AuthenticationService).not.toHaveBeenCalled();
  });

  it("should instantiate the AuthenticationService only when id token exists", () => {
    getItem.mockReturnValue("mock-id-token");

    render(
      <BrowserRouter>
        <LogoutPage />
      </BrowserRouter>
    );

    expect(AuthenticationService).toHaveBeenCalled();
  });
});
