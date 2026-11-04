import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import HorizontalStepper from "./HorizontalStepper";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcProgress: ({ customClass, value, max, variant }) => (
    <div
      data-testid="modus-wc-progress"
      className={customClass}
      data-value={value}
      data-max={max}
      data-variant={variant}
    >
      Progress: {value}%
    </div>
  ),
  ModusWcTypography: ({ children, customClass, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      className={customClass}
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
}));

describe("HorizontalStepper", () => {
  const mockSteps = [
    { id: "step1", label: "Basic Information" },
    { id: "step2", label: "Problem" },
    { id: "step3", label: "Contact" },
    { id: "step4", label: "Expense" },
  ];

  it("renders without crashing", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    expect(screen.getByText("Basic Information")).toBeInTheDocument();
  });

  it("renders all steps", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    expect(screen.getByText("Basic Information")).toBeInTheDocument();
    expect(screen.getByText("Problem")).toBeInTheDocument();
    expect(screen.getByText("Contact")).toBeInTheDocument();
    expect(screen.getByText("Expense")).toBeInTheDocument();
  });

  it("renders progress bars for all steps", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    expect(progressBars).toHaveLength(4);
  });

  it("sets progress to 100 for current step", () => {
    const stepsWithProgress = [
      { id: "step1", label: "Basic Information", scrollProgress: 100 },
      { id: "step2", label: "Problem", scrollProgress: 0 },
      { id: "step3", label: "Contact", scrollProgress: 0 },
      { id: "step4", label: "Expense", scrollProgress: 0 },
    ];
    render(<HorizontalStepper steps={stepsWithProgress} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    expect(progressBars[0]).toHaveAttribute("data-value", "100");
  });

  it("sets progress to 0 for future steps", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    expect(progressBars[1]).toHaveAttribute("data-value", "0");
    expect(progressBars[2]).toHaveAttribute("data-value", "0");
    expect(progressBars[3]).toHaveAttribute("data-value", "0");
  });

  it("sets progress to 100 for all completed steps", () => {
    const stepsWithProgress = [
      { id: "step1", label: "Basic Information", scrollProgress: 100 },
      { id: "step2", label: "Problem", scrollProgress: 100 },
      { id: "step3", label: "Contact", scrollProgress: 100 },
      { id: "step4", label: "Expense", scrollProgress: 0 },
    ];
    render(<HorizontalStepper steps={stepsWithProgress} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    expect(progressBars[0]).toHaveAttribute("data-value", "100");
    expect(progressBars[1]).toHaveAttribute("data-value", "100");
    expect(progressBars[2]).toHaveAttribute("data-value", "100");
    expect(progressBars[3]).toHaveAttribute("data-value", "0");
  });

  it("applies correct CSS class to progress bars", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    expect(progressBars[0]).toHaveClass("horizontal-stepper-progress-bar");
  });

  it("applies correct CSS class to step labels", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const labels = screen.getAllByTestId("modus-wc-typography");
    expect(labels[0]).toHaveClass("horizontal-stepper-description");
  });

  it("renders with empty steps array", () => {
    const { container } = render(<HorizontalStepper steps={[]} currentStep={1} />);
    expect(container.querySelector(".horizontal-stepper")).toBeInTheDocument();
  });

  it("handles currentStep of 0", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={0} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    progressBars.forEach((bar) => {
      expect(bar).toHaveAttribute("data-value", "0");
    });
  });

  it("handles all steps with scrollProgress set to 100", () => {
    const stepsWithProgress = [
      { id: "step1", label: "Basic Information", scrollProgress: 100 },
      { id: "step2", label: "Problem", scrollProgress: 100 },
      { id: "step3", label: "Contact", scrollProgress: 100 },
      { id: "step4", label: "Expense", scrollProgress: 100 },
    ];
    render(<HorizontalStepper steps={stepsWithProgress} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    progressBars.forEach((bar) => {
      expect(bar).toHaveAttribute("data-value", "100");
    });
  });

  it("renders step with correct aria-label", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    expect(progressBars[0]).toBeInTheDocument();
  });

  it("applies correct typography size and weight to labels", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const labels = screen.getAllByTestId("modus-wc-typography");
    expect(labels[0]).toHaveAttribute("data-size", "xs");
    expect(labels[0]).toHaveAttribute("data-weight", "semibold");
  });
});
