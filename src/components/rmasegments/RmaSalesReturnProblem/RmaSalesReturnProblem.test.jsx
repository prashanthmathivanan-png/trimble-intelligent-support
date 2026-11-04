import { render, screen } from "@testing-library/react";
import RmaSalesReturnProblem from "./RmaSalesReturnProblem";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { mapRmaSalesReturnDraftResponseToFormData } from "../../../services/DataMappers/RmaMappers/salesReturnMappers/rmaSalesReturnDraftMapper";

vi.mock("../../../providers/useNotifications", () => ({
  useNotifications: () => ({ addToast: vi.fn() }),
}));

const mockSetFieldInvalid = vi.fn();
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
    setFieldInvalid: mockSetFieldInvalid,
    setFieldMessage: mockSetFieldMessage,
    setFieldError: vi.fn(),
    setFieldInfo: vi.fn(),
    requiredFieldIds: ["subject", "description", "quantity"],
  }),
}));

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

describe("RmaSalesReturnProblem", () => {
  const send = vi.fn();

  const buildMachineState = (rmaProblem = {}, rmaProductInformation = {}, rmaCaseType = {}) => ({
    context: {
      formData: {
        rmaProductInformation: {
          resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
          ...rmaProductInformation,
        },
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN, ...rmaCaseType },
        rmaProblem,
      },
      sectionStatus: { rmaProblem: { isDisabled: false } },
    },
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the sales-return fields without request reason or problem type", () => {
    render(
      <RmaSalesReturnProblem send={send} isDisabled={false} machineState={buildMachineState()} />
    );

    expect(screen.getByTestId("rma-sales-return-problem")).toBeInTheDocument();
    expect(screen.getByText("Explain what your problem is")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-subject")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-description")).toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-reasonForApprovalRequest")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-approverName")).not.toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-quantity")).toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-requestReason")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-problemType")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-deliveryShipNumber")).not.toBeInTheDocument();
  });

  it("hides quantity on the serialized flow", () => {
    render(
      <RmaSalesReturnProblem
        send={send}
        isDisabled={false}
        machineState={buildMachineState({}, { isSerialized: true })}
      />
    );

    expect(screen.queryByTestId("rendered-field-quantity")).not.toBeInTheDocument();
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "UPDATE",
        section: "rmaProblem",
        data: expect.objectContaining({ quantity: "1" }),
      })
    );
  });

  it("hides the attachment field in case view mode", () => {
    render(
      <RmaSalesReturnProblem
        send={send}
        isDisabled={true}
        machineState={buildMachineState({ hideAttachmentSection: true })}
      />
    );

    expect(screen.queryByTestId("rendered-field-files")).not.toBeInTheDocument();
  });

  it("emits an UPDATE event for its own section", () => {
    render(
      <RmaSalesReturnProblem send={send} isDisabled={false} machineState={buildMachineState()} />
    );

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: "UPDATE", section: "rmaProblem" })
    );
  });

  describe("draft reopen", () => {
    it("waits for ProductInformation and RmaCaseType before hydrating from the draft", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaSalesReturnProblem
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={{
            subject: "Return unused unit",
            description: "Customer cancelled the job",
          }}
          draftLoadingStatus={{ rmaProductInformation: false, rmaCaseType: false }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(markSectionAsLoaded).not.toHaveBeenCalled();
      expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent("");
    });

    it("hydrates saved sales-return fields once RmaCaseType has finished loading", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaSalesReturnProblem
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={{
            subject: "Return unused unit",
            description: "Customer cancelled the job",
            approverName: "Jane Approver",
            reasonForApprovalRequest: "No longer needed",
          }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent(
          "Return unused unit"
        );
        expect(screen.getByTestId("rendered-field-description")).toHaveTextContent(
          "Customer cancelled the job"
        );
        expect(
          screen.queryByTestId("rendered-field-reasonForApprovalRequest")
        ).not.toBeInTheDocument();
        expect(screen.queryByTestId("rendered-field-approverName")).not.toBeInTheDocument();
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });

    it("drops legacy approval fields from the emitted sales return form state", async () => {
      const mapped = mapRmaSalesReturnDraftResponseToFormData({
        caseType: CASE_TYPES.RMA_SALES_RETURN,
        subject: "Return unused unit",
        description: "Customer cancelled the job",
        approvalExceptionReason: "No longer needed",
        reasonForApprovalRequest: "Old approval reason",
        approverName: "Jane Approver",
        quantity: 2,
      });

      render(
        <RmaSalesReturnProblem
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={mapped.rmaProblem}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={vi.fn()}
        />
      );

      await vi.waitFor(() => {
        const problemUpdates = send.mock.calls
          .map(([event]) => event)
          .filter((event) => event?.type === "UPDATE" && event.section === "rmaProblem");
        const emitted = problemUpdates.at(-1)?.data;

        expect(emitted.subject).toBe("Return unused unit");
        expect(emitted.description).toBe("Customer cancelled the job");
        expect(emitted).not.toHaveProperty("approvalExceptionReason");
        expect(emitted).not.toHaveProperty("reasonForApprovalRequest");
        expect(emitted).not.toHaveProperty("approverName");
      });
    });
  });
});
