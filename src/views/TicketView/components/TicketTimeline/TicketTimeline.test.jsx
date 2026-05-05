import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import TicketTimeline from "./TicketTimeline";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
}));

describe("TicketTimeline", () => {
  it("should render the component", () => {
    const { container } = render(<TicketTimeline />);

    expect(container.querySelector(".ticket-timeline")).toBeInTheDocument();
  });

  it("should display E-mail title", () => {
    render(<TicketTimeline />);

    expect(screen.getByText("E-mail")).toBeInTheDocument();
  });

  it("should display empty-state message", () => {
    render(<TicketTimeline />);

    expect(screen.getByText("No emails yet")).toBeInTheDocument();
  });

  it("should render title with correct typography props", () => {
    render(<TicketTimeline />);

    const typographies = screen.getAllByTestId("modus-wc-typography");
    const titleTypography = typographies[0];

    expect(titleTypography).toHaveAttribute("data-size", "2xl");
    expect(titleTypography).toHaveAttribute("data-weight", "light");
  });

  it("should render content with correct typography props", () => {
    render(<TicketTimeline />);

    const typographies = screen.getAllByTestId("modus-wc-typography");
    const contentTypography = typographies[1];

    expect(contentTypography).toHaveAttribute("data-size", "md");
    expect(contentTypography).toHaveAttribute("data-weight", "light");
  });

  it("should render content container", () => {
    const { container } = render(<TicketTimeline />);

    const contentContainer = container.querySelector(
      ".ticket-timeline-content",
    );
    expect(contentContainer).toBeInTheDocument();
  });
});
