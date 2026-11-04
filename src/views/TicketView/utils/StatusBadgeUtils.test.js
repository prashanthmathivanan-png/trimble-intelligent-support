import { describe, it, expect } from "vitest";
import { EXTERNAL_STATUS_BADGE_CLASS, getExternalStatusBadgeClass } from "./StatusBadgeUtils";

describe("StatusBadgeUtils", () => {
  describe("getExternalStatusBadgeClass", () => {
    it("maps grey (New) statuses", () => {
      expect(getExternalStatusBadgeClass("New")).toBe("status-badge-new");
    });

    it("maps yellow (Draft) statuses", () => {
      expect(getExternalStatusBadgeClass("Draft")).toBe("status-badge-waiting");
    });

    it("maps green (Done) statuses", () => {
      expect(getExternalStatusBadgeClass("Closed")).toBe("status-badge-closed");
      expect(getExternalStatusBadgeClass("Solution Provided")).toBe("status-badge-closed");
      expect(getExternalStatusBadgeClass("Resolved")).toBe("status-badge-closed");
    });

    it("maps red (Blocked) statuses", () => {
      expect(getExternalStatusBadgeClass("Rejected")).toBe("status-badge-rejected");
      expect(getExternalStatusBadgeClass("Expired")).toBe("status-badge-rejected");
      expect(getExternalStatusBadgeClass("Awaiting Estimate Approval")).toBe(
        "status-badge-rejected"
      );
      expect(getExternalStatusBadgeClass("Waiting On Customer")).toBe("status-badge-rejected");
      expect(getExternalStatusBadgeClass("Waiting on Return")).toBe("status-badge-rejected");
      expect(getExternalStatusBadgeClass("Waiting On Return")).toBe("status-badge-rejected");
      expect(getExternalStatusBadgeClass("Need Info")).toBe("status-badge-rejected");
      expect(getExternalStatusBadgeClass("Additional Info Required")).toBe("status-badge-rejected");
      expect(getExternalStatusBadgeClass("On Hold")).toBe("status-badge-rejected");
    });

    it("maps blue (In progress) statuses", () => {
      expect(getExternalStatusBadgeClass("In-Progress")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("In Progress")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Open")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Authorized")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Pending Parts")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Repair Complete")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Pending")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Escalated")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Review in progress")).toBe("status-badge-in-progress");
      expect(getExternalStatusBadgeClass("Approved")).toBe("status-badge-approved");
    });

    it("maps Pending to in-progress regardless of case type", () => {
      expect(getExternalStatusBadgeClass("Pending")).toBe("status-badge-in-progress");
    });

    it("maps DWCR Closed and Approved using the global map", () => {
      expect(getExternalStatusBadgeClass("Closed")).toBe("status-badge-closed");
      expect(getExternalStatusBadgeClass("Approved")).toBe("status-badge-approved");
    });

    it("returns default class for unknown or empty statuses", () => {
      expect(getExternalStatusBadgeClass("Unknown Status")).toBe("status-badge-default");
      expect(getExternalStatusBadgeClass("")).toBe("status-badge-default");
      expect(getExternalStatusBadgeClass(null)).toBe("status-badge-default");
      expect(getExternalStatusBadgeClass(undefined)).toBe("status-badge-default");
    });

    it("covers every entry in EXTERNAL_STATUS_BADGE_CLASS", () => {
      Object.entries(EXTERNAL_STATUS_BADGE_CLASS).forEach(([status, badgeClass]) => {
        expect(getExternalStatusBadgeClass(status)).toBe(badgeClass);
      });
    });
  });
});
