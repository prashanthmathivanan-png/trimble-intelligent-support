import { render, screen } from "@testing-library/react";
import Stepper from "./Stepper";
import { vi } from "vitest";

// Mock the ModusWcIcon component
vi.mock("@trimble-oss/moduswebcomponents-react", () => {
  return {
    ModusWcStepper: vi.fn((props) => (
      <div data-testid="modus-stepper" {...props} />
    )),
    ModusWcIcon: vi.fn(({ name, size }) => (
      <div data-testid={`modus-icon-${name}`} data-size={size}>
        {name}
      </div>
    )),
  };
});

describe("Stepper", () => {
  test("renders with default props", () => {
    render(<Stepper />);

    const stepperCircle = document.querySelector(".stepper-circle");
    expect(stepperCircle).not.toBeNull();
    expect(stepperCircle).toHaveClass("stepper-incomplete");
    expect(stepperCircle).toHaveTextContent("1");

    const stepperLine = document.querySelector(".stepper-line");
    expect(stepperLine).not.toBeNull();
    expect(stepperLine).toHaveClass("stepper-line-incomplete");
  });

  test("renders with custom step number", () => {
    render(<Stepper stepNumber={3} />);

    const stepperCircle = document.querySelector(".stepper-circle");
    expect(stepperCircle).not.toBeNull();
    expect(stepperCircle).toHaveTextContent("3");
  });

  test("renders completed step with check icon", () => {
    render(<Stepper isValid={true} />);

    const stepperCircle = document.querySelector(".stepper-circle");
    expect(stepperCircle).not.toBeNull();
    expect(stepperCircle).toHaveClass("stepper-complete");

    const checkIcon = document.querySelector(
      "[data-testid='modus-icon-check']",
    );
    expect(checkIcon).not.toBeNull();

    const stepperLine = document.querySelector(".stepper-line");
    expect(stepperLine).not.toBeNull();
    expect(stepperLine).toHaveClass("stepper-line-complete");
  });

  test("does not render line when isLast is true", () => {
    render(<Stepper isLast={true} />);

    const stepperLine = document.querySelector(".stepper-line");
    expect(stepperLine).toBeNull();
  });
});
