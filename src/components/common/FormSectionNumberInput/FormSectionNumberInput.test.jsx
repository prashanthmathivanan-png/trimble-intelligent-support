import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormSectionNumberInput from "./FormSectionNumberInput";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcNumberInput: ({ onKeyDown, onInputChange, value, ...props }) => (
    <input
      data-testid="modus-wc-number-input"
      type="number"
      value={value || ""}
      onKeyDown={onKeyDown}
      onChange={onInputChange}
      min={props.min}
      disabled={props.disabled}
      placeholder={props.placeholder}
      data-size={props.size}
    />
  ),
}));

describe("FormSectionNumberInput", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<FormSectionNumberInput value="" />);
    expect(screen.getByTestId("modus-wc-number-input")).toBeInTheDocument();
  });

  it("renders with wrapper class", () => {
    const { container } = render(<FormSectionNumberInput value="" />);
    expect(container.querySelector(".form-section-number-input")).toBeInTheDocument();
  });

  it("passes props through to ModusWcNumberInput", () => {
    render(
      <FormSectionNumberInput
        value="42"
        min={0}
        disabled={true}
        placeholder="Enter number"
        size="xs"
      />
    );
    const input = screen.getByTestId("modus-wc-number-input");
    expect(input).toHaveValue(42);
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute("placeholder", "Enter number");
    expect(input).toHaveAttribute("data-size", "xs");
  });

  it("calls onInputChange when value changes", async () => {
    const user = userEvent.setup();
    const mockOnInputChange = vi.fn();
    render(<FormSectionNumberInput value="" onInputChange={mockOnInputChange} />);

    const input = screen.getByTestId("modus-wc-number-input");
    await user.type(input, "5");
    expect(mockOnInputChange).toHaveBeenCalled();
  });

  it("does not throw when onInputChange is not provided", () => {
    render(<FormSectionNumberInput value="" />);
    const input = screen.getByTestId("modus-wc-number-input");
    expect(() => fireEvent.change(input, { target: { value: "5" } })).not.toThrow();
  });

  describe("key blocking", () => {
    it("blocks minus key (-)", () => {
      render(<FormSectionNumberInput value="" />);
      const input = screen.getByTestId("modus-wc-number-input");
      const event = new KeyboardEvent("keydown", {
        key: "-",
        bubbles: true,
        cancelable: true,
      });
      const prevented = !input.dispatchEvent(event);
      expect(prevented).toBe(true);
    });

    it("blocks lowercase e key", () => {
      render(<FormSectionNumberInput value="" />);
      const input = screen.getByTestId("modus-wc-number-input");
      const event = new KeyboardEvent("keydown", {
        key: "e",
        bubbles: true,
        cancelable: true,
      });
      const prevented = !input.dispatchEvent(event);
      expect(prevented).toBe(true);
    });

    it("blocks uppercase E key", () => {
      render(<FormSectionNumberInput value="" />);
      const input = screen.getByTestId("modus-wc-number-input");
      const event = new KeyboardEvent("keydown", {
        key: "E",
        bubbles: true,
        cancelable: true,
      });
      const prevented = !input.dispatchEvent(event);
      expect(prevented).toBe(true);
    });

    it("blocks plus key (+)", () => {
      render(<FormSectionNumberInput value="" />);
      const input = screen.getByTestId("modus-wc-number-input");
      const event = new KeyboardEvent("keydown", {
        key: "+",
        bubbles: true,
        cancelable: true,
      });
      const prevented = !input.dispatchEvent(event);
      expect(prevented).toBe(true);
    });

    it("allows numeric keys", async () => {
      const user = userEvent.setup();
      const mockOnInputChange = vi.fn();
      render(<FormSectionNumberInput value="" onInputChange={mockOnInputChange} />);

      const input = screen.getByTestId("modus-wc-number-input");
      await user.type(input, "123");
      expect(mockOnInputChange).toHaveBeenCalled();
    });
  });

  describe("hideSpinners prop", () => {
    it("sets data-hide-spinners attribute when hideSpinners is true", () => {
      const { container } = render(<FormSectionNumberInput value="" hideSpinners={true} />);
      const wrapper = container.querySelector(".form-section-number-input");
      expect(wrapper).toHaveAttribute("data-hide-spinners");
    });

    it("does not set data-hide-spinners attribute when hideSpinners is false", () => {
      const { container } = render(<FormSectionNumberInput value="" hideSpinners={false} />);
      const wrapper = container.querySelector(".form-section-number-input");
      expect(wrapper).not.toHaveAttribute("data-hide-spinners");
    });

    it("does not set data-hide-spinners attribute when hideSpinners is not provided", () => {
      const { container } = render(<FormSectionNumberInput value="" />);
      const wrapper = container.querySelector(".form-section-number-input");
      expect(wrapper).not.toHaveAttribute("data-hide-spinners");
    });
  });
});
