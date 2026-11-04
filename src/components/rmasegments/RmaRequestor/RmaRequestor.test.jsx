import { render, screen } from "@testing-library/react";

import RmaRequestor from "./RmaRequestor";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div data-testid="typography">{children}</div>,
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ number, name, description }) => (
    <div data-testid="form-section-header" data-number={number} data-description={description}>
      {name}
    </div>
  ),
}));

vi.mock("./components/ReturnAddressField/ReturnAddressField", () => ({
  default: ({ formValues, disabled }) => (
    <div
      data-testid="return-address-field"

      data-disabled={disabled}

      data-mode={formValues.returnAddressUiMode || "search"}
    >
      Return Address Field
    </div>
  ),
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: ({ field, isDisabled, customRenderers, formValues }) => {
    if (field.type === "returnAddressComposite" && customRenderers?.returnAddressComposite) {
      return customRenderers.returnAddressComposite({
        field,

        fieldDisabled: isDisabled,

        formValues,
      });
    }

    return (
      <div
        data-testid={`rendered-field-${field.id}`}

        data-disabled={isDisabled}

        data-type={field.type}

        data-section={field.section}

        aria-label={field.label}
      >
        {field.label}
      </div>
    );
  },

  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],

    getGridRowClassName: () => "grid-row",

    getFieldClassName: () => "grid-field",

    columnLayoutStyle: {},
  }),
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: (fields) => fields.filter((f) => f.showWhen !== false),

  applyMatrixBehaviors: (fields) => fields.map((f) => ({ ...f, showWhen: true, visible: true })),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},

    setFieldValid: vi.fn(),

    setFieldInvalid: vi.fn(),

    setFieldMessage: vi.fn(),

    requiredFieldIds: ["distributionPartner", "contact", "contactInfo", "returnAddress"],
  }),
}));

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

vi.mock("./utils/RmaRequestorUtils", async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    isReturnAddressValid: vi.fn(() => false),
    useRmaRequestorForm: (_state, _setters, _send, fields) => ({
      fields,
      handlers: { handleCreateNewAddress: vi.fn() },
    }),
  };
});

vi.mock("../../../utils/PermissionUtils/perm-utils", () => ({
  isExternalUser: () => false,

  getUserAccountId: () => null,
}));

vi.mock("../../ticketsegments/shared/contactLookup/contactLookupHandlers", () => ({
  fetchExternalUserDefaults: vi.fn(),
}));

describe("RmaRequestor", () => {
  const mockSend = vi.fn();

  const defaultMachineState = {
    context: {
      formData: { rmaRequestor: {} },

      sectionStatus: { rmaRequestor: { isDisabled: false } },
    },

    value: "rmaRequestor",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    expect(screen.getByTestId("rma-requestor")).toBeInTheDocument();
  });

  it("renders FormSectionHeader with correct number and name", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    const header = screen.getByTestId("form-section-header");

    expect(header).toHaveAttribute("data-number", "4");

    expect(header).toHaveTextContent("Contact");
  });

  it("renders the Distribution Partner field in the requestor section", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    const field = screen.getByTestId("rendered-field-distributionPartner");

    expect(field).toBeInTheDocument();

    expect(field).toHaveAttribute("aria-label", "Distribution Partner");

    expect(field).toHaveAttribute("data-section", "requestor");
  });

  it("renders the Contact field", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    const field = screen.getByTestId("rendered-field-contact");

    expect(field).toBeInTheDocument();

    expect(field).toHaveAttribute("aria-label", "Contact");
  });

  it("renders the composite Return Address field in the requestor section", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    const field = screen.getByTestId("return-address-field");

    expect(field).toBeInTheDocument();

    expect(field).toHaveAttribute("data-mode", "search");
  });

  it("renders the Partner Reference Number field in the customer section", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    const field = screen.getByTestId("rendered-field-partnerReferenceNumber");

    expect(field).toBeInTheDocument();

    expect(field).toHaveAttribute("data-section", "customer");
  });

  it("passes isDisabled through to fields", () => {
    render(<RmaRequestor send={mockSend} isDisabled={true} machineState={defaultMachineState} />);

    const field = screen.getByTestId("rendered-field-distributionPartner");

    expect(field).toHaveAttribute("data-disabled", "true");

    expect(screen.getByTestId("return-address-field")).toHaveAttribute("data-disabled", "true");
  });

  it("sends UPDATE event for rmaRequestor on mount", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({ type: "UPDATE", section: "rmaRequestor" })
    );
  });

  it("renders requestor and customer subsection titles like warranty claim", () => {
    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={defaultMachineState} />);

    expect(screen.getByTestId("form-section-header")).toHaveTextContent("Contact");

    expect(screen.getByText("Requestor")).toBeInTheDocument();

    expect(screen.getByText("Customer")).toBeInTheDocument();

    expect(screen.getAllByTestId("typography")).toHaveLength(2);
  });

  it("restores saved manual return address in savedManual mode", () => {
    const machineState = {
      ...defaultMachineState,

      context: {
        ...defaultMachineState.context,

        formData: {
          rmaRequestor: {
            returnAddress: {
              recipientName: "Manual Dealer",

              addressLine1: "123 Main St",

              city: "Denver",

              state: "CO",

              countryName: "USA",

              postalCode: "80202",
            },
          },
        },
      },
    };

    render(<RmaRequestor send={mockSend} isDisabled={false} machineState={machineState} />);

    expect(screen.getByTestId("return-address-field")).toHaveAttribute("data-mode", "savedManual");
  });

  describe("draft reopen", () => {
    it("does not hydrate from the draft until RmaProblemDescription has finished loading", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaRequestor
          send={mockSend}
          isDisabled={false}
          machineState={defaultMachineState}
          isDraft
          draftData={{ contact: "contact-1", contactInfo: "user@example.com\n555-1234" }}
          draftLoadingStatus={{ rmaProblem: false }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(markSectionAsLoaded).not.toHaveBeenCalled();
      expect(screen.getByTestId("rendered-field-contact")).not.toHaveTextContent("contact-1");
    });

    it("hydrates saved contact/return-address fields once RmaProblemDescription has finished loading", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaRequestor
          send={mockSend}
          isDisabled={false}
          machineState={defaultMachineState}
          isDraft
          draftData={{
            contact: "contact-1",
            contactInfo: "user@example.com\n555-1234",
            distributionPartnerAccountId: "acct-1",
            returnAddress: { addressId: "site-1", recipientName: "Site One" },
          }}
          draftLoadingStatus={{ rmaProblem: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(screen.getByTestId("return-address-field")).toHaveAttribute("data-mode", "search");
      expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaRequestor");
    });

    it("does not re-run once the section has already been marked as loaded", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaRequestor
          send={mockSend}
          isDisabled={false}
          machineState={defaultMachineState}
          isDraft
          draftData={{ contact: "contact-1" }}
          draftLoadingStatus={{ rmaProblem: true, rmaRequestor: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(markSectionAsLoaded).not.toHaveBeenCalled();
    });
  });
});
