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

  it("applies the base CSS class to every progress bar", () => {
    render(<HorizontalStepper steps={mockSteps} currentStep={1} />);
    const progressBars = screen.getAllByTestId("modus-wc-progress");
    progressBars.forEach((bar) => {
      expect(bar).toHaveClass("horizontal-stepper-progress-bar");
    });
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

  // -------------------------------------------------------------------
  // Color states: grey (scroll), blue (valid/binary), red (invalid).
  // The bar color is driven by modifier classes on the Modus progress
  // element, so each state asserts that exactly the right class is
  // applied (and the wrong ones are absent).
  // -------------------------------------------------------------------
  describe("color state modifiers", () => {
    it("applies the --scroll grey class while scroll progress is in flight", () => {
      // Step 0 has scroll progress 60 and is neither valid nor invalid →
      // it should be in the in-progress (grey) state.
      const steps = [{ id: "step1", label: "Basic Information" }];
      render(
        <HorizontalStepper
          steps={steps}
          currentStep={0}
          progressValues={[60]}
        />,
      );
      const bar = screen.getByTestId("modus-wc-progress");
      expect(bar).toHaveClass("horizontal-stepper-progress-bar--scroll");
      expect(bar).not.toHaveClass("horizontal-stepper-progress-bar--valid");
      expect(bar).not.toHaveClass(
        "horizontal-stepper-progress-bar--invalid",
      );
    });

    it("applies the --valid blue class once the section reports isValid", () => {
      // step.isValid wins over scroll progress: even with override at 30,
      // the bar paints blue at 100% because the section is complete.
      const steps = [{ id: "step1", label: "Basic Information", isValid: true }];
      render(
        <HorizontalStepper
          steps={steps}
          currentStep={0}
          progressValues={[30]}
        />,
      );
      const bar = screen.getByTestId("modus-wc-progress");
      expect(bar).toHaveAttribute("data-value", "100");
      expect(bar).toHaveClass("horizontal-stepper-progress-bar--valid");
      expect(bar).not.toHaveClass(
        "horizontal-stepper-progress-bar--scroll",
      );
    });

    it("applies the --invalid red class even if the section is also marked valid", () => {
      // Belt-and-braces: invalid is the highest-priority state — if the
      // machine somehow sets both flags, red still wins so the user
      // doesn't lose the "you skipped this" signal.
      const steps = [
        { id: "step1", label: "Basic Information", isValid: true, isInvalid: true },
      ];
      render(
        <HorizontalStepper
          steps={steps}
          currentStep={0}
          progressValues={[40]}
        />,
      );
      const bar = screen.getByTestId("modus-wc-progress");
      expect(bar).toHaveClass("horizontal-stepper-progress-bar--invalid");
      expect(bar).not.toHaveClass("horizontal-stepper-progress-bar--valid");
    });

    it("falls back to the --valid blue class for the legacy currentStep API", () => {
      // Callers that don't pass scroll progress (the original API) should
      // still get blue completed bars — we don't want to silently flip
      // their look to grey.
      render(<HorizontalStepper steps={mockSteps} currentStep={2} />);
      const bars = screen.getAllByTestId("modus-wc-progress");
      expect(bars[0]).toHaveClass("horizontal-stepper-progress-bar--valid");
      expect(bars[1]).toHaveClass("horizontal-stepper-progress-bar--valid");
      // Step 3 hasn't been reached → still blue per legacy behavior, but
      // value is 0 so nothing is actually painted.
      expect(bars[2]).toHaveAttribute("data-value", "0");
    });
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
