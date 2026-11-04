import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor, screen, fireEvent, act } from "@testing-library/react";
import RepairProblem from "./RepairProblem";
import failureService from "../../../services/ProductManagementServices/failureService";
import { getAtlasCases } from "../../../services/ProductManagementServices/atlasService";
import { CASE_TYPES } from "../../../enums/caseTypes";

const mockState = vi.hoisted(() => ({
  setFieldValid: vi.fn(),
  setFieldInvalid: vi.fn(),
  setFieldMessage: vi.fn(),
  setFieldError: vi.fn(),
  setFieldWarning: vi.fn(),
  setFieldNormal: vi.fn(),
  clearFieldMessage: vi.fn(),
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: ({ field }) => (
    <div data-testid={`field-${field.id}`}>
      {field.onInput && (
        <button
          data-testid={`${field.id}-input`}
          onClick={() =>
            field.onInput({
              target: { name: field.id, value: `${field.id}-value` },
              detail: { value: `${field.id}-value` },
            })
          }
        >
          input
        </button>
      )}
      {field.onInputChange && (
        <button
          data-testid={`${field.id}-change`}
          onClick={() =>
            field.onInputChange({
              target: { name: field.id, value: "Communication" },
              detail: { target: { value: "Communication" } },
            })
          }
        >
          change
        </button>
      )}
      {field.onItemSelect && (
        <button
          data-testid={`${field.id}-select`}
          onClick={() =>
            field.onItemSelect({
              detail: { value: field.items?.[0]?.value || "AT-1" },
              target: { value: field.items?.[0]?.value || "AT-1" },
            })
          }
        >
          select
        </button>
      )}
      {field.onFileSelect && (
        <button
          data-testid={`${field.id}-file`}
          onClick={() => field.onFileSelect([{ attachmentId: "A1", fileName: "a.txt" }])}
        >
          file
        </button>
      )}
    </div>
  ),
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "mock-row",
    getFieldClassName: () => "mock-field",
    columnLayoutStyle: {},
  }),
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: (fields) => fields,
  applyMatrixBehaviors: (fields) => fields,
  updateFieldsById: (fields, handlersById = {}) =>
    fields.map((field) => {
      const clone = { ...field };
      if (handlersById[clone.id]) handlersById[clone.id](clone);
      return clone;
    }),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: mockState.setFieldValid,
    setFieldInvalid: mockState.setFieldInvalid,
    setFieldMessage: mockState.setFieldMessage,
    setFieldError: mockState.setFieldError,
    setFieldWarning: mockState.setFieldWarning,
    setFieldNormal: mockState.setFieldNormal,
    clearFieldMessage: mockState.clearFieldMessage,
    requiredFieldIds: ["subject", "description", "stepsToVerify"],
  }),
}));

vi.mock("../shared/attachments/attachmentStateUtils", () => ({
  createAttachmentChangeHandler: () => vi.fn(),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ name }) => <div data-testid="section-header">{name}</div>,
}));

vi.mock("../../../services/ProductManagementServices/failureService", () => ({
  default: {
    getFailuresBySymptom: vi.fn(),
  },
}));

vi.mock("../../../services/ProductManagementServices/atlasService", () => ({
  getAtlasCases: vi.fn(),
}));

describe("RepairProblem", () => {
  const send = vi.fn();
  const markSectionAsLoaded = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    getAtlasCases.mockResolvedValue({ data: [{ atlasCaseNumber: "ATLAS-100" }] });
  });

  it("hydrates repair draft after repair product section is loaded", async () => {
    render(
      <RepairProblem
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { repairProductInfo: { partNumber: "109279" } },
            sectionStatus: { repairProblem: {} },
          },
        }}
        isDraft={true}
        draftData={{ subject: "Repair subject", symptom: "Communication" }}
        draftLoadingStatus={{ done: false, repairProductInfo: true, repairProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(markSectionAsLoaded).toHaveBeenCalledWith("repairProblem");
    });
  });

  it("loads failures by symptom and sets error when API fails", async () => {
    failureService.getFailuresBySymptom.mockRejectedValueOnce(new Error("failed"));

    render(
      <RepairProblem
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              repairProductInfo: { partNumber: "109279", symptoms: ["Communication"] },
            },
            sectionStatus: { repairProblem: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: true, repairProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId("symptom-change"));
    });

    expect(failureService.getFailuresBySymptom).toHaveBeenCalledWith("Communication", "109279");
    expect(mockState.setFieldError).toHaveBeenCalledWith(
      "symptom",
      "Unable to load failure options for the selected symptom. Please try again."
    );
  });

  it("fetches atlas case options for serial and part values", async () => {
    render(
      <RepairProblem
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { repairProductInfo: { serialNumber: "123456", partNumber: "109279" } },
            sectionStatus: { repairProblem: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: true, repairProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(getAtlasCases).toHaveBeenCalledWith(
        "123456",
        "109279",
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        "",
        80,
        1,
        CASE_TYPES.SERVICE_SUPPORT
      );
    });
  });

  it("hides attachment field in case view mode", async () => {
    render(
      <RepairProblem
        send={send}
        isDisabled={true}
        machineState={{
          context: {
            formData: { isCaseData: true, repairProductInfo: {}, repairProblem: {} },
            sectionStatus: { repairProblem: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: true, repairProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(screen.queryByTestId("field-files")).not.toBeInTheDocument();
    });
  });
});
