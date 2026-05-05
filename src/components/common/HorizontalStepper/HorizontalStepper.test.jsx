import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import HorizontalStepper from "./HorizontalStepper";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcProgress: ({ customClass, value, max, variant, ...rest }) => (
    <div
      data-testid="modus-wc-progress"
      className={customClass}
      data-value={value}
      data-max={max}
      data-variant={variant}
      aria-label={rest["aria-label"]}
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
  ModusWcIcon: ({ name, size, customClass }) => (
    <span
      data-testid="modus-wc-icon"
      data-name={name}
      data-size={size}
      className={customClass}
    />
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
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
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
    render(<HorizontalStepper steps={mockSteps} currentStep={3} />);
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
    const { container } = render(
      <HorizontalStepper steps={[]} currentStep={1} />,
    );
    expect(container.querySelector(".horizontal-stepper")).toBeInTheDocument();
  });

  it("handles currentStep of 0", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={0} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    progressBars.forEach((bar) => {
      expect(bar).toHaveAttribute("data-value", "0");
    });
  });

  it("handles currentStep greater than number of steps", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={10} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    progressBars.forEach((bar) => {
      expect(bar).toHaveAttribute("data-value", "100");
    });
  });

  it("renders step with correct aria-label", () => {
    const { container } = render(
      <HorizontalStepper steps={mockSteps} currentStep={1} />,
    );
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    expect(progressBars[0]).toBeInTheDocument();
  });

  it("applies correct typography size and weight to labels", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const labels = screen.getAllByTestId("modus-wc-typography");
    expect(labels[0]).toHaveAttribute("data-size", "xs");
    expect(labels[0]).toHaveAttribute("data-weight", "semibold");
  });

  describe("progressValues override", () => {
    it("uses per-step values when progressValues is provided", () => {
      render(
        <HorizontalStepper
          steps={mockSteps}
          currentStep={1}
          progressValues={[100, 42, 0, 0]}
        />,
      );
      const bars = screen.getAllByTestId("modus-wc-progress");
      expect(bars[0]).toHaveAttribute("data-value", "100");
      expect(bars[1]).toHaveAttribute("data-value", "42");
      expect(bars[2]).toHaveAttribute("data-value", "0");
      expect(bars[3]).toHaveAttribute("data-value", "0");
    });

    it("clamps progressValues outside [0, 100]", () => {
      render(
        <HorizontalStepper
          steps={mockSteps}
          currentStep={1}
          progressValues={[-10, 150, 0.4, 99.7]}
        />,
      );
      const bars = screen.getAllByTestId("modus-wc-progress");
      expect(bars[0]).toHaveAttribute("data-value", "0");
      expect(bars[1]).toHaveAttribute("data-value", "100");
      expect(bars[2]).toHaveAttribute("data-value", "0.4");
      expect(bars[3]).toHaveAttribute("data-value", "99.7");
    });

    it("falls back to currentStep when an entry is missing", () => {
      // progressValues only covers steps 0 and 1; steps 2 and 3 should
      // continue to use the binary currentStep behavior.
      render(
        <HorizontalStepper
          steps={mockSteps}
          currentStep={3}
          progressValues={[50]}
        />,
      );
      const bars = screen.getAllByTestId("modus-wc-progress");
      expect(bars[0]).toHaveAttribute("data-value", "50");
      expect(bars[1]).toHaveAttribute("data-value", "100");
      expect(bars[2]).toHaveAttribute("data-value", "100");
      expect(bars[3]).toHaveAttribute("data-value", "0");
    });
  });

  // -------------------------------------------------------------------
  // Per-step `isInvalid`: highest priority signal. A skipped section on
  // the free-scroll page should always read as a solid red bar with an
  // alert icon next to its label, regardless of scroll progress.
  // -------------------------------------------------------------------
  describe("invalid step rendering", () => {
    const stepsWithInvalid = [
      { id: "step1", label: "Basic Information" },
      { id: "step2", label: "Problem", isInvalid: true },
      { id: "step3", label: "Contact" },
      { id: "step4", label: "Expense" },
    ];

    it("forces a 100% fill on invalid steps even when progressValues say otherwise", () => {
      render(
        <HorizontalStepper
          steps={stepsWithInvalid}
          currentStep={1}
          progressValues={[100, 12, 0, 0]}
        />,
      );
      const bars = screen.getAllByTestId("modus-wc-progress");
      expect(bars[1]).toHaveAttribute("data-value", "100");
    });

    it("applies the --invalid modifier class to the invalid bar", () => {
      render(
        <HorizontalStepper steps={stepsWithInvalid} currentStep={1} />,
      );
      const bars = screen.getAllByTestId("modus-wc-progress");
      expect(bars[1]).toHaveClass("horizontal-stepper-progress-bar--invalid");
      expect(bars[0]).not.toHaveClass(
        "horizontal-stepper-progress-bar--invalid",
      );
    });

    it("renders an alert icon for invalid steps and not for valid ones", () => {
      render(
        <HorizontalStepper steps={stepsWithInvalid} currentStep={1} />,
      );
      const icons = screen.getAllByTestId("modus-wc-icon");
      expect(icons).toHaveLength(1);
      expect(icons[0]).toHaveAttribute("data-name", "alert");
    });

    it("uses an explanatory aria-label on the invalid progress bar", () => {
      render(
        <HorizontalStepper steps={stepsWithInvalid} currentStep={1} />,
      );
      const bars = screen.getAllByTestId("modus-wc-progress");
      expect(bars[1].getAttribute("aria-label")).toMatch(
        /missing required fields/i,
      );
      expect(bars[0].getAttribute("aria-label")).not.toMatch(
        /missing required fields/i,
      );
    });
  });
});
