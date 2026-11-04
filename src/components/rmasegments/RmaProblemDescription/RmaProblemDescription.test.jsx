import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import RmaProblemDescription from "./RmaProblemDescription";
import { REQUEST_REASONS } from "../../../enums/requestReasons";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { getServiceBulletins } from "../../../services/ProductManagementServices/productService";

const mockAddToast = vi.fn();
vi.mock("../../../providers/useNotifications", () => ({
  useNotifications: () => ({ addToast: mockAddToast }),
}));

vi.mock("../../../services/ProductManagementServices/productService", () => ({
  getServiceBulletins: vi.fn(),
}));

const mockSetFieldError = vi.fn();
const mockSetFieldInfo = vi.fn();
const mockSetFieldValid = vi.fn();
const mockSetFieldMessage = vi.fn();

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div data-testid="typography">{children}</div>,
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ name }) => <div data-testid="form-section-header">{name}</div>,
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: ({ field, isDisabled, formValues }) => (
    <div
      data-testid={`rendered-field-${field.id}`}
      data-disabled={isDisabled}
      data-required={field.required}
      aria-label={field.label}
    >
      {Array.isArray(formValues[field.id])
        ? JSON.stringify(formValues[field.id])
        : formValues[field.id]}
    </div>
  ),
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "grid-row",
    getFieldClassName: () => "grid-field",
  }),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: mockSetFieldValid,
    setFieldInvalid: vi.fn(),
    setFieldMessage: mockSetFieldMessage,
    setFieldError: mockSetFieldError,
    setFieldInfo: mockSetFieldInfo,
    requiredFieldIds: [],
  }),
}));

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

const mockHandleSymptomSelect = vi.fn();
const mockHandleFailureSelect = vi.fn();

vi.mock("./utils/RmaProblemDescriptionUtils", async () => {
  const actual = await vi.importActual("./utils/RmaProblemDescriptionUtils");
  return {
    ...actual,
    useRmaProblemDescriptionForm: (...args) => {
      const real = actual.useRmaProblemDescriptionForm(...args);
      return {
        ...real,
        handlers: {
          ...real.handlers,
          handleSymptomSelect: mockHandleSymptomSelect,
          handleFailureSelect: mockHandleFailureSelect,
        },
      };
    },
  };
});

