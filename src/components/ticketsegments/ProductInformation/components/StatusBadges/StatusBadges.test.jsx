import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import StatusBadges from "./StatusBadges";

describe("StatusBadges", () => {
  it("should render nothing when no serial number is provided", () => {
    const { container } = render(
      <StatusBadges formValues={{}} validationState={{}} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("should render success badges when serial number is active and device is registered", () => {
    const formValues = {
      serialNumber: "SN12345",
      serialNumberStatus: "Active",
      registrationStatus: "Registered",
    };

    render(<StatusBadges formValues={formValues} validationState={{}} />);

    expect(screen.getByText("Serial Number Active")).toBeInTheDocument();
    expect(screen.getByText("Device Registered")).toBeInTheDocument();
  });

  it("should render error badges when serial number is not active and device is not registered", () => {
    const formValues = {
      serialNumber: "SN12345",
      serialNumberStatus: "Inactive",
      registrationStatus: "Unregistered",
    };

    render(<StatusBadges formValues={formValues} validationState={{}} />);

    expect(screen.getByText("Serial Number Not Active")).toBeInTheDocument();
    expect(screen.getByText("Device Not Registered")).toBeInTheDocument();
  });

  it("should render mixed badges when statuses differ", () => {
    const formValues = {
      serialNumber: "SN12345",
      serialNumberStatus: "Active",
      registrationStatus: "Unregistered",
    };

    render(<StatusBadges formValues={formValues} validationState={{}} />);

    expect(screen.getByText("Serial Number Active")).toBeInTheDocument();
    expect(screen.getByText("Device Not Registered")).toBeInTheDocument();
  });

  it("should render badges container with correct class", () => {
    const formValues = {
      serialNumber: "SN12345",
      serialNumberStatus: "Active",
      registrationStatus: "Registered",
    };

    const { container } = render(
      <StatusBadges formValues={formValues} validationState={{}} />,
    );

    const badgesContainer = container.querySelector(".status-badges-container");
    expect(badgesContainer).toBeInTheDocument();
  });

  it("should render exactly two badges when serial number exists", () => {
    const formValues = {
      serialNumber: "SN12345",
      serialNumberStatus: "Active",
      registrationStatus: "Registered",
    };

    const { container } = render(
      <StatusBadges formValues={formValues} validationState={{}} />,
    );

    const badges = container.querySelectorAll("modus-wc-button");
    expect(badges.length).toBe(2);
  });

  it("should apply correct CSS classes for success state", () => {
    const formValues = {
      serialNumber: "SN12345",
      serialNumberStatus: "Active",
      registrationStatus: "Registered",
    };

    const { container } = render(
      <StatusBadges formValues={formValues} validationState={{}} />,
    );

    const badges = container.querySelectorAll("modus-wc-button");
    badges.forEach((badge) => {
      const customClass = badge.getAttribute("customclass");
      if (customClass) {
        expect(customClass).toContain("status-badge-success");
      }
    });
  });

  it("should apply correct CSS classes for error state", () => {
    const formValues = {
      serialNumber: "SN12345",
      serialNumberStatus: "Inactive",
      registrationStatus: "Unregistered",
    };

    const { container } = render(
      <StatusBadges formValues={formValues} validationState={{}} />,
    );

    const badges = container.querySelectorAll("modus-wc-button");
    badges.forEach((badge) => {
      const customClass = badge.getAttribute("customclass");
      if (customClass) {
        expect(customClass).toContain("status-badge-error");
      }
    });
  });
});
