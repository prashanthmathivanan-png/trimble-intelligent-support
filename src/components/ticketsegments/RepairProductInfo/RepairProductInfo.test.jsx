import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import RepairProductInfo from "./RepairProductInfo";

const mockState = vi.hoisted(() => ({
  setFieldValid: vi.fn(),
  setFieldInvalid: vi.fn(),
  setFieldMessage: vi.fn(),
  setFieldError: vi.fn(),
  setFieldInfo: vi.fn(),
  clearFieldMessage: vi.fn(),
  useSerialPartLookupResult: {
    loadingStates: { serialNumber: false, partNumber: false },
    partNumberOptions: [{ label: "PN-1", value: "PN-1" }],
    handleSerialSearch: vi.fn().mockResolvedValue([{ label: "PN-1", value: "PN-1" }]),
    handlePartSearch: vi.fn().mockResolvedValue({ partDetails: { partNumber: "PN-1" } }),
    setPartNumberOptions: vi.fn(),
  },
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: ({ field }) => (
    <div data-testid={`field-${field.id}`}>
      {(field.onInput || field.onInputChange) && (
        <button
          data-testid={`${field.id}-input`}
          onClick={() => {
            const typedEvent = {
              target: { name: field.id, value: `${field.id}-value` },
              detail: { target: { value: `${field.id}-value` } },
            };
            (field.onInputChange || field.onInput)(typedEvent);
          }}
        >
          input
        </button>
      )}
      {field.onEnterClick && (
        <button
          data-testid={`${field.id}-enter`}
          onClick={() =>
            field.onEnterClick({
              target: { value: field.items?.[0]?.value || `${field.id}-value` },
              detail: { value: field.items?.[0]?.value || `${field.id}-value` },
            })
          }
        >
          enter
        </button>
      )}
      {field.onItemSelect && (
        <button
          data-testid={`${field.id}-select`}
          onClick={() =>
            field.onItemSelect({
              target: { value: field.items?.[0]?.value || "PN-1" },
              detail: { value: field.items?.[0]?.value || "PN-1" },
            })
          }
        >
          select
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
  filterVisibleFields: (fields) => fields.filter((field) => field.showWhen !== false),
  applyMatrixBehaviors: (fields) => fields.map((field) => ({ ...field, showWhen: true })),
  updateFieldsById: (fields, handlersById = {}) =>
    fields.map((field) => {
      const clone = { ...field };
      if (handlersById[clone.id]) handlersById[clone.id](clone);
      return clone;
    }),
  generateFieldKey: (field) => field.id,
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: mockState.setFieldValid,
    setFieldInvalid: mockState.setFieldInvalid,
    setFieldMessage: mockState.setFieldMessage,
    setFieldError: mockState.setFieldError,
    setFieldInfo: mockState.setFieldInfo,
    clearFieldMessage: mockState.clearFieldMessage,
    requiredFieldIds: ["serialNumber", "partNumber"],
  }),
}));

vi.mock("../shared/productLookup/useSerialPartLookup", () => ({
  useSerialPartLookup: () => mockState.useSerialPartLookupResult,
}));

vi.mock("./data/RepairProductInfoFields", () => ({
  repairProductInfoGridFields: [
    { id: "serialNumber", section: "search", type: "text" },
    { id: "partNumber", section: "search", type: "autocomplete" },
    { id: "salesOrder", section: "details", type: "info" },
    { id: "contractType", section: "warranty", type: "info" },
  ],
  repairProductInfoSections: {
    search: { id: "search", title: "Search" },
    details: { id: "details", title: "Product Information" },
    warranty: { id: "warranty", title: "Warranty Information" },
  },
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ name }) => <div data-testid="section-header">{name}</div>,
}));

vi.mock("../ProductInformation/components/StatusBadges/StatusBadges", () => ({
  default: () => <div data-testid="status-badges" />,
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div>{children}</div>,
}));

const createMachineState = (repairProductInfo = {}) => ({
  context: {
    formData: {
      repairProductInfo: {
        serialNumber: "SN-OLD",
        partNumber: "SP-OLD",
        productName: "Service Product",
        isNewDefectiveServicePart: true,
        ...repairProductInfo,
      },
      isCaseData: false,
    },
    sectionStatus: { repairProductInfo: {} },
  },
});

const lastUpdateData = (send) => {
  const updates = send.mock.calls
    .map((call) => call[0])
    .filter((payload) => payload?.type === "UPDATE" && payload?.section === "repairProductInfo");
  return updates.at(-1)?.data;
};

const createDeferred = () => {
  let resolve;
  const promise = new Promise((resolver) => {
    resolve = resolver;
  });
  return { promise, resolve };
};

