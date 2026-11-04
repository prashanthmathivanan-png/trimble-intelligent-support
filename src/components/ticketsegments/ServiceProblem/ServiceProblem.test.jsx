import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor, screen, fireEvent, act } from "@testing-library/react";
import ServiceProblem from "./ServiceProblem";

const mockState = vi.hoisted(() => ({
  setFieldValid: vi.fn(),
  setFieldInvalid: vi.fn(),
  setFieldMessage: vi.fn(),
  setFieldError: vi.fn(),
  setFieldInfo: vi.fn(),
  setFieldWarning: vi.fn(),
  setFieldNormal: vi.fn(),
  clearFieldMessage: vi.fn(),
  useSerialPartLookupResult: {
    loadingStates: { serialNumber: false, partNumber: false },
    partNumberOptions: [],
    handleSerialSearch: vi.fn(),
    handlePartSearch: vi.fn(),
    setPartNumberOptions: vi.fn(),
  },
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: ({ field }) => (
    <div data-testid={`field-${field.id}`}>
      {field.onInput && (
        <>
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
          <button
            data-testid={`${field.id}-clear`}
            onClick={() =>
              field.onInput({
                target: { name: field.id, value: "" },
                detail: { value: "" },
              })
            }
          >
            clear
          </button>
        </>
      )}
      {field.onInputChange && (
        <>
          <button
            data-testid={`${field.id}-change`}
            onClick={() =>
              field.onInputChange({
                target: { name: field.id, value: "Power" },
                detail: { target: { value: "Power" } },
              })
            }
          >
            change
          </button>
          <button
            data-testid={`${field.id}-change-empty`}
            onClick={() =>
              field.onInputChange({
                target: { name: field.id, value: "" },
                detail: { target: { value: "" } },
              })
            }
          >
            change-empty
          </button>
        </>
      )}
      {field.onEnterClick && (
        <button
          data-testid={`${field.id}-enter`}
          onClick={() =>
            field.onEnterClick({
              target: {
                value:
                  field.id === "partNumber"
                    ? ""
                    : field.items?.[0]?.value || `${field.id}-selected`,
              },
              detail: {
                value:
                  field.id === "partNumber"
                    ? ""
                    : field.items?.[0]?.value || `${field.id}-selected`,
              },
            })
          }
        >
          enter
        </button>
      )}
      {field.onIconClick && (
        <button data-testid={`${field.id}-icon`} onClick={() => field.onIconClick()}>
          icon
        </button>
      )}
      {field.onItemSelect && (
        <button
          data-testid={`${field.id}-select`}
          onClick={() =>
            field.onItemSelect({
              detail: { value: field.items?.[0]?.value || "PN-SEL" },
              target: { value: field.items?.[0]?.value || "PN-SEL" },
            })
          }
        >
          select
        </button>
      )}
      {field.onRemoveChip && (
        <button data-testid={`${field.id}-remove`} onClick={() => field.onRemoveChip("remove-id")}>
          remove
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
  generateFieldKey: (field, _fieldIdToTrack, _counter) => field.id,
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: mockState.setFieldValid,
    setFieldInvalid: mockState.setFieldInvalid,
    setFieldMessage: mockState.setFieldMessage,
    setFieldError: mockState.setFieldError,
    setFieldInfo: mockState.setFieldInfo,
    setFieldWarning: mockState.setFieldWarning,
    setFieldNormal: mockState.setFieldNormal,
    clearFieldMessage: mockState.clearFieldMessage,
    requiredFieldIds: ["serialNumber", "partNumber", "subject", "description", "stepsToVerify"],
  }),
}));

vi.mock("../shared/productLookup/useSerialPartLookup", () => ({
  useSerialPartLookup: () => mockState.useSerialPartLookupResult,
}));

vi.mock("../shared/attachments/attachmentStateUtils", () => ({
  createAttachmentChangeHandler: () => vi.fn(),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ name }) => <div data-testid="section-header">{name}</div>,
}));

