import { render, screen } from "@testing-library/react";
import RmaMisshipmentProblem from "./RmaMisshipmentProblem";
import { CASE_TYPES } from "../../../enums/caseTypes";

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
    requiredFieldIds: [],
  }),
}));

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

describe("RmaMisshipmentProblem", () => {
  const send = vi.fn();

  const buildMachineState = (
    rmaProblem = {},
    rmaProductInformation = {},
    rmaCaseType = {},
    extras = {}
  ) => ({
    context: {
      formData: {
        isCaseData: extras.isCaseData ?? false,
        rmaProductInformation: {
          resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          ...rmaProductInformation,
        },
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT, ...rmaCaseType },
        rmaProblem,
      },
      sectionStatus: { rmaProblem: { isDisabled: false } },
    },
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Problem Type and hides details until a type is selected", () => {
    render(
      <RmaMisshipmentProblem send={send} isDisabled={false} machineState={buildMachineState()} />
    );

    expect(screen.getByTestId("rma-misshipment-problem")).toBeInTheDocument();
    expect(screen.getByText("What type of issue are we looking at?")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-problemType")).toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-requestReason")).not.toBeInTheDocument();
    expect(screen.queryByText("Explain what your problem is")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-subject")).not.toBeInTheDocument();
  });

  it("shows misshipment details after an applicable problem type is selected", () => {
    render(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { problemType: "Damaged Shipment" },
          { isSerialized: true }
        )}
      />
    );

    expect(screen.getByText("Explain what your problem is")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-subject")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-description")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-deliveryShipNumber")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-files")).toHaveAttribute("data-required", "true");
    expect(screen.queryByTestId("rendered-field-requestReason")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-symptom")).not.toBeInTheDocument();
  });

  it("does not treat wrong serial number as a valid problem type on the non-serialized flow", () => {
    render(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={false}
        machineState={buildMachineState(
          { problemType: 'Misshipment "Wrong Serial#"' },
          { isSerialized: false }
        )}
      />
    );

    expect(mockSetFieldInvalid).toHaveBeenCalledWith("problemType");
    expect(screen.queryByTestId("rendered-field-subject")).not.toBeInTheDocument();
  });

  it("hides the attachment field in case view mode", () => {
    render(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={true}
        machineState={buildMachineState({
          problemType: "Damaged Shipment",
          hideAttachmentSection: true,
        })}
      />
    );

    expect(screen.queryByTestId("rendered-field-files")).not.toBeInTheDocument();
  });

  it("shows default problem fields in case view when problem type is missing", () => {
    render(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={true}
        machineState={buildMachineState(
          {
            problemType: "",
            subject: "Test RMA Misshipment Case",
            description: "Test Description for RMA Misshipment Case from Salesforce",
            hideAttachmentSection: true,
          },
          { isSerialized: true },
          {},
          { isCaseData: true }
        )}
      />
    );

    expect(screen.getByText("Explain what your problem is")).toBeInTheDocument();
    expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent(
      "Test RMA Misshipment Case"
    );
    expect(screen.getByTestId("rendered-field-description")).toHaveTextContent(
      "Test Description for RMA Misshipment Case from Salesforce"
    );
    expect(screen.getByTestId("rendered-field-deliveryShipNumber")).toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-files")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rendered-field-quantity")).not.toBeInTheDocument();
  });

  it("shows quantity in case view when problem type is missing but quantity is on the case", () => {
    render(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={true}
        machineState={buildMachineState(
          {
            problemType: "",
            subject: "Test RMA Misshipment Case",
            description: "Short shipped items",
            quantity: "4",
            hideAttachmentSection: true,
          },
          { isSerialized: false },
          {},
          { isCaseData: true }
        )}
      />
    );

    expect(screen.getByTestId("rendered-field-quantity")).toHaveTextContent("4");
  });

  it("shows the loaded problem type when case view has no problem type catalog", () => {
    render(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={true}
        machineState={buildMachineState({ problemType: "Damaged Shipment" })}
      />
    );

    expect(screen.getByTestId("rendered-field-problemType")).toHaveTextContent("Damaged Shipment");
  });

  it("clears leftover local problem fields when the machine problem slice is wiped", async () => {
    const { rerender } = render(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          problemType: "Damaged Shipment",
          subject: "Keep?",
          description: "Old description",
        })}
      />
    );

    expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent("Keep?");

    send.mockClear();

    rerender(
      <RmaMisshipmentProblem
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          problemType: "",
          subject: "",
          description: "",
          files: [],
        })}
      />
    );

    await vi.waitFor(() => {
      expect(screen.queryByTestId("rendered-field-subject")).not.toBeInTheDocument();
    });

    expect(send).not.toHaveBeenCalledWith(
      expect.objectContaining({
        section: "rmaProblem",
        data: expect.objectContaining({ subject: "Keep?" }),
      })
    );
  });

  it("emits an UPDATE event for its own section", () => {
    render(
      <RmaMisshipmentProblem send={send} isDisabled={false} machineState={buildMachineState()} />
    );

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: "UPDATE", section: "rmaProblem" })
    );
  });

  describe("draft reopen", () => {
    it("waits for ProductInformation and RmaCaseType before hydrating from the draft", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaMisshipmentProblem
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={{ problemType: "Damaged Shipment", subject: "Subject" }}
          draftLoadingStatus={{ rmaProductInformation: false, rmaCaseType: false }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(markSectionAsLoaded).not.toHaveBeenCalled();
      expect(screen.getByTestId("rendered-field-problemType")).toHaveTextContent("");
      expect(screen.queryByTestId("rendered-field-subject")).not.toBeInTheDocument();
    });

    it("hydrates saved misshipment fields once RmaCaseType has finished loading", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaMisshipmentProblem
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={{
            problemType: "Damaged Shipment",
            subject: "Torn packaging",
            description: "Box arrived damaged",
            deliveryShipNumber: "SHIP-9",
          }}
          draftLoadingStatus={{ rmaProductInformation: true, rmaCaseType: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(screen.getByTestId("rendered-field-problemType")).toHaveTextContent(
          "Damaged Shipment"
        );
        expect(screen.getByTestId("rendered-field-subject")).toHaveTextContent("Torn packaging");
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaProblem");
      });
    });
  });
});
