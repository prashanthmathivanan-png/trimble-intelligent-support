import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import RmaProductInformation from "./RmaProductInformation";
import { getProductDetails } from "../../../services/ProductManagementServices/productService";
import { CASE_TYPES } from "../../../enums/caseTypes";

vi.mock("../../../services/ProductManagementServices/productService", () => ({
  getProductDetails: vi.fn(),
  getServicePartDetails: vi.fn(),
  getWarrantyDetails: vi.fn(),
}));

vi.mock("../../../services/ProductManagementServices/serialToPartService", () => ({
  getPartNumbers: vi.fn(),
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div>{children}</div>,
  ModusWcIcon: (props) => <span data-testid="modus-icon" data-name={props.name} />,
  ModusWcInputFeedback: ({ message, level }) => (
    <div data-testid="field-feedback" data-level={level}>
      {message}
    </div>
  ),
  ModusWcButton: ({ children, onClick }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  ModusWcModal: ({ children, isOpen }) => (isOpen ? <div>{children}</div> : null),
  ModusWcAutocomplete: ({ children, onKeyDown, onInput, name, value }) => (
    <div data-testid={`modus-autocomplete-${name || "field"}`}>
      <input
        data-testid={`autocomplete-input-${name || "field"}`}
        name={name}
        value={value || ""}
        onChange={(event) => onInput?.({ target: { name, value: event.target.value } })}
        onKeyDown={onKeyDown}
      />
      {children}
    </div>
  ),
  ModusWcTextInput: ({ onInput, onKeyDown, onEnterClick, name, value, children }) => (
    <div data-testid={`text-input-wrapper-${name || "field"}`}>
      <input
        data-testid={`text-input-${name || "field"}`}
        name={name}
        value={value || ""}
        onChange={(event) => onInput?.({ target: { name, value: event.target.value } })}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key === "Enter") {
            onEnterClick?.(event);
          }
        }}
      />
      {children}
    </div>
  ),
}));

describe("RmaProductInformation - non-serialized draft loading", () => {
  const mockSend = vi.fn();
  const mockMarkSectionAsLoaded = vi.fn();

  const machineState = {
    context: {
      formData: {
        rmaProductInformation: {
          serialNumber: "",
          partNumber: "",
          salesOrderNumber: "",
        },
      },
      sectionStatus: {
        rmaProductInformation: { isValid: false, isDisabled: false },
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        hasExpiredWarranty: false,
        caseTypes: [{ caseType: CASE_TYPES.RMA_REPAIR, requestReasons: ["Part Failure"] }],
        partDetails: {
          partNumber: "58002007",
          partName: "Tribrach",
          partDescription: "Accessory - Tribrach",
          isSerialized: false,
          serviceType: "Repair",
        },
        warranties: [],
      },
    });
  });

  const renderNonSerializedDraft = (overrides = {}) =>
    render(
      <RmaProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={machineState}
        caseType={CASE_TYPES.RMA_REPAIR}
        isDraft={true}
        draftData={{
          serialNumber: "",
          partNumber: "58002007",
          salesOrderNumber: "1213",
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={mockMarkSectionAsLoaded}
        shouldHighlight={false}
        {...overrides}
      />
    );

  it("looks the part up with the real RMA case type and restores the sales order", async () => {
    renderNonSerializedDraft();

    await waitFor(() => {
      expect(getProductDetails).toHaveBeenCalledWith("", "58002007", CASE_TYPES.RMA_REPAIR);
    });

    await waitFor(() => {
      expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("rmaProductInformation");
    });

    expect(screen.getByTestId("text-input-salesOrderNumber")).toHaveValue("1213");
  });

  it("marks rmaProductInformation loaded even when the section is not yet valid", async () => {
    renderNonSerializedDraft();

    await waitFor(() => {
      expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("rmaProductInformation");
    });

    expect(mockMarkSectionAsLoaded).not.toHaveBeenCalledWith("done");
  });

  it("does not look the part up again when rmaProductInformation later becomes valid", async () => {
    const { rerender } = renderNonSerializedDraft();

    await waitFor(() => {
      expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("rmaProductInformation");
    });

    rerender(
      <RmaProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={{
          ...machineState,
          context: {
            ...machineState.context,
            sectionStatus: {
              rmaProductInformation: { isValid: true, isDisabled: false },
            },
          },
        }}
        caseType={CASE_TYPES.RMA_REPAIR}
        isDraft={true}
        draftData={{
          serialNumber: "",
          partNumber: "58002007",
          salesOrderNumber: "1213",
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={mockMarkSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(getProductDetails).toHaveBeenCalledTimes(1);
  });
});
