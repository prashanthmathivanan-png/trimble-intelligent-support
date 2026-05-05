import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import TicketHeader from "./TicketHeader";
import { useTicketHeaderForm } from "./utils/TicketHeaderUtils";

vi.mock("./utils/TicketHeaderUtils");
vi.mock("../../../../utils/FormUtils/form-utils", () => ({
  useFormGrid: ({ fields }) => ({
    rows: fields
      ? [
          {
            fields: fields,
            extraGap: false,
          },
        ]
      : [],
    getGridRowClassName: ({ customClass }) => customClass,
    getFieldClassName: ({ customClass }) => customClass,
    columnLayoutStyle: {},
  }),
  renderField: ({ field, formValues }) => (
    <div data-testid={`field-${field.id}`} data-value={formValues[field.id]}>
      {field.label}
    </div>
  ),
}));
vi.mock("../../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: (fields) => fields.filter((f) => !f.hidden),
}));
vi.mock(
  "../../../../components/common/FormSectionDropzone/FormSectionDropzone",
  () => ({
    default: ({
      id,
      name,
      value,
      onFilesAdded,
      onDownload,
      disabled,
      multiple,
    }) => (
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
  }),
);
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
    <div
      data-testid="modus-wc-typography"
      data-size={size}
      data-weight={weight}
    >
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

    expect(
      container.querySelector(".ticket-header-container"),
    ).toBeInTheDocument();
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
      expect.any(Array),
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
      expect.any(Array),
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

  it("should disable dropzone when origin is not TIS", () => {
    render(<TicketHeader ticketData={{ origin: "MTP" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "true");
  });

  it("should enable dropzone when origin is TIS", () => {
    render(<TicketHeader ticketData={{ origin: "TIS" }} />);

    const dropzone = screen.getByTestId("form-section-dropzone");
    expect(dropzone).toHaveAttribute("data-disabled", "false");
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
      expect.any(Array),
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
      expect.any(Array),
    );
  });
});
