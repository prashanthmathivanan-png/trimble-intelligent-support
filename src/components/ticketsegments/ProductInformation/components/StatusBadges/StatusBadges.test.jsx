import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import StatusBadges from "./StatusBadges";

const createFormValues = (overrides = {}) => ({
  serialNumber: "SN12345",
  serialNumberStatus: "Active",
  registrationStatus: "Registered",
  ...overrides,
});

const renderStatusBadges = (formValues = {}, validationState = {}) => {
  return render(<StatusBadges formValues={formValues} validationState={validationState} />);
};

const getBadgeElements = (container) => container.querySelectorAll("modus-wc-button");

const expectBadgeClasses = (container, expectedClass) => {
  const badges = getBadgeElements(container);
  badges.forEach((badge) => {
    const customClass = badge.getAttribute("customclass");
    if (customClass) {
      expect(customClass).toContain(expectedClass);
    }
  });
};

describe("StatusBadges", () => {
  describe("Rendering", () => {
    it("should render nothing when no serial number is provided", () => {
      const { container } = renderStatusBadges({});
      expect(container.firstChild).toBeNull();
    });

    it("should render badges container with correct class", () => {
      const formValues = createFormValues();
      const { container } = renderStatusBadges(formValues);

      const badgesContainer = container.querySelector(".status-badges-container");
      expect(badgesContainer).toBeInTheDocument();
    });

    it("should render exactly two badges when serial number exists", () => {
      const formValues = createFormValues();
      const { container } = renderStatusBadges(formValues);

      const badges = getBadgeElements(container);
      expect(badges.length).toBe(2);
    });
  });

  describe("Badge Text", () => {
    it("should render success badges when serial number is active and device is registered", () => {
      const formValues = createFormValues();
      renderStatusBadges(formValues);

      expect(screen.getByText("Serial Number Active")).toBeInTheDocument();
      expect(screen.getByText("Device Registered")).toBeInTheDocument();
    });

    it("should render error badges when serial number is not active and device is not registered", () => {
      const formValues = createFormValues({
        serialNumberStatus: "Inactive",
        registrationStatus: "Unregistered",
      });
      renderStatusBadges(formValues);

      expect(screen.getByText("Serial Number Not Active")).toBeInTheDocument();
      expect(screen.getByText("Device Not Registered")).toBeInTheDocument();
    });

    it("should render mixed badges when statuses differ", () => {
      const formValues = createFormValues({
        registrationStatus: "Unregistered",
      });
      renderStatusBadges(formValues);

      expect(screen.getByText("Serial Number Active")).toBeInTheDocument();
      expect(screen.getByText("Device Not Registered")).toBeInTheDocument();
    });
  });

  describe("Badge Styling", () => {
    it("should apply correct CSS classes for success state", () => {
      const formValues = createFormValues();
      const { container } = renderStatusBadges(formValues);

      expectBadgeClasses(container, "status-badge-success");
    });

    it("should apply correct CSS classes for error state", () => {
      const formValues = createFormValues({
        serialNumberStatus: "Inactive",
        registrationStatus: "Unregistered",
      });
      const { container } = renderStatusBadges(formValues);

      expectBadgeClasses(container, "status-badge-error");
    });
  });
});
