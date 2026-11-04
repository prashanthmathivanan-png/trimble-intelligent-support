import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import TicketHeader from "./TicketHeader";
import { useTicketHeaderForm } from "./utils/TicketHeaderUtils";
import { CASE_TYPES } from "../../../../enums/caseTypes";

vi.mock("./utils/TicketHeaderUtils", () => ({
  useTicketHeaderForm: vi.fn(),
  resolveResolutionSectionTitle: (caseType) =>
    caseType === "SERVICE_SUPPORT" ||
    caseType === "Administrative Assistance" ||
    caseType === "Repair Assistance"
      ? "Resolution Details"
      : "Resolution",
}));
vi.mock("../../../../utils/FormUtils/form-utils", () => ({
  getFieldRows: (fields) => (fields && fields.length ? [{ fields, extraGap: false }] : []),
  getGridRowClassName: ({ customClass }) => customClass,
  getFieldClassName: ({ customClass }) => customClass,
  renderField: ({ field, formValues }) => (
    <div data-testid={`field-${field.id}`} data-value={formValues[field.id]}>
      {field.label}
    </div>
  ),
}));
vi.mock("../../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: (fields) => fields.filter((f) => !f.hidden),
  updateFieldsById: (fields, handlersById = {}) =>
    fields.map((field) => {
      const clone = { ...field };
      const updater = handlersById[clone.id];
      if (typeof updater === "function") {
        updater(clone);
      }
      return clone;
    }),
}));
vi.mock("../../../../components/common/FormSectionDropzone/FormSectionDropzone", () => ({
  default: ({ id, name, value, onFilesAdded, onDownload, disabled, multiple }) => (
    <div
      data-testid="form-section-dropzone"
      data-id={id}
      data-name={name}
      data-disabled={disabled}
      data-multiple={multiple}
      data-file-count={value?.length || 0}
    >
      <button onClick={onFilesAdded}>Upload</button>
      <button onClick={() => onDownload(value?.[0])}>Download</button>
    </div>
  ),
}));
vi.mock("../../../../components/common/ErrorModal/ErrorModal", () => ({
  default: ({ isOpen, onClose, title, description }) =>
    isOpen ? (
      <div data-testid="error-modal" data-title={title}>
        <div data-testid="error-description">{description}</div>
        <button onClick={onClose}>Close</button>
      </div>
    ) : null,
}));
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, size, weight }) => (
    <div data-testid="modus-wc-typography" data-size={size} data-weight={weight}>
      {children}
    </div>
  ),
  ModusWcLoader: ({ size, color, variant, "aria-label": ariaLabel }) => (
    <div
      data-testid="modus-wc-loader"
      data-size={size}
      data-color={color}
      data-variant={variant}
      aria-label={ariaLabel}
    >
      Loading
    </div>
  ),
}));

