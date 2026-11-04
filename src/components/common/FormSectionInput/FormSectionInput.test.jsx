import { render, screen, fireEvent } from "@testing-library/react";
import FormSectionInput from "./FormSectionInput";
import { vi } from "vitest";

// Mock the ModusWcIcon and ModusWcTextInput components since they are web components
vi.mock("@trimble-oss/moduswebcomponents-react", () => {
  return {
    ModusWcTextInput: vi.fn((props) => {
      // We need to extract onInput from props for testing purposes
      const { onInput, ...otherProps } = props;

      // Create a mock object that will store the onInput handler for testing
      window.mockHandlers = window.mockHandlers || {};
      window.mockHandlers.onInput = onInput;

      return (
        <div data-testid="modus-wc-text-input" {...otherProps}>
          {props.children}
        </div>
      );
    }),
    ModusWcIcon: vi.fn((props) => (
      <div data-testid="modus-wc-icon" {...props}>
        {props.name}
      </div>
    )),
  };
});

describe("FormSectionInput", () => {
  test("renders input element correctly", () => {
    render(<FormSectionInput placeholder="Enter text" />);

    // Using test-id which is more reliable in tests
    const inputElement = screen.getByTestId("modus-wc-text-input");
    expect(inputElement).toBeInTheDocument();
    expect(inputElement).toHaveAttribute("placeholder", "Enter text");
  });

  test("calls onInput handler when input value changes", async () => {
    const handleInput = vi.fn();
    render(<FormSectionInput name="testInput" onInput={handleInput} />);

    // Use our global mock handler that was saved during render
    const mockInputHandler = window.mockHandlers.onInput;

    // Call the handler directly with a mock event
    mockInputHandler({ target: { value: "test value" } });

    // Check that our handler was called with the right arguments
    expect(handleInput).toHaveBeenCalled();
    expect(handleInput).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          name: "testInput",
          value: "test value",
        }),
      })
    );
  });

  test("calls onBlur handler when input loses focus", () => {
    const handleBlur = vi.fn();
    render(<FormSectionInput onBlur={handleBlur} />);

    const inputElement = screen.getByTestId("modus-wc-text-input");

    // Simulate blur event with fireEvent
    fireEvent.blur(inputElement);

    expect(handleBlur).toHaveBeenCalled();
  });

  test("calls onEnterClick when Enter key is pressed", () => {
    const handleEnterClick = vi.fn();
    render(<FormSectionInput onEnterClick={handleEnterClick} />);

    const inputElement = screen.getByTestId("modus-wc-text-input");

    // Simulate keydown event with fireEvent
    fireEvent.keyDown(inputElement, { key: "Enter" });

    expect(handleEnterClick).toHaveBeenCalled();
  });

  test("renders with search icon when iconForSearch prop is true", () => {
    render(<FormSectionInput iconForSearch={true} />);

    // Use data-testid to find the icon
    const iconElement = screen.getByTestId("modus-wc-icon");
    expect(iconElement).toBeInTheDocument();
    expect(iconElement).toHaveAttribute("name", "search");
  });

  test("does not pass fieldMessage as Modus feedback (form-utils owns the message text below the field)", async () => {
    const modus = await import("@trimble-oss/moduswebcomponents-react");
    modus.ModusWcTextInput.mockClear();

    render(
      <FormSectionInput
        fieldMessage={{ type: "error", text: "Sales order number could not be found" }}
        placeholder="Order number"
      />
    );

    const lastCallProps = modus.ModusWcTextInput.mock.calls.at(-1)?.[0];
    expect(lastCallProps).not.toHaveProperty("feedback");
    expect(lastCallProps).not.toHaveProperty("fieldMessage");
    expect(screen.getByTestId("modus-wc-text-input")).toHaveAttribute(
      "placeholder",
      "Order number"
    );
  });

  test("renders an inline status icon inside the field for an error fieldMessage", () => {
    render(
      <FormSectionInput
        fieldMessage={{ type: "error", text: "Sales order number could not be found" }}
      />
    );

    const iconElement = screen.getByTestId("modus-wc-icon");
    expect(iconElement).toBeInTheDocument();
    expect(iconElement).toHaveAttribute("name", "alert");
  });

  test("keeps the search icon when error fieldMessage has empty text (highlight-only)", () => {
    render(<FormSectionInput iconForSearch fieldMessage={{ type: "error", text: "" }} />);

    const iconElement = screen.getByTestId("modus-wc-icon");
    expect(iconElement).toBeInTheDocument();
    expect(iconElement).toHaveAttribute("name", "search");
  });

  test("renders an inline status icon inside the field for a warning fieldMessage", () => {
    render(<FormSectionInput fieldMessage={{ type: "warning", text: "Heads up" }} />);

    const iconElement = screen.getByTestId("modus-wc-icon");
    expect(iconElement).toBeInTheDocument();
    expect(iconElement).toHaveAttribute("name", "alert");
  });

  test("does not render the status icon for non error/warning fieldMessage types", () => {
    render(<FormSectionInput fieldMessage={{ type: "info", text: "Press Enter to Search" }} />);

    expect(screen.queryByTestId("modus-wc-icon")).not.toBeInTheDocument();
  });

  test("prefers the success icon over the status icon when both could apply", () => {
    render(
      <FormSectionInput
        showSuccessIcon
        fieldMessage={{ type: "error", text: "Sales order number could not be found" }}
      />
    );

    const iconElement = screen.getByTestId("modus-wc-icon");
    expect(iconElement).toHaveAttribute("name", "check_circle");
  });

  test("sets data-field-message-type for border styling", () => {
    const { container } = render(
      <FormSectionInput fieldMessage={{ type: "info", text: "Press Enter to Search" }} />
    );

    expect(container.querySelector(".form-section-input-wrapper")).toHaveAttribute(
      "data-field-message-type",
      "info"
    );
  });
});