describe("ServiceProblem", () => {
  const send = vi.fn();
  const markSectionAsLoaded = vi.fn();
  const gridFields = [
    { id: "subject", section: "problem", type: "text" },
    { id: "description", section: "problem", type: "textarea" },
    { id: "stepsToVerify", section: "problem", type: "textarea" },
    { id: "serialNumber", section: "identifiers", type: "text" },
    { id: "partNumber", section: "identifiers", type: "select" },
    { id: "caseReferenceNumber", section: "identifiers", type: "chips" },
    { id: "files", section: "attachments", type: "dropzone" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockState.useSerialPartLookupResult = {
      loadingStates: { serialNumber: false, partNumber: false },
      partNumberOptions: [],
      handleSerialSearch: vi.fn(),
      handlePartSearch: vi.fn(),
      setPartNumberOptions: vi.fn(),
    };
  });

  it("hydrates draft and marks only serviceProblem as loaded", async () => {
    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{ context: { formData: {}, sectionStatus: { serviceProblem: {} } } }}
        isDraft={true}
        draftData={{ subject: "Draft subject", description: "Draft description" }}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    await waitFor(() => {
      expect(markSectionAsLoaded).toHaveBeenCalledWith("serviceProblem");
    });

    expect(markSectionAsLoaded).not.toHaveBeenCalledWith("done");
  });

  it("replays serial and part lookups when reopening a draft with identifiers", async () => {
    mockState.useSerialPartLookupResult.handleSerialSearch.mockResolvedValue([
      { label: "PN-DR-1", value: "PN-DR-1" },
    ]);
    mockState.useSerialPartLookupResult.handlePartSearch.mockResolvedValue({
      partDetails: { partNumber: "PN-DR-1" },
    });

    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{ context: { formData: {}, sectionStatus: { serviceProblem: {} } } }}
        isDraft={true}
        draftData={{
          draftId: "DRAFT01",
          updatedAt: "2026-08-21T13:00:00.000Z",
          subject: "Draft subject",
          serialNumber: "SN-DR-1",
          partNumber: "PN-DR-1",
        }}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    await waitFor(() => {
      expect(mockState.useSerialPartLookupResult.handleSerialSearch).toHaveBeenCalledWith(
        "SN-DR-1"
      );
    });

    expect(mockState.useSerialPartLookupResult.handlePartSearch).toHaveBeenCalledWith(
      "SN-DR-1",
      "PN-DR-1"
    );
  });

  it("does not hydrate when draft loading is already done", async () => {
    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{ context: { formData: {}, sectionStatus: { serviceProblem: {} } } }}
        isDraft={true}
        draftData={{ subject: "Draft subject" }}
        draftLoadingStatus={{ done: true, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    await waitFor(() => {
      expect(markSectionAsLoaded).not.toHaveBeenCalled();
    });
  });

  it("shows validation errors for empty serial and part lookups", async () => {
    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{ context: { formData: {}, sectionStatus: { serviceProblem: {} } } }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={true}
        gridFields={gridFields}
      />
    );

    fireEvent.click(screen.getByTestId("serialNumber-enter"));
    fireEvent.click(screen.getByTestId("partNumber-enter"));

    await waitFor(() => {
      expect(mockState.setFieldError).toHaveBeenCalledWith(
        "serialNumber",
        "Please enter a serial number"
      );
    });
    expect(mockState.setFieldError).toHaveBeenCalledWith(
      "partNumber",
      "Please select a valid part number"
    );
  });

  it("uses selection-only part lookup when serial number is present", async () => {
    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{ context: { formData: {}, sectionStatus: { serviceProblem: {} } } }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    expect(screen.getByTestId("partNumber-enter")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId("serialNumber-change"));
    });

    await waitFor(() => {
      expect(screen.queryByTestId("partNumber-enter")).not.toBeInTheDocument();
    });

    expect(screen.getByTestId("partNumber-select")).toBeInTheDocument();
  });

  it("auto-selects single part from serial search and triggers part details lookup", async () => {
    mockState.useSerialPartLookupResult.handleSerialSearch.mockResolvedValue([
      { label: "PN-1", value: "PN-1" },
    ]);
    mockState.useSerialPartLookupResult.handlePartSearch.mockResolvedValue({ partName: "Part 1" });

    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              serviceProblem: { serialNumber: "SN-123", partNumber: "" },
            },
            sectionStatus: { serviceProblem: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId("serialNumber-enter"));
    });

    await waitFor(() => {
      expect(mockState.useSerialPartLookupResult.handleSerialSearch).toHaveBeenCalledWith("SN-123");
    });
    expect(mockState.useSerialPartLookupResult.handlePartSearch).toHaveBeenCalledWith(
      "SN-123",
      "PN-1"
    );
  });

  it("opens case reference modal, handles multiselect, and removes selected reference", async () => {
    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              serviceProblem: {
                caseReferenceNumber: [
                  { id: "keep", caseReference: "KEEP-1" },
                  { id: "remove-id", caseReference: "REMOVE-1" },
                ],
              },
            },
            sectionStatus: { serviceProblem: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    fireEvent.click(screen.getByTestId("caseReferenceNumber-icon"));
    const openModalCall = send.mock.calls.find(
      ([payload]) => payload?.type === "OPEN_MODAL" && payload?.modal === "caseReference"
    );
    expect(openModalCall).toBeTruthy();

    const onMultiSelect = openModalCall[0].modalHandlers.onMultiSelect;
    await act(async () => {
      onMultiSelect([{ id: "new-1", caseReference: "NEW-1" }], new Set(["remove-id"]));
    });
    expect(send).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
    expect(mockState.setFieldValid).toHaveBeenCalledWith("caseReferenceNumber");

    fireEvent.click(screen.getByTestId("caseReferenceNumber-remove"));
  });

  it("hides attachment field in case view mode", async () => {
    render(
      <ServiceProblem
        send={send}
        isDisabled={true}
        machineState={{
          context: {
            formData: { isCaseData: true, serviceProblem: {} },
            sectionStatus: { serviceProblem: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    await waitFor(() => {
      expect(screen.queryByTestId("field-files")).not.toBeInTheDocument();
    });
  });

  it("marks part invalid when part is cleared while serial is present", async () => {
    render(
      <ServiceProblem
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              serviceProblem: {
                serialNumber: "SN-123",
                partNumber: "PN-123",
              },
            },
            sectionStatus: { serviceProblem: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
        gridFields={gridFields}
      />
    );

    fireEvent.click(screen.getByTestId("partNumber-clear"));

    await waitFor(() => {
      expect(mockState.setFieldInvalid).toHaveBeenCalledWith("partNumber");
    });
  });
});