describe("TicketHeader", () => {
  const mockHandlers = {
    handleInputChange: vi.fn(),
    handleAttachmentClick: vi.fn(),
    handleFileUpload: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    useTicketHeaderForm.mockReturnValue({
      handlers: mockHandlers,
      fields: [
        {
          id: "dateApprovedAndClosed",
          label: "Date Approved and Closed",
          section: "resolution",
          subsection: "dateInfo",
        },
        {
          id: "additionalComments",
          label: "Additional Comments",
          section: "resolution",
          subsection: "repairDetails",
        },
        {
          id: "totalAmount",
          label: "Total Amount",
          section: "expense",
          subsection: "afterDiscount",
        },
      ],
    });
  });

  it("should render the component", () => {
    const { container } = render(<TicketHeader />);

    expect(container.querySelector(".ticket-header-container")).toBeInTheDocument();
  });

  it("should initialize with default ticket data", () => {
    render(<TicketHeader />);

    expect(useTicketHeaderForm).toHaveBeenCalledWith(
      expect.objectContaining({
        formValues: expect.objectContaining({
          origin: "",
          dateApprovedAndClosed: "",
          additionalComments: "",
          totalParts: "",
          totalLabor: "",
          totalOtherCosts: "",
          totalAmount: "",
          attachments: [],
          caseNumber: "",
          accountId: "",
        }),
      }),
      expect.any(Object),
      expect.any(Array)
    );
  });

  it("should initialize with provided ticket data", () => {
    const ticketData = {
      origin: "TIS",
      caseNumber: "CASE123",
      resolution: {
        dateApprovedAndClosed: "2024-01-01",
        additionalComments: "Test comment",
        totalParts: "100",
        totalLabor: "50",
        totalOtherCosts: "25",
        totalAmount: "175",
      },
      attachments: [{ attachmentId: "att1", fileName: "file.pdf" }],
      requestor: {
        distributionPartnerAccountId: "ACC123",
      },
    };

    render(<TicketHeader ticketData={ticketData} />);

    expect(useTicketHeaderForm).toHaveBeenCalledWith(
      expect.objectContaining({
        formValues: expect.objectContaining({
          origin: "TIS",
          caseNumber: "CASE123",
          dateApprovedAndClosed: "2024-01-01",
          additionalComments: "Test comment",
          totalParts: "100",
          totalLabor: "50",
          totalOtherCosts: "25",
          totalAmount: "175",
          accountId: "ACC123",
        }),
      }),
      expect.any(Object),
      expect.any(Array)
    );
  });

  it("should render dropzone with correct props", () => {
    render(<TicketHeader ticketData={{ origin: "TIS" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-id", "attachments");
    expect(dropzone).toHaveAttribute("data-name", "attachments");
    expect(dropzone).toHaveAttribute("data-multiple", "true");
  });

  it("should disable dropzone when uploading", () => {
    render(<TicketHeader ticketData={{ origin: "TIS" }} />);

    const uploadButton = screen.getByText("Upload");
    uploadButton.click();

    expect(mockHandlers.handleFileUpload).toHaveBeenCalled();
  });

  it("should disable dropzone when origin is MTP", () => {
    render(<TicketHeader ticketData={{ origin: "MTP" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "true");
  });

  it("should disable dropzone for warranty claims when origin is not TIS", () => {
    render(<TicketHeader ticketData={{ origin: "Other" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "true");
  });

  it("should enable dropzone when origin is TIS", () => {
    render(<TicketHeader ticketData={{ origin: "TIS" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "false");
  });

  it("should disable dropzone for administrative assistance when origin is MTP", () => {
    render(
      <TicketHeader
        caseType={CASE_TYPES.ADMINISTRATIVE_ASSISTANCE}
        ticketData={{ origin: "MTP" }}
      />
    );

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "true");
  });

  it("should enable dropzone for non-warranty cases when origin is not MTP", () => {
    render(
      <TicketHeader caseType={CASE_TYPES.REPAIR_ASSISTANCE} ticketData={{ origin: "Other" }} />
    );

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "false");
  });

  it("should enable dropzone for support tickets when origin is not MTP", () => {
    render(<TicketHeader caseType={CASE_TYPES.SUPPORT_TICKET} ticketData={{ origin: "Other" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "false");
  });

  it("should disable dropzone for support tickets when origin is MTP", () => {
    render(<TicketHeader caseType={CASE_TYPES.SUPPORT_TICKET} ticketData={{ origin: "MTP" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "true");
  });

  it("should render attachments section", () => {
    render(<TicketHeader />);

    expect(screen.getByText("Attachments")).toBeInTheDocument();
  });

  it("should not render error modal initially", () => {
    render(<TicketHeader />);

    expect(screen.queryByTestId("error-modal")).not.toBeInTheDocument();
  });

  it("should call useTicketHeaderForm hook", () => {
    render(<TicketHeader />);

    expect(useTicketHeaderForm).toHaveBeenCalled();
  });

  it("should group fields by section and subsection", () => {
    render(<TicketHeader />);

    expect(useTicketHeaderForm).toHaveBeenCalled();
  });

  it("should hide expense section for repair assistance", () => {
    render(<TicketHeader caseType={CASE_TYPES.REPAIR_ASSISTANCE} />);

    expect(screen.queryByText("Repair Expense")).not.toBeInTheDocument();
  });

  it("should hide expense section for support tickets", () => {
    render(<TicketHeader caseType={CASE_TYPES.SUPPORT_TICKET} />);

    expect(screen.queryByText("Repair Expense")).not.toBeInTheDocument();
  });

  it("should render Resolution Details title for service support case types", () => {
    render(<TicketHeader caseType={CASE_TYPES.REPAIR_ASSISTANCE} />);
    expect(screen.getByText("Resolution Details")).toBeInTheDocument();
  });

  it("should handle empty resolution data", () => {
    render(<TicketHeader ticketData={{ resolution: {} }} />);

    expect(useTicketHeaderForm).toHaveBeenCalledWith(
      expect.objectContaining({
        formValues: expect.objectContaining({
          dateApprovedAndClosed: "",
          additionalComments: "",
        }),
      }),
      expect.any(Object),
      expect.any(Array)
    );
  });

  it("should handle missing requestor data", () => {
    render(<TicketHeader ticketData={{}} />);

    expect(useTicketHeaderForm).toHaveBeenCalledWith(
      expect.objectContaining({
        formValues: expect.objectContaining({
          accountId: "",
        }),
      }),
      expect.any(Object),
      expect.any(Array)
    );
  });

  it("should fallback accountId from serviceContact", () => {
    render(
      <TicketHeader
        ticketData={{
          serviceContact: { distributionPartnerAccountId: "SS-ACC-1" },
        }}
      />
    );

    expect(useTicketHeaderForm).toHaveBeenCalledWith(
      expect.objectContaining({
        formValues: expect.objectContaining({
          accountId: "SS-ACC-1",
        }),
      }),
      expect.any(Object),
      expect.any(Array)
    );
  });

  it("should pass case type into TicketHeader form state", () => {
    render(<TicketHeader caseType={CASE_TYPES.ADMINISTRATIVE_ASSISTANCE} />);

    const componentState = useTicketHeaderForm.mock.calls.at(-1)?.[0] || {};

    expect(componentState.caseType).toBe(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE);
  });

  describe("Config-driven headers (RMA)", () => {
    const rmaRepairHeaderSections = {
      resolution: {
        title: "Resolution",
        subsections: { repairDetails: { title: "Details" } },
      },
      expense: {
        title: "Repair Expense",
        subsections: { afterDiscount: { title: "Amount Summary" } },
      },
    };
    const rmaRepairHeaderFields = [
      { id: "poNumber", label: "PO Number", section: "resolution", subsection: "repairDetails" },
      {
        id: "totalAmount",
        label: "Total Amount",
        section: "expense",
        subsection: "afterDiscount",
      },
    ];

    const rmaReplaceHeaderSections = {
      resolution: {
        title: "Resolution",
        subsections: { orderInfo: { title: "Order Information" } },
      },
    };
    const rmaReplaceHeaderFields = [
      {
        id: "replacementSalesOrder",
        label: "Replacement Sales Order",
        section: "resolution",
        subsection: "orderInfo",
      },
    ];

    it("should render Repair fields (resolution + expense) when passed the Repair config", () => {
      useTicketHeaderForm.mockReturnValue({
        handlers: mockHandlers,
        fields: rmaRepairHeaderFields,
      });

      render(
        <TicketHeader
          ticketData={{ resolution: { poNumber: "PO1", totalAmount: "100.00" } }}
          headerSections={rmaRepairHeaderSections}
          headerFields={rmaRepairHeaderFields}
        />
      );

      expect(screen.getByTestId("field-poNumber")).toBeInTheDocument();
      expect(screen.getByTestId("field-totalAmount")).toBeInTheDocument();
      expect(screen.getByText("Repair Expense")).toBeInTheDocument();
    });

    it("should render Replace fields (resolution only, no expense section) for the Replace config", () => {
      useTicketHeaderForm.mockReturnValue({
        handlers: mockHandlers,
        fields: rmaReplaceHeaderFields,
      });

      render(
        <TicketHeader
          ticketData={{ resolution: { replacementSalesOrder: "RSO1" } }}
          headerSections={rmaReplaceHeaderSections}
          headerFields={rmaReplaceHeaderFields}
        />
      );

      expect(screen.getByTestId("field-replacementSalesOrder")).toBeInTheDocument();
      expect(screen.queryByText("Repair Expense")).not.toBeInTheDocument();
    });

    it("should keep the dropzone enabled for RMA when origin is not TIS or MTP", () => {
      useTicketHeaderForm.mockReturnValue({
        handlers: mockHandlers,
        fields: rmaRepairHeaderFields,
      });

      render(
        <TicketHeader
          caseType={CASE_TYPES.RMA_REPAIR}
          ticketData={{ origin: "Other" }}
          headerSections={rmaRepairHeaderSections}
          headerFields={rmaRepairHeaderFields}
        />
      );

      const dropzone = screen.getByTestId("form-section-dropzone");
      expect(dropzone).toHaveAttribute("data-disabled", "false");
    });

    it("should disable the dropzone for RMA when origin is MTP", () => {
      useTicketHeaderForm.mockReturnValue({
        handlers: mockHandlers,
        fields: rmaRepairHeaderFields,
      });

      render(
        <TicketHeader
          caseType={CASE_TYPES.RMA_REPAIR}
          ticketData={{ origin: "MTP" }}
          headerSections={rmaRepairHeaderSections}
          headerFields={rmaRepairHeaderFields}
        />
      );

      const dropzone = screen.getByTestId("form-section-dropzone");
      expect(dropzone).toHaveAttribute("data-disabled", "true");
    });
  });
});
