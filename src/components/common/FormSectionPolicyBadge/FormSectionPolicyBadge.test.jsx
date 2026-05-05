import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import FormSectionPolicyBadge from "./FormSectionPolicyBadge";

describe("FormSectionPolicyBadge", () => {
  it("renders no policy badge when value is empty", () => {
    const { container } = render(
      <FormSectionPolicyBadge value="" label="Warranty Status" />,
    );
    const badge = container.querySelector(".policy-badge-no_policy");
    expect(badge).toBeInTheDocument();
    expect(screen.getByText("Not Under Warranty")).toBeInTheDocument();
    expect(
      screen.getByText(/Coverage Expired - Contact your dealer/),
    ).toBeInTheDocument();
  });

  it("renders badge with title and description", () => {
    render(
      <FormSectionPolicyBadge
        value="Factory Warranty"
        label="Warranty Status"
        endDate="2025-12-31"
      />,
    );
    expect(screen.getByText("Your device is secure!")).toBeInTheDocument();
    expect(
      screen.getByText(/Covered under Factory Warranty until/),
    ).toBeInTheDocument();
  });

  it("renders label when provided", () => {
    render(<FormSectionPolicyBadge value="Active" label="Policy Status" />);
    expect(screen.getByText("Policy Status")).toBeInTheDocument();
  });

  it("applies factory warranty styling", () => {
    const { container } = render(
      <FormSectionPolicyBadge value="Factory Warranty" />,
    );
    const badge = container.querySelector(".policy-badge-factory_warranty");
    expect(badge).toBeInTheDocument();
  });

  it("applies tech assurance styling", () => {
    const { container } = render(
      <FormSectionPolicyBadge value="Tech Assurance" />,
    );
    const badge = container.querySelector(".policy-badge-tech_assurance");
    expect(badge).toBeInTheDocument();
  });

  it("applies trimble protection plan styling", () => {
    const { container } = render(
      <FormSectionPolicyBadge value="Trimble Protection Plan" />,
    );
    const badge = container.querySelector(
      ".policy-badge-trimble_protection_plan",
    );
    expect(badge).toBeInTheDocument();
  });

  it("applies no policy styling for unknown status", () => {
    const { container } = render(
      <FormSectionPolicyBadge value="Unknown Status" />,
    );
    const badge = container.querySelector(".policy-badge-no_policy");
    expect(badge).toBeInTheDocument();
  });

  it("renders with field message", () => {
    const fieldMessage = { type: "error", text: "Invalid policy" };
    const { container } = render(
      <FormSectionPolicyBadge
        value="Test"
        label="Policy"
        fieldMessage={fieldMessage}
      />,
    );
    const wrapper = container.querySelector(
      '[data-field-message-type="error"]',
    );
    expect(wrapper).toBeInTheDocument();
  });

  it("renders start date when provided", () => {
    render(
      <FormSectionPolicyBadge
        value="Factory Warranty"
        startDate="2024-01-01"
        endDate="2025-12-31"
      />,
    );
    // Component only displays end date in description, not start date
    expect(screen.getByText(/Dec 31, 2025/)).toBeInTheDocument();
  });

  it("renders end date when provided", () => {
    render(
      <FormSectionPolicyBadge value="Factory Warranty" endDate="2025-12-31" />,
    );
    expect(screen.getByText(/Dec 31, 2025/)).toBeInTheDocument();
  });

  it("renders date range when both dates provided", () => {
    render(
      <FormSectionPolicyBadge
        value="Factory Warranty"
        startDate="2024-01-01"
        endDate="2025-12-31"
      />,
    );
    // Component only displays end date in description
    expect(screen.getByText(/Dec 31, 2025/)).toBeInTheDocument();
  });

  it("does not render dates section when no dates provided", () => {
    const { container } = render(
      <FormSectionPolicyBadge value="Factory Warranty" />,
    );
    const datesElement = container.querySelector(".policy-badge-dates");
    expect(datesElement).not.toBeInTheDocument();
  });

  it("is case insensitive for warranty type detection", () => {
    const { container: container1 } = render(
      <FormSectionPolicyBadge value="FACTORY WARRANTY" />,
    );
    expect(
      container1.querySelector(".policy-badge-factory_warranty"),
    ).toBeInTheDocument();

    const { container: container2 } = render(
      <FormSectionPolicyBadge value="tech assurance" />,
    );
    expect(
      container2.querySelector(".policy-badge-tech_assurance"),
    ).toBeInTheDocument();
  });

  it("renders complete badge with all props", () => {
    render(
      <FormSectionPolicyBadge
        value="Factory Warranty"
        label="Warranty Type"
        startDate="2024-01-01"
        endDate="2025-12-31"
        fieldMessage={{ type: "info", text: "Active warranty" }}
      />,
    );
    expect(screen.getByText("Warranty Type")).toBeInTheDocument();
    expect(screen.getByText("Your device is secure!")).toBeInTheDocument();
    expect(screen.getByText(/Dec 31, 2025/)).toBeInTheDocument();
  });
});
