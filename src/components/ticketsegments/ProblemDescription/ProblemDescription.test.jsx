import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import ProblemDescription from "./ProblemDescription";
import { getAtlasCases } from "../../../services/ProductManagementServices/atlasService";
import { CASE_TYPES } from "../../../enums/caseTypes";

const mockHandleSymptomSelect = vi.fn();
const mockHandleFailureSelect = vi.fn();

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: () => null,
  useFormGrid: () => ({
    rows: [],
    getGridRowClassName: () => "",
    getFieldClassName: () => "",
    columnLayoutStyle: {},
  }),
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: (fields) => fields,
  applyMatrixBehaviors: () => [],
}));

vi.mock("./utils/ProblemDescriptionUtils", () => ({
  useProblemDescriptionForm: () => ({
    handlers: {
      handleInputChange: vi.fn(),
      handleRadioChange: vi.fn(),
      handleSymptomSelect: mockHandleSymptomSelect,
      handleFailureSelect: mockHandleFailureSelect,
      handleDownloadAttachment: vi.fn(),
      handleRepairedProductPartNumberBlur: vi.fn(),
      handleOpenCaseReferenceModal: vi.fn(),
      handleCaseReferenceMultiSelect: vi.fn(),
      handleRemoveCaseReference: vi.fn(),
      handleServiceBulletinModalOpen: vi.fn(),
      handleServiceBulletinSelection: vi.fn(),
      handleServiceBulletinTableChange: vi.fn(),
    },
    fields: [],
  }),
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

describe("ProblemDescription - draft symptom/failure hydration", () => {
  const mockSend = vi.fn();
  const markSectionAsLoaded = vi.fn();

  const machineState = {
    context: {
      formData: {
        productInformation: {
          serialNumber: "SN-123",
          partNumber: "PN-123",
          symptoms: ["SYM-1"],
          requestReasons: ["PART FAILURE"],
        },
        problemDescription: {},
        isCaseData: false,
      },
      sectionStatus: {
        problemDescription: { isDisabled: false },
        productInformation: { isValid: false },
      },
      claimType: "Dealer Warranty Claim",
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockHandleSymptomSelect.mockResolvedValue([
      { label: "", value: "" },
      { label: "FAIL-1", value: "FAIL-1" },
    ]);
    mockHandleFailureSelect.mockResolvedValue(undefined);
  });

  it("selects saved failure in the same draft hydration pass after symptom options resolve", async () => {
    render(
      <ProblemDescription
        send={mockSend}
        isDisabled={false}
        machineState={machineState}
        isDraft={true}
        draftData={{
          symptom: "SYM-1",
          failure: "FAIL-1",
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockHandleSymptomSelect).toHaveBeenCalledWith({
        detail: { target: { value: "SYM-1" } },
      });
    });

    await waitFor(() => {
      expect(mockHandleFailureSelect).toHaveBeenCalledWith({
        detail: { target: { value: "FAIL-1" } },
      });
    });

    expect(markSectionAsLoaded).toHaveBeenCalledWith("problemDescription");
    expect(markSectionAsLoaded).toHaveBeenCalledWith("done");
  });
});

describe("ProblemDescription - Atlas case lookup", () => {
  const mockSend = vi.fn();

  const machineState = {
    context: {
      formData: {
        productInformation: {
          serialNumber: "SN-123",
          partNumber: "PN-123",
          requestReasons: ["PART FAILURE"],
        },
        problemDescription: {},
        isCaseData: false,
      },
      sectionStatus: {
        problemDescription: { isDisabled: false },
      },
      claimType: CASE_TYPES.DEALER_WARRANTY_CLAIM,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    getAtlasCases.mockResolvedValue({ data: [] });
  });

  it("requests Atlas cases as a Dealer Warranty Claim", async () => {
    render(
      <ProblemDescription
        send={mockSend}
        isDisabled={false}
        machineState={machineState}
        isDraft={false}
        draftData={{}}
        draftLoadingStatus={{}}
        markSectionAsLoaded={vi.fn()}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(getAtlasCases).toHaveBeenCalledWith(
        "SN-123",
        "PN-123",
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        "",
        80,
        1,
        CASE_TYPES.DEALER_WARRANTY_CLAIM
      );
    });
  });
});