describe("RepairProductInfo stale service-part flag reset", () => {
  const markSectionAsLoaded = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockState.useSerialPartLookupResult = {
      loadingStates: { serialNumber: false, partNumber: false },
      partNumberOptions: [{ label: "PN-1", value: "PN-1" }],
      handleSerialSearch: vi.fn().mockResolvedValue([{ label: "PN-1", value: "PN-1" }]),
      handlePartSearch: vi.fn().mockResolvedValue({ partDetails: { partNumber: "PN-1" } }),
      setPartNumberOptions: vi.fn(),
    };
  });

  it("clears isNewDefectiveServicePart when serial number is edited", async () => {
    const send = vi.fn();

    render(
      <RepairProductInfo
        send={send}
        isDisabled={false}
        machineState={createMachineState()}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    send.mockClear();
    fireEvent.click(screen.getByTestId("serialNumber-input"));

    await waitFor(() => {
      expect(lastUpdateData(send)?.isNewDefectiveServicePart).toBe(false);
    });
  });

  it("clears isNewDefectiveServicePart when part number is edited", async () => {
    const send = vi.fn();

    render(
      <RepairProductInfo
        send={send}
        isDisabled={false}
        machineState={createMachineState()}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    send.mockClear();
    fireEvent.click(screen.getByTestId("partNumber-input"));

    await waitFor(() => {
      expect(lastUpdateData(send)?.isNewDefectiveServicePart).toBe(false);
    });
  });

  it("clears isNewDefectiveServicePart before serial enter search", async () => {
    const send = vi.fn();

    render(
      <RepairProductInfo
        send={send}
        isDisabled={false}
        machineState={createMachineState()}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    send.mockClear();
    fireEvent.click(screen.getByTestId("serialNumber-input"));
    fireEvent.click(screen.getByTestId("serialNumber-enter"));

    await waitFor(() => {
      expect(mockState.useSerialPartLookupResult.handleSerialSearch).toHaveBeenCalled();
      expect(lastUpdateData(send)?.isNewDefectiveServicePart).toBe(false);
    });
  });

  it("clears isNewDefectiveServicePart before part select search", async () => {
    const send = vi.fn();

    render(
      <RepairProductInfo
        send={send}
        isDisabled={false}
        machineState={createMachineState()}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    send.mockClear();
    fireEvent.click(screen.getByTestId("partNumber-select"));

    await waitFor(() => {
      expect(mockState.useSerialPartLookupResult.handlePartSearch).toHaveBeenCalled();
      expect(lastUpdateData(send)?.isNewDefectiveServicePart).toBe(false);
    });
  });

  it("hides sales order and warranty for non-serialized products after lookup", () => {
    const send = vi.fn();

    render(
      <RepairProductInfo
        send={send}
        isDisabled={false}
        machineState={createMachineState({
          serialNumber: "",
          partNumber: "PN-1",
          productName: "Non-serialized Product",
          isNewDefectiveServicePart: false,
        })}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    expect(screen.queryByTestId("field-salesOrder")).not.toBeInTheDocument();
    expect(screen.queryByTestId("field-contractType")).not.toBeInTheDocument();
  });

  it("shows sales order and warranty for serialized products after lookup", () => {
    const send = vi.fn();

    render(
      <RepairProductInfo
        send={send}
        isDisabled={false}
        machineState={createMachineState({
          serialNumber: "SN-123",
          partNumber: "PN-1",
          productName: "Serialized Product",
          isNewDefectiveServicePart: false,
        })}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    expect(screen.getByTestId("field-salesOrder")).toBeInTheDocument();
    expect(screen.getByTestId("field-contractType")).toBeInTheDocument();
  });

  it("keeps details and warranty hidden while part re-search is pending", async () => {
    const send = vi.fn();
    const deferredSearch = createDeferred();
    mockState.useSerialPartLookupResult.handlePartSearch = vi
      .fn()
      .mockReturnValue(deferredSearch.promise);

    render(
      <RepairProductInfo
        send={send}
        isDisabled={false}
        machineState={createMachineState()}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, repairProductInfo: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    fireEvent.click(screen.getByTestId("partNumber-select"));

    await waitFor(() => {
      expect(mockState.useSerialPartLookupResult.handlePartSearch).toHaveBeenCalled();
      expect(screen.queryByTestId("field-salesOrder")).not.toBeInTheDocument();
      expect(screen.queryByTestId("field-contractType")).not.toBeInTheDocument();
    });

    deferredSearch.resolve({ partDetails: { partNumber: "PN-1" } });
    await waitFor(() => {
      expect(mockState.useSerialPartLookupResult.handlePartSearch).toHaveBeenCalledTimes(1);
    });
  });
});
