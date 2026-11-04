import { render, screen, fireEvent } from "@testing-library/react";
import FormSectionAutocomplete from "./FormSectionAutocomplete";
import { resolveAutocompleteInputValue } from "./autocompleteSelection";
import { vi } from "vitest";

// Create a mock for the Modus components
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcAutocomplete: vi.fn().mockImplementation(({ children, onKeyDown, ref, ...props }) => {
    if (ref) {
      ref.current = {
        value: "",
        openMenu: vi.fn().mockResolvedValue(undefined),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        querySelector: vi.fn(() => null),
        querySelectorAll: vi.fn(() => []),
      };
    }
    return (
      <div data-testid="modus-wc-autocomplete" {...props}>
        <input data-testid="mock-input" onKeyDown={onKeyDown} />
        {children}
      </div>
    );
  }),
  ModusWcIcon: vi.fn().mockImplementation((props) => (
    <div
      data-testid="modus-wc-icon"
      data-icon-name={props.name}
      data-size={props.size}
      onClick={props.onClick}
    >
      Icon
    </div>
  )),
}));

describe("resolveAutocompleteInputValue", () => {
  it("prefers inputValue so duplicate suggestion rows submit the serial or part", () => {
    expect(
      resolveAutocompleteInputValue({
        value: "6041F00505::1",
        inputValue: "6041F00505",
      })
    ).toBe("6041F00505");
  });

  it("falls back to value for static option lists", () => {
    expect(resolveAutocompleteInputValue({ value: "PN-1" })).toBe("PN-1");
    expect(resolveAutocompleteInputValue("PN-1")).toBe("PN-1");
  });
});

describe("FormSectionAutocomplete", () => {
  test("renders autocomplete component", () => {
    render(<FormSectionAutocomplete id="test" />);
    expect(screen.getByTestId("modus-wc-autocomplete")).toBeInTheDocument();
  });

  test("marks the wrapper with an autocomplete variant when provided", () => {
    const { container } = render(
      <FormSectionAutocomplete id="serialNumber" autocompleteVariant="serial" />
    );
    const wrapper = container.querySelector(".form-section-autocomplete-wrapper");
    expect(wrapper).toHaveAttribute("data-autocomplete-variant", "serial");
    expect(screen.getByTestId("modus-wc-autocomplete")).toHaveAttribute("autocompleteVariant");
  });

  test("renders with search icon when iconForSearch prop is true", () => {
    render(<FormSectionAutocomplete id="test" iconForSearch={true} />);
    const icon = screen.getByTestId("modus-wc-icon");
    expect(icon).toBeInTheDocument();
    expect(icon.getAttribute("data-icon-name")).toBe("search");
  });

  test("calls onEnterClick when Enter key is pressed", () => {
    const mockOnEnterClick = vi.fn();
    render(<FormSectionAutocomplete id="test" onEnterClick={mockOnEnterClick} />);

    const input = screen.getByTestId("mock-input");
    fireEvent.keyDown(input, { key: "Enter" });

    expect(mockOnEnterClick).toHaveBeenCalled();
  });
});