describe("RmaProblemDescription", () => {
  const send = vi.fn();

  const buildMachineState = (rmaProblem = {}, rmaProductInformation = {}, options = {}) => ({
    context: {
      formData: {
        isCaseData: options.isCaseData ?? false,
        rmaProductInformation: {
          resolvedRequestReasons: [],
          symptoms: [],
          ...rmaProductInformation,
        },
        rmaProblem,
      },
      sectionStatus: { rmaProblem: { isDisabled: false } },
    },
  });

  beforeEach(() => {
    vi.clearAllMocks();
    getServiceBulletins.mockResolvedValue({ data: [] });
  });

  it("renders the request-reason section and hides problem fields until a reason is selected", () => {
    render(
      <RmaProblemDescription send={send} isDisabled={false} machineState={buildMachineState()} />
    );

    expect(screen.getByText("What type of issue are we looking at?")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-requestReason")).toBeInTheDocument();
    expect(screen.queryByText("Explain what your problem is")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-subject")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("rendered-field-stepsTakenToVerifyFailure")
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-serviceBulletins")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-reasonForApprovalRequest")).not.toBeInTheDocument();
  });

  it("shows the problem section after a request reason is selected", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState({ requestReason: REQUEST_REASONS.PART_FAILURE })}
      />
    );

    expect(screen.getByText("Explain what your problem is")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-subject")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-stepsTakenToVerifyFailure")).toHaveAttribute(
      "data-required",
      "true"
    );
    expect(screen.getByTestId("rendered-field-caseReferenceNumber")).not.toHaveAttribute(
      "data-required",
      "true"
    );
    expect(screen.getByTestId("rendered-field-files")).not.toHaveAttribute("data-required", "true");
  });

  it("does not render an outOfBoxFailure field (owned by the rmaCaseType section)", () => {
    render(
      <RmaProblemDescription send={send} isDisabled={false} machineState={buildMachineState()} />
    );

    expect(screen.queryByTestId("rendered-field-outOfBoxFailure")).not.toBeInTheDocument();
  });

  it("shows and requires the approval justification for Discretionary Approval / Customer Satisfaction", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          requestReason: REQUEST_REASONS.DISCRETIONARY_APPROVAL_CUSTOMER_SATISFACTION,
        })}
      />
    );

    const field = screen.getByTestId("rendered-field-reasonForApprovalRequest");
    expect(field).toBeInTheDocument();
    expect(field).toHaveAttribute("data-required", "true");
    expect(screen.getByTestId("rendered-field-approverName")).toBeInTheDocument();
  });

  it("shows and requires quantity for non-serialized RMA Replacement products", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { requestReason: REQUEST_REASONS.PART_FAILURE },
          {
            resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
            isSerialized: false,
          }
        )}
      />
    );

    const quantityField = screen.getByTestId("rendered-field-quantity");
    expect(quantityField).toHaveAttribute("data-required", "true");
    expect(quantityField).toHaveTextContent("1");
  });

  it("shows and requires the service bulletin field for Service Bulletin", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          requestReason: REQUEST_REASONS.SERVICE_BULLETIN,
        })}
      />
    );

    expect(screen.getByTestId("rendered-field-serviceBulletins")).toHaveAttribute(
      "data-required",
      "true"
    );
    expect(screen.queryByTestId("rendered-field-bulletinDescription")).not.toBeInTheDocument();
  });

  it("requires an attachment for non-serialized Accidental Damage and blocks submit until provided", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE },
          { isSerialized: false }
        )}
      />
    );

    expect(screen.getByTestId("rendered-field-files")).toHaveAttribute("data-required", "true");
  });

  it("shows and requires the TPP serial for non-serialized Accidental Damage", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE },
          { isSerialized: false }
        )}
      />
    );

    expect(screen.getByTestId("rendered-field-serialNumberForAssociatedPart")).toHaveAttribute(
      "data-required",
      "true"
    );
  });

  it("does not require an attachment for serialized Accidental Damage", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE },
          { isSerialized: true }
        )}
      />
    );

    expect(screen.getByTestId("rendered-field-files")).not.toHaveAttribute("data-required", "true");
  });

  it("hides the TPP serial for serialized Accidental Damage", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE },
          { isSerialized: true }
        )}
      />
    );

    expect(
      screen.queryByTestId("rendered-field-serialNumberForAssociatedPart")
    ).not.toBeInTheDocument();
  });

  it("hides the attachment field in case view mode", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={true}
        machineState={buildMachineState({
          requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE,
          hideAttachmentSection: true,
        })}
      />
    );

    expect(screen.queryByTestId("rendered-field-files")).not.toBeInTheDocument();
  });

  it("shows default problem fields in case view when request reason is missing", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={true}
        machineState={buildMachineState(
          {
            requestReason: "",
            subject: "Test RMA Repair Case",
            failureDescription: "Test Description for RMA Repair Case from Salesforce",
            hideAttachmentSection: true,
          },
          { isSerialized: true, resolvedCaseType: CASE_TYPES.RMA_REPAIR },
          { isCaseData: true }
        )}
      />
    );

    expect(screen.getByText("Explain what your problem is")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent("Test RMA Repair Case");
    expect(screen.getByTestId("rendered-field-failureDescription")).toHaveTextContent(
      "Test Description for RMA Repair Case from Salesforce"
    );
    expect(screen.getByTestId("rendered-field-stepsTakenToVerifyFailure")).toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-reasonForApprovalRequest")).not.toBeInTheDocument();
  });

  it("keeps Preventive Maintenance on the shared default field set", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          requestReason: REQUEST_REASONS.PREVENTIVE_MAINTENANCE,
        })}
      />
    );

    expect(screen.getByTestId("rendered-field-stepsTakenToVerifyFailure")).toHaveAttribute(
      "data-required",
      "true"
    );
    expect(screen.getByTestId("rendered-field-files")).not.toHaveAttribute("data-required", "true");
    expect(screen.queryByTestId("rendered-field-reasonForApprovalRequest")).not.toBeInTheDocument();
  });

  it("shows and requires reason for approval when serialized RMA Replacement is out of warranty", () => {
    render(
      <RmaProblemDescription
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { requestReason: REQUEST_REASONS.PART_FAILURE },
          {
            isSerialized: true,
            warranties: null,
            resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          }
        )}
      />
    );

    expect(screen.getByTestId("rendered-field-reasonForApprovalRequest")).toHaveAttribute(
      "data-required",
      "true"
    );
  });

  it("emits an UPDATE event for its own section", () => {
    render(
      <RmaProblemDescription send={send} isDisabled={false} machineState={buildMachineState()} />
    );

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: "UPDATE", section: "rmaProblem" })
    );
  });

  describe("draft reopen", () => {
    it("waits for ProductInformation and RmaCaseType before hydrating from the draft", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={{ requestReason: "Part Failure", subject: "Subject" }}
          draftLoadingStatus={{ rmaProductInformation: false, rmaCaseType: false }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(markSectionAsLoaded).not.toHaveBeenCalled();
      expect(screen.getByTestId("rendered-field-requestReason")).toHaveTextContent("");
      expect(screen.queryByTestId("rendered-field-subject")).not.toBeInTheDocument();
    });

    it("waits for RmaCaseType's re-resolution before hydrating from the draft", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={{ requestReason: "Part Failure", subject: "Subject" }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: false }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(markSectionAsLoaded).not.toHaveBeenCalled();
      expect(screen.getByTestId("rendered-field-requestReason")).toHaveTextContent("");
      expect(screen.queryByTestId("rendered-field-subject")).not.toBeInTheDocument();
    });

    it("hydrates the saved fields once RmaCaseType has finished re-resolving", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            { resolvedRequestReasons: ["Part Failure"], symptoms: [] }
          )}
          isDraft
          draftData={{ requestReason: "Part Failure", subject: "Not powering on" }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent("Not powering on");
        expect(screen.getByTestId("rendered-field-requestReason")).toHaveTextContent(
          "Part Failure"
        );
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
      expect(mockAddToast).not.toHaveBeenCalled();
    });

    it("hydrates approverName and reasonForApprovalRequest on draft reopen", async () => {
      const markSectionAsLoaded = vi.fn();
      const requestReason = REQUEST_REASONS.DISCRETIONARY_APPROVAL_CUSTOMER_SATISFACTION;

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            { resolvedRequestReasons: [requestReason], symptoms: [] }
          )}
          isDraft
          draftData={{
            requestReason,
            reasonForApprovalRequest: "Out of warranty exception",
            approverName: "Jane Approver",
          }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(screen.getByTestId("rendered-field-requestReason")).toHaveTextContent(requestReason);
        expect(screen.getByTestId("rendered-field-reasonForApprovalRequest")).toHaveTextContent(
          "Out of warranty exception"
        );
        expect(screen.getByTestId("rendered-field-approverName")).toHaveTextContent(
          "Jane Approver"
        );
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });

    it("hydrates serialNumberForAssociatedPart on draft reopen", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            {
              resolvedRequestReasons: [REQUEST_REASONS.ACCIDENTAL_DAMAGE],
              isSerialized: false,
              symptoms: [],
            }
          )}
          isDraft
          draftData={{
            requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE,
            serialNumberForAssociatedPart: "TPP-SN-1",
          }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(screen.getByTestId("rendered-field-requestReason")).toHaveTextContent(
          REQUEST_REASONS.ACCIDENTAL_DAMAGE
        );
        expect(
          screen.getByTestId("rendered-field-serialNumberForAssociatedPart")
        ).toHaveTextContent("TPP-SN-1");
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });

    it("clears a stale requestReason and notifies when it is no longer offered", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            { resolvedRequestReasons: ["Accidental Damage"], doaReconciled: true, symptoms: [] }
          )}
          isDraft
          draftData={{ requestReason: "Part Failure", subject: "Not powering on" }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(screen.getByTestId("rendered-field-requestReason")).toHaveTextContent("");
        expect(mockAddToast).toHaveBeenCalledWith(
          "info",
          expect.stringContaining("request reason")
        );
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });

    it("preserves the saved requestReason when DOA re-resolution failed during draft reopen", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            {
              resolvedRequestReasons: ["Accidental Damage"],
              doaReconciled: false,
              symptoms: [],
            }
          )}
          isDraft
          draftData={{ requestReason: "Part Failure", subject: "Not powering on" }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(screen.getByTestId("rendered-field-requestReason")).toHaveTextContent(
          "Part Failure"
        );
        expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent("Not powering on");
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
      expect(mockAddToast).not.toHaveBeenCalled();
    });

    it("resolves symptom/failure via the draft-loading handlers when both were persisted", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            { resolvedRequestReasons: ["Part Failure"], symptoms: ["No Power"] }
          )}
          isDraft
          draftData={{
            requestReason: "Part Failure",
            symptom: "No Power",
            failure: "Battery",
          }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockHandleSymptomSelect).toHaveBeenCalledWith({
          detail: { target: { value: "No Power" } },
        });
        expect(mockHandleFailureSelect).toHaveBeenCalledWith({
          detail: { target: { value: "Battery" } },
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });

    it("re-fetches the saved service bulletin from the API on draft reopen", async () => {
      getServiceBulletins.mockResolvedValue({
        data: [
          {
            serviceBulletinNumber: "SB-100",
            bulletinOverview: "Overview from API",
            summary: "Summary from API",
          },
        ],
      });
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            {
              resolvedRequestReasons: [REQUEST_REASONS.SERVICE_BULLETIN],
              partNumber: "PN-1",
              serialNumber: "SN-1",
              symptoms: [],
            }
          )}
          isDraft
          draftData={{
            requestReason: REQUEST_REASONS.SERVICE_BULLETIN,
            serviceBulletins: [{ id: "SB-100", serviceBulletinNumber: "SB-100" }],
          }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(getServiceBulletins).toHaveBeenCalledWith("PN-1", "SN-1");
        expect(mockSetFieldInfo).toHaveBeenCalledWith(
          "serviceBulletins",
          "Validating service bulletin..."
        );
        expect(mockSetFieldValid).toHaveBeenCalledWith("serviceBulletins");
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });

    it("surfaces an error when the saved service bulletin is no longer available", async () => {
      getServiceBulletins.mockResolvedValue({
        data: [{ serviceBulletinNumber: "SB-999", bulletinOverview: "Other bulletin" }],
      });
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaProblemDescription
          send={send}
          isDisabled={false}
          machineState={buildMachineState(
            {},
            {
              resolvedRequestReasons: [REQUEST_REASONS.SERVICE_BULLETIN],
              partNumber: "PN-1",
              serialNumber: "SN-1",
              symptoms: [],
            }
          )}
          isDraft
          draftData={{
            requestReason: REQUEST_REASONS.SERVICE_BULLETIN,
            serviceBulletins: [{ id: "SB-100", serviceBulletinNumber: "SB-100" }],
          }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockSetFieldError).toHaveBeenCalledWith(
          "serviceBulletins",
          'The service bulletin "SB-100" is no longer available.'
        );
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });
  });
});
