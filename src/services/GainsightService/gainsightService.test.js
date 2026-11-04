import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GainsightService } from "./gainsightService";
import { getUserAccountId, getUserRoles } from "../../utils/PermissionUtils/perm-utils";

vi.mock("../../utils/PermissionUtils/perm-utils", () => ({
  getUserAccountId: vi.fn(),
  getUserRoles: vi.fn(),
}));

describe("GainsightService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    GainsightService.reset();
    window.aptrinsic = vi.fn();
    getUserAccountId.mockReturnValue("ACC-123");
    getUserRoles.mockReturnValue(["ExternalUser"]);
  });

  afterEach(() => {
    delete window.aptrinsic;
  });

  describe("identifyCurrentUser", () => {
    it("should call aptrinsic identify with user and account fields", () => {
      const decoded = {
        sub: "user-1",
        email: "user@example.com",
        given_name: "Jane",
        family_name: "Doe",
      };

      const result = GainsightService.identifyCurrentUser(decoded);

      expect(result).toBe(true);
      expect(window.aptrinsic).toHaveBeenCalledWith(
        "identify",
        {
          id: "user-1",
          email: "user@example.com",
          firstName: "Jane",
          lastName: "Doe",
          role: "ExternalUser",
        },
        {
          id: "ACC-123",
        }
      );
    });

    it("should fall back to email when sub is missing", () => {
      const result = GainsightService.identifyCurrentUser({
        email: "fallback@example.com",
        given_name: "A",
        family_name: "B",
      });

      expect(result).toBe(true);
      expect(window.aptrinsic).toHaveBeenCalledWith(
        "identify",
        expect.objectContaining({ id: "fallback@example.com" }),
        expect.any(Object)
      );
    });

    it("should identify with user only when account id is missing", () => {
      getUserAccountId.mockReturnValue(null);

      expect(
        GainsightService.identifyCurrentUser({
          sub: "user-1",
          email: "user@example.com",
        })
      ).toBe(true);

      expect(window.aptrinsic).toHaveBeenCalledWith("identify", {
        id: "user-1",
        email: "user@example.com",
        firstName: undefined,
        lastName: undefined,
        role: "ExternalUser",
      });
    });

    it("should not identify when user id is missing", () => {
      expect(GainsightService.identifyCurrentUser({ given_name: "Jane" })).toBe(false);
      expect(window.aptrinsic).not.toHaveBeenCalledWith("identify", expect.anything());
    });

    it("should not identify when aptrinsic is unavailable", () => {
      delete window.aptrinsic;

      expect(
        GainsightService.identifyCurrentUser({
          sub: "user-1",
          email: "user@example.com",
        })
      ).toBe(false);
    });

    it("should only identify once per user in a session", () => {
      const decoded = {
        sub: "user-1",
        email: "user@example.com",
        given_name: "Jane",
        family_name: "Doe",
      };

      expect(GainsightService.identifyCurrentUser(decoded)).toBe(true);
      expect(GainsightService.identifyCurrentUser(decoded)).toBe(true);
      expect(window.aptrinsic).toHaveBeenCalledTimes(1);
    });

    it("should omit role when roles are unavailable", () => {
      getUserRoles.mockReturnValue(null);

      GainsightService.identifyCurrentUser({
        sub: "user-1",
        email: "user@example.com",
      });

      expect(window.aptrinsic).toHaveBeenCalledWith(
        "identify",
        {
          id: "user-1",
          email: "user@example.com",
          firstName: undefined,
          lastName: undefined,
        },
        { id: "ACC-123" }
      );
    });
  });

  describe("track", () => {
    it("should call aptrinsic track with event name and properties", () => {
      const result = GainsightService.track("Case Creation Started", {
        label: "Technical Support",
        path: "/support-request",
      });

      expect(result).toBe(true);
      expect(window.aptrinsic).toHaveBeenCalledWith("track", "Case Creation Started", {
        label: "Technical Support",
        path: "/support-request",
      });
    });

    it("should not track when event name is missing", () => {
      expect(GainsightService.track("")).toBe(false);
      expect(window.aptrinsic).not.toHaveBeenCalledWith(
        "track",
        expect.anything(),
        expect.anything()
      );
    });

    it("should not track when aptrinsic is unavailable", () => {
      delete window.aptrinsic;

      expect(GainsightService.track("Case Creation Started", { path: "/home" })).toBe(false);
    });
  });

  describe("reset", () => {
    it("should call aptrinsic reset and allow re-identify", () => {
      GainsightService.identifyCurrentUser({
        sub: "user-1",
        email: "user@example.com",
      });

      GainsightService.reset();

      expect(window.aptrinsic).toHaveBeenCalledWith("reset");

      GainsightService.identifyCurrentUser({
        sub: "user-1",
        email: "user@example.com",
      });

      expect(window.aptrinsic).toHaveBeenCalledWith(
        "identify",
        expect.objectContaining({ id: "user-1" }),
        expect.any(Object)
      );
    });

    it("should clear identify flag even when aptrinsic is unavailable", () => {
      GainsightService.identifyCurrentUser({
        sub: "user-1",
        email: "user@example.com",
      });

      delete window.aptrinsic;
      GainsightService.reset();

      window.aptrinsic = vi.fn();
      GainsightService.identifyCurrentUser({
        sub: "user-1",
        email: "user@example.com",
      });

      expect(window.aptrinsic).toHaveBeenCalledWith(
        "identify",
        expect.any(Object),
        expect.any(Object)
      );
    });
  });
});
