import { render, screen, fireEvent } from "@testing-library/react";
import FormSectionInlineAddressForm from "./FormSectionInlineAddressForm";
import { RETURN_ADDRESS_FIELD_LIMITS } from "../../../enums/constants";

vi.mock("../FormSectionInput/FormSectionInput", () => ({
  default: ({ label, onInput, value, fieldMessage }) => (
    <div data-testid={`input-${label}`}>
      <label htmlFor={label}>{label}</label>
      <input
        id={label}
        aria-label={label}
        value={value || ""}
        onChange={(event) => onInput?.({ target: { value: event.target.value } })}
      />
      {fieldMessage?.text && <span role="alert">{fieldMessage.text}</span>}
    </div>
  ),
}));

vi.mock("../FormSectionTextArea/FormSectionTextArea", () => ({
  default: ({ label, onInput, value, fieldMessage }) => (
    <div data-testid={`textarea-${label}`}>
      <label htmlFor={label}>{label}</label>
      <textarea
        id={label}
        aria-label={label}
        value={value || ""}
        onChange={(event) => onInput?.({ target: { value: event.target.value } })}
      />
      {fieldMessage?.text && <span role="alert">{fieldMessage.text}</span>}
    </div>
  ),
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcButton: ({ children, onClick, onKeyDown, "aria-label": ariaLabel, disabled }) => (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {children}
    </button>
  ),
  ModusWcTypography: ({ children }) => <div>{children}</div>,
}));

describe("FormSectionInlineAddressForm", () => {
  const validValue = {
    addressLine1: "123 Main St",
    city: "Denver",
    countryName: "USA",
  };

  const defaultProps = {
    value: {},
    onChange: vi.fn(),
    onDone: vi.fn(),
    onCancel: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders all address fields", () => {
    render(<FormSectionInlineAddressForm {...defaultProps} />);
    expect(screen.getByTestId("inline-address-form")).toBeInTheDocument();
    expect(screen.getByLabelText("Dealer / Customer Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Address Line 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Address Line 2")).toBeInTheDocument();
    expect(screen.getByLabelText("City")).toBeInTheDocument();
    expect(screen.getByLabelText("State")).toBeInTheDocument();
    expect(screen.getByLabelText("Country Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Zip Code")).toBeInTheDocument();
  });

  it("disables Done until required fields are populated", () => {
    render(<FormSectionInlineAddressForm {...defaultProps} />);
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  });

  it("calls onCancel when Cancel is clicked", () => {
    render(<FormSectionInlineAddressForm {...defaultProps} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(defaultProps.onCancel).toHaveBeenCalled();
  });

  it("calls onDone when required fields are populated", () => {
    render(<FormSectionInlineAddressForm {...defaultProps} value={validValue} />);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(defaultProps.onDone).toHaveBeenCalled();
  });

  it("keeps Done disabled when a field exceeds its max length", () => {
    render(
      <FormSectionInlineAddressForm
        {...defaultProps}
        value={{
          ...validValue,
          city: "x".repeat(RETURN_ADDRESS_FIELD_LIMITS.city + 1),
        }}
      />
    );
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  });

  it("calls onChange when a field value changes", () => {
    render(<FormSectionInlineAddressForm {...defaultProps} />);
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "Boulder" } });
    expect(defaultProps.onChange).toHaveBeenCalledWith("city", "Boulder");
  });
});
