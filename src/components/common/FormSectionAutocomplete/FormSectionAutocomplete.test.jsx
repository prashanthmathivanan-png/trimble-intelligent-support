import { render, screen, fireEvent } from "@testing-library/react";
import FormSectionAutocomplete from "./FormSectionAutocomplete";
import { vi } from "vitest";

// Create a mock for the Modus components
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcAutocomplete: vi
    .fn()
    .mockImplementation(({ children, onKeyDown, ref, ...props }) => {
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

describe("FormSectionAutocomplete", () => {
  test("renders autocomplete component", () => {
    render(<FormSectionAutocomplete id="test" />);
    expect(screen.getByTestId("modus-wc-autocomplete")).toBeInTheDocument();
  });

  test("renders with search icon when iconForSearch prop is true", () => {
    render(<FormSectionAutocomplete id="test" iconForSearch={true} />);
    const icon = screen.getByTestId("modus-wc-icon");
    expect(icon).toBeInTheDocument();
    expect(icon.getAttribute("data-icon-name")).toBe("search");
  });

  test("calls onEnterClick when Enter key is pressed", () => {
    const mockOnEnterClick = vi.fn();
    render(
      <FormSectionAutocomplete id="test" onEnterClick={mockOnEnterClick} />,
    );

    const input = screen.getByTestId("mock-input");
    fireEvent.keyDown(input, { key: "Enter" });

    expect(mockOnEnterClick).toHaveBeenCalled();
  });
});
