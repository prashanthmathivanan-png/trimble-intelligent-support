import { render, screen, waitFor } from "@testing-library/react";
import Problem from "./Problem";

const mockValidation = vi.hoisted(() => ({
  setFieldValid: vi.fn(),
  setFieldInvalid: vi.fn(),
  setFieldMessage: vi.fn(),
  setFieldWarning: vi.fn(),
  setFieldNormal: vi.fn(),
  clearFieldMessage: vi.fn(),
  requiredFieldIds: ["subject", "description"],
  validationState: {},
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "",
    getFieldClassName: () => "",
    columnLayoutStyle: {},
  }),
  renderField: ({ field }) => <div data-testid={`field-${field.id}`}>{field.label}</div>,
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  applyMatrixBehaviors: (fields) => fields,
  filterVisibleFields: (fields) => fields,
  generateFieldKey: (field, _fieldIdToTrack, _counter) => field.id,
}));

vi.mock("./utils/ProblemUtils", () => ({
  useProblemForm: (_componentState, _setters, _machineState, _send, fieldsWithBehaviors) => ({
    handlers: {
      handleDraftSerialNumberBlur: vi.fn(),
      handleDraftSerialFieldBlur: vi.fn(),
    },
    fields: fieldsWithBehaviors,
  }),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: mockValidation.setFieldValid,
    setFieldInvalid: mockValidation.setFieldInvalid,
    setFieldMessage: mockValidation.setFieldMessage,
    setFieldWarning: mockValidation.setFieldWarning,
    setFieldNormal: mockValidation.setFieldNormal,
    clearFieldMessage: mockValidation.clearFieldMessage,
    requiredFieldIds: mockValidation.requiredFieldIds,
    validationState: mockValidation.validationState,
  }),
}));

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ name }) => <div data-testid="section-header">{name}</div>,
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div>{children}</div>,
}));

describe("Problem", () => {
  const machineState = {
    context: {
      formData: {
        basicInformation: {},
        problem: {},
      },
    },
  };

  const baseProps = {
    send: vi.fn(),
    isDisabled: false,
    machineState,
    isDraft: false,
    draftData: null,
    draftLoadingStatus: {},
    markSectionAsLoaded: vi.fn(),
    shouldHighlight: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockValidation.requiredFieldIds = ["subject", "description"];
    mockValidation.validationState = {};
  });

  it("renders section header and problem fields", () => {
    render(<Problem {...baseProps} />);

    expect(screen.getByTestId("section-header")).toHaveTextContent("Problem");
    expect(screen.getByTestId("field-subject")).toBeInTheDocument();
    expect(screen.getByTestId("field-description")).toBeInTheDocument();
  });

  it("sends UPDATE events for the problem section", async () => {
    render(<Problem {...baseProps} />);

    await waitFor(() => {
      expect(baseProps.send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "UPDATE",
          section: "problem",
        })
      );
    });
  });

  it("loads draft values when basicInformation draft is loaded", async () => {
    const send = vi.fn();
    render(
      <Problem
        {...baseProps}
        send={send}
        isDraft={true}
        draftData={{ subject: "Issue", description: "More details", attachments: [] }}
        draftLoadingStatus={{ done: false, problem: false, basicInformation: true }}
      />
    );

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "UPDATE",
          section: "problem",
          data: expect.objectContaining({
            subject: "Issue",
            description: "More details",
          }),
        })
      );
    });
  });

  it("marks partNumber invalid when it is required and empty", async () => {
    mockValidation.requiredFieldIds = ["subject", "description", "partNumber"];

    render(
      <Problem
        {...baseProps}
        machineState={{
          context: {
            formData: {
              basicInformation: {},
              problem: { serialNumber: "SN-123", partNumber: "" },
            },
          },
        }}
      />
    );

    await waitFor(() => {
      expect(mockValidation.setFieldInvalid).toHaveBeenCalledWith("partNumber");
    });
    expect(mockValidation.clearFieldMessage).not.toHaveBeenCalledWith("partNumber");
  });

  it("shows partNumber error when required, empty, and shouldHighlight is true", async () => {
    mockValidation.requiredFieldIds = ["subject", "description", "partNumber"];

    render(
      <Problem
        {...baseProps}
        shouldHighlight={true}
        machineState={{
          context: {
            formData: {
              basicInformation: {},
              problem: { serialNumber: "SN-123", partNumber: "" },
            },
          },
        }}
      />
    );

    await waitFor(() => {
      expect(mockValidation.setFieldMessage).toHaveBeenCalledWith("partNumber", "", "error");
    });
    expect(mockValidation.clearFieldMessage).not.toHaveBeenCalledWith("partNumber");
  });

  it("clears partNumber message when partNumber is not required and there is no serial-without-part gap", async () => {
    render(
      <Problem
        {...baseProps}
        machineState={{
          context: {
            formData: {
              basicInformation: {},
              problem: { serialNumber: "SN-123", partNumber: "PN-1" },
            },
          },
        }}
      />
    );

    await waitFor(() => {
      expect(mockValidation.clearFieldMessage).toHaveBeenCalledWith("partNumber");
    });
  });

  it("does not clear partNumber message when serialNumber is present and partNumber is empty", async () => {
    render(
      <Problem
        {...baseProps}
        machineState={{
          context: {
            formData: {
              basicInformation: {},
              problem: { serialNumber: "SN-123", partNumber: "" },
            },
          },
        }}
      />
    );

    await waitFor(() => {
      expect(baseProps.send).toHaveBeenCalled();
    });
    expect(mockValidation.clearFieldMessage).not.toHaveBeenCalledWith("partNumber");
    expect(mockValidation.setFieldInvalid).not.toHaveBeenCalledWith("partNumber");
  });
});
