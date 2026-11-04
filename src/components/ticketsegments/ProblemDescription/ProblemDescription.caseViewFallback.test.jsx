import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import ProblemDescription from "./ProblemDescription";

const mockSend = vi.fn();

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: () => null,
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div>{children}</div>,
}));

vi.mock("../../../services/ProductManagementServices/atlasService", () => ({
  getAtlasCases: vi.fn(),
}));

vi.mock("../../../services/ProductManagementServices/productService", () => ({
  getServiceBulletins: vi.fn(),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: vi.fn(),
    setFieldInvalid: vi.fn(),
    resetValidation: vi.fn(),
    setFieldWarning: vi.fn(),
    setFieldNormal: vi.fn(),
    setFieldInfo: vi.fn(),
    setFieldError: vi.fn(),
    setFieldMessage: vi.fn(),
    requiredFieldIds: [],
    clearFieldMessage: vi.fn(),
  }),
}));

vi.mock("./utils/ProblemDescriptionUtils", () => ({
  useProblemDescriptionForm: (_state, _setters, _machine, _send, fieldsWithBehaviors) => ({
    handlers: {
      handleInputChange: vi.fn(),
      handleRadioChange: vi.fn(),
      handleSymptomSelect: vi.fn(),
      handleFailureSelect: vi.fn(),
      handleDownloadAttachment: vi.fn(),
      handleRepairedProductPartNumberBlur: vi.fn(),
      handleOpenCaseReferenceModal: vi.fn(),
      handleCaseReferenceMultiSelect: vi.fn(),
      handleRemoveCaseReference: vi.fn(),
      handleServiceBulletinModalOpen: vi.fn(),
      handleServiceBulletinSelection: vi.fn(),
      handleServiceBulletinTableChange: vi.fn(),
    },
    fields: fieldsWithBehaviors,
  }),
}));

vi.mock("../../../utils/FormUtils/form-utils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    renderField: () => null,
  };
});

describe("ProblemDescription - case view fallback sections", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const buildMachineState = (problemDescriptionOverrides = {}) => ({
    context: {
      formData: {
        isCaseData: true,
        productInformation: {
          serialNumber: "SN-1",
          partNumber: "PN-1",
          requestReasons: [],
        },
        problemDescription: {
          requestReason: "",
          warrantyException: "--",
          hideAttachmentSection: true,
          ...problemDescriptionOverrides,
        },
      },
      sectionStatus: {
        problemDescription: { isDisabled: true },
        productInformation: { isValid: true },
      },
    },
  });

  it("shows explanation section when request reason and warranty exception are missing", () => {
    render(
      <ProblemDescription
        send={mockSend}
        isDisabled={true}
        machineState={buildMachineState()}
        shouldHighlight={false}
      />
    );

    expect(screen.getByText("Explain what your problem is")).toBeInTheDocument();
  });

  it("shows repair section in fallback when atlas case data is provided", () => {
    render(
      <ProblemDescription
        send={mockSend}
        isDisabled={true}
        machineState={buildMachineState({ atlasCaseNumber: "ATLAS-42" })}
        shouldHighlight={false}
      />
    );

    expect(screen.getByText("Have you completed a repair in Atlas?")).toBeInTheDocument();
  });

  it("shows previous repair history section in fallback when previous repair data is provided", () => {
    render(
      <ProblemDescription
        send={mockSend}
        isDisabled={true}
        machineState={buildMachineState({
          datePreviousRepair: "2024-06-01",
          previousAtlasNumber: "ATLAS-PREV-9",
        })}
        shouldHighlight={false}
      />
    );

    expect(screen.getByText("Previous Repair History")).toBeInTheDocument();
  });

  it("shows explanation section in case view when request reason is set", () => {
    render(
      <ProblemDescription
        send={mockSend}
        isDisabled={true}
        machineState={buildMachineState({ requestReason: "Part Failure" })}
        shouldHighlight={false}
      />
    );

    expect(screen.getByText("Explain what your problem is")).toBeInTheDocument();
  });

  it("does not show explanation section when not case view and reason is missing", () => {
    render(
      <ProblemDescription
        send={mockSend}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              isCaseData: false,
              productInformation: { requestReasons: ["Part Failure"] },
              problemDescription: { requestReason: "", warrantyException: "--" },
            },
            sectionStatus: {
              problemDescription: { isDisabled: false },
              productInformation: { isValid: true },
            },
          },
        }}
        shouldHighlight={false}
      />
    );

    expect(screen.queryByText("Explain what your problem is")).not.toBeInTheDocument();
  });
});
