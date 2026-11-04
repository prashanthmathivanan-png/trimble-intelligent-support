import { render, screen, fireEvent } from "@testing-library/react";
import ReturnAddressField from "./ReturnAddressField";

vi.mock("../../../../common/FormSectionInput/FormSectionInput", () => ({
  default: ({ label, value, disabled, onInput, fieldMessage }) => (
    <div data-testid="return-address-input">
      <label htmlFor="return-address">{label}</label>
      <input
        id="return-address"
        aria-label={label}
        value={value || ""}
        disabled={disabled}
        onChange={(event) => onInput?.({ target: { value: event.target.value } })}
      />
      {fieldMessage?.text && <span>{fieldMessage.text}</span>}
    </div>
  ),
}));

vi.mock("../../../../common/FormSectionInfoText/FormSectionInfoText", () => ({
  default: ({ value }) => <div data-testid="return-address-info">{value}</div>,
}));

vi.mock("../../../../common/FormSectionInfoWithActions/FormSectionInfoWithActions", () => ({
  default: ({ actions }) => (
    <div data-testid="return-address-info-actions">
      {actions?.map((action) => (
        <button
          key={action.id}
          type="button"
          aria-label={action.ariaLabel}
          onClick={action.onClick}
        >
          {action.id}
        </button>
      ))}
    </div>
  ),
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, className }) => <div className={className}>{children}</div>,
}));

vi.mock("../../../../common/FormSectionInlineAddressForm/FormSectionInlineAddressForm", () => ({
  default: ({ sectionLabel, onDone, onCancel, onChange }) => (
    <div data-testid="inline-address-form" data-section-label={sectionLabel || ""}>
      <button type="button" aria-label="Done" onClick={onDone}>
        Done
      </button>
      <button type="button" aria-label="Cancel" onClick={onCancel}>
        Cancel
      </button>
      <button type="button" aria-label="Change city" onClick={() => onChange?.("city", "Boulder")}>
        Change city
      </button>
    </div>
  ),
}));

describe("ReturnAddressField", () => {
  const handlers = {
    handleCreateNewAddress: vi.fn(),
    handleReturnAddressInput: vi.fn(),
    handleOpenReturnAddressModal: vi.fn(),
    handleReturnAddressFormChange: vi.fn(),
    handleReturnAddressFormDone: vi.fn(),
    handleReturnAddressFormCancel: vi.fn(),
    handleReturnAddressEdit: vi.fn(),
    handleReturnAddressDelete: vi.fn(),
  };

  const enabledFormValues = {
    distributionPartner: "Partner",
    distributionPartnerAccountId: "acct-1",
    contact: "Jane Doe",
    contactInfo: "jane@example.com",
    returnAddress: "",
    returnAddressInfo: "",
    returnAddressUiMode: "search",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders search input and create link in search mode", () => {
    render(
      <ReturnAddressField formValues={enabledFormValues} handlers={handlers} disabled={false} />
    );

    expect(screen.getByTestId("return-address-input")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Use a different address for this return" })
    ).toBeInTheDocument();
  });

  it("opens inline form when create link is clicked", () => {
    render(
      <ReturnAddressField formValues={enabledFormValues} handlers={handlers} disabled={false} />
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Use a different address for this return" })
    );
    expect(handlers.handleCreateNewAddress).toHaveBeenCalled();
  });

  it("renders inline form in form mode", () => {
    render(
      <ReturnAddressField
        formValues={{
          ...enabledFormValues,
          returnAddressUiMode: "form",
          returnAddressSelection: {},
        }}
        handlers={handlers}
      />
    );

    expect(screen.getByTestId("inline-address-form")).toBeInTheDocument();
    const formLabel = document.querySelector(".return-address-field__label");
    expect(formLabel).toHaveTextContent("Return Address");
    expect(formLabel.querySelector(".required-asterisk")).toHaveTextContent("*");
    expect(screen.getByTestId("inline-address-form")).toHaveAttribute("data-section-label", "");
  });

  it("renders saved manual state with edit and delete actions", () => {
    render(
      <ReturnAddressField
        formValues={{
          ...enabledFormValues,
          returnAddressUiMode: "savedManual",
          returnAddress: "New Address",
          returnAddressInfo: "123 Main St\nDenver, CO",
        }}
        handlers={handlers}
      />
    );

    expect(screen.getByText("Address for this return")).toBeInTheDocument();
    const savedLabel = document.querySelector(".return-address-field__label");
    expect(savedLabel).toHaveTextContent("Return Address");
    expect(savedLabel.querySelector(".required-asterisk")).toHaveTextContent("*");
    expect(screen.getByTestId("return-address-info-actions")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit return address" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete return address" }));

    expect(handlers.handleReturnAddressEdit).toHaveBeenCalled();
    expect(handlers.handleReturnAddressDelete).toHaveBeenCalled();
  });

  it("renders saved manual state as read-only info text in view case", () => {
    render(
      <ReturnAddressField
        formValues={{
          ...enabledFormValues,
          returnAddressUiMode: "savedManual",
          returnAddress: "New Address",
          returnAddressInfo: "123 Main St\nDenver, CO",
        }}
        handlers={handlers}
        disabled
      />
    );

    expect(screen.getByText("Address for this return")).toBeInTheDocument();
    expect(screen.getByTestId("return-address-info")).toHaveTextContent("123 Main St");
    expect(screen.queryByTestId("return-address-info-actions")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit return address" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete return address" })).not.toBeInTheDocument();
  });

  it("shows API info text in search mode when info is present", () => {
    render(
      <ReturnAddressField
        formValues={{
          ...enabledFormValues,
          returnAddress: "Warehouse",
          returnAddressInfo: "123 Main St",
        }}
        handlers={handlers}
      />
    );

    expect(screen.getByTestId("return-address-info")).toHaveTextContent("123 Main St");
  });
});
