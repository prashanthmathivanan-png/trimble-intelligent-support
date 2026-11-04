import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import ProductInformation from "./ProductInformation";
import {
  getProductDetails,
  getServicePartDetails,
} from "../../../services/ProductManagementServices/productService";

vi.mock("../../../services/ProductManagementServices/productService", () => ({
  getProductDetails: vi.fn(),
  getServicePartDetails: vi.fn(),
  getWarrantyDetails: vi.fn(),
}));

vi.mock("../../../services/ProductManagementServices/serialToPartService", () => ({
  getPartNumbers: vi.fn(),
}));

vi.mock("../../../services/ProductManagementServices/productAutocompleteService", () => ({
  getSerialAutocomplete: vi.fn(),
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
  ModusWcAutocomplete: ({ children, onKeyDown, onInput, name, value, ref }) => (
    <div
      data-testid={`modus-autocomplete-${name || "field"}`}
      ref={(node) => {
        if (!ref) return;
        if (typeof ref === "function") {
          ref(node);
          return;
        }
        ref.current = node
          ? {
              ...node,
              value: value || "",
              openMenu: vi.fn().mockResolvedValue(undefined),
              closeMenu: vi.fn().mockResolvedValue(undefined),
              querySelector: (...args) => node.querySelector(...args),
              querySelectorAll: (...args) => node.querySelectorAll(...args),
              addEventListener: vi.fn(),
              removeEventListener: vi.fn(),
            }
          : null;
      }}
    >
      <input
        data-testid={`autocomplete-input-${name || "field"}`}
        name={name}
        value={value || ""}
        onChange={(event) =>
          onInput?.({
            target: { name, value: event.target.value },
          })
        }
        onKeyDown={onKeyDown}
      />
      {children}
    </div>
  ),
  ModusWcTextInput: ({ onInput, onKeyDown, onEnterClick, name, value, ref, children }) => (
    <div
      data-testid={`text-input-wrapper-${name || "field"}`}
      ref={(node) => {
        if (!ref) return;
        if (typeof ref === "function") {
          ref(node);
          return;
        }
        ref.current = node;
      }}
    >
      <input
        data-testid={`text-input-${name || "field"}`}
        name={name}
        value={value || ""}
        onChange={(event) =>
          onInput?.({
            target: { name, value: event.target.value },
          })
        }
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

describe("ProductInformation - part number validation errors", () => {
  const mockSend = vi.fn();

  const machineState = {
    context: {
      formData: {
        productInformation: {
          serialNumber: "",
          partNumber: "",
          salesOrderNumber: "",
        },
      },
      sectionStatus: {
        productInformation: { isValid: false, isDisabled: false },
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("keeps the default part number validation message visible after loading completes", async () => {
    const validationError = new Error("One or more validation errors occurred.");
    validationError.statusCode = 400;
    validationError.errorData = {
      error: {
        message: "One or more validation errors occurred.",
        details: [
          {
            field: "PartNumber",
            message: "Part number must not exceed 50 characters",
          },
        ],
      },
    };
    vi.mocked(getProductDetails).mockRejectedValue(validationError);

    render(
      <ProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={machineState}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{}}
        markSectionAsLoaded={vi.fn()}
        shouldHighlight={false}
      />
    );

    const partNumberInput = screen.getByTestId("autocomplete-input-partNumber");

    await act(async () => {
      fireEvent.change(partNumberInput, {
        target: { value: "TOO-LONG-PART-NUMBER-VALUE" },
      });
    });

    await act(async () => {
      fireEvent.keyDown(screen.getByTestId("autocomplete-input-partNumber"), {
        key: "Enter",
      });
    });

    await waitFor(() => {
      expect(getProductDetails).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByTestId("field-feedback")).toHaveTextContent(
        "The part number may exceed character limits or no matching record was found."
      );
    });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByTestId("field-feedback")).toHaveTextContent(
      "The part number may exceed character limits or no matching record was found."
    );
    expect(screen.getByTestId("field-feedback")).toHaveAttribute("data-level", "error");
  });
});

describe("ProductInformation - draft loading with unmatched part number", () => {
  const mockSend = vi.fn();
  const mockMarkSectionAsLoaded = vi.fn();

  const machineStateWithOptions = {
    context: {
      formData: {
        productInformation: {
          serialNumber: "SN-123",
          partNumber: "",
          salesOrderNumber: "",
          partNumberOptions: [{ value: "PN-123" }, { value: "PN-456" }],
        },
      },
      sectionStatus: {
        productInformation: { isValid: false, isDisabled: false },
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows stale part message and marks section loaded when draft part is not in available options", async () => {
    render(
      <ProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={machineStateWithOptions}
        isDraft={true}
        draftData={{
          serialNumber: "SN-123",
          partNumber: "STALE-PART",
          salesOrderNumber: "",
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={mockMarkSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("field-feedback")).toHaveTextContent(
        'Saved part "STALE-PART" is no longer available'
      );
    });

    expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("productInformation");
    expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("done");
  });

  it("does not call getProductDetails for an unmatched draft part", async () => {
    render(
      <ProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={machineStateWithOptions}
        isDraft={true}
        draftData={{
          serialNumber: "SN-123",
          partNumber: "UNKNOWN-PART",
          salesOrderNumber: "",
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={mockMarkSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("done");
    });

    expect(getProductDetails).not.toHaveBeenCalled();
  });

  it("retries automatic draft part lookup after transient failure without user interaction", async () => {
    const transientError = new Error("temporary outage");
    transientError.statusCode = 503;

    vi.mocked(getProductDetails)
      .mockRejectedValueOnce(transientError)
      .mockResolvedValueOnce({
        data: {
          isEligibleForCaseCreation: true,
          hasExpiredWarranty: false,
          partDetails: { partNumber: "PN-123" },
          warranties: [],
        },
      });

    render(
      <ProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={machineStateWithOptions}
        isDraft={true}
        draftData={{
          serialNumber: "SN-123",
          partNumber: "PN-123",
          salesOrderNumber: "",
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={mockMarkSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(getProductDetails).toHaveBeenCalledTimes(2);
    });
  });

  it("shows service-part 400 errors and marks an un-serialized draft section loaded", async () => {
    const servicePartError = new Error("Service part is not valid for this workflow.");
    servicePartError.statusCode = 400;
    vi.mocked(getServicePartDetails).mockRejectedValue(servicePartError);

    render(
      <ProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={machineStateWithOptions}
        isDraft={true}
        draftData={{
          serialNumber: "",
          partNumber: "SP-INVALID",
          salesOrderNumber: "",
          isNewDefectiveServicePart: true,
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={mockMarkSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("field-feedback")).toHaveTextContent(
        "Service part is not valid for this workflow."
      );
    });

    expect(screen.getByTestId("field-feedback")).toHaveAttribute("data-level", "error");
    expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("productInformation");
    expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("done");
    expect(getServicePartDetails).toHaveBeenCalledWith("SP-INVALID", undefined);
  });

  it("continues draft hydration when service-part fallback fails with a non-400 error", async () => {
    const servicePartError = new Error("Temporary service outage");
    servicePartError.statusCode = 503;
    vi.mocked(getServicePartDetails).mockRejectedValue(servicePartError);

    render(
      <ProductInformation
        send={mockSend}
        isDisabled={false}
        machineState={machineStateWithOptions}
        isDraft={true}
        draftData={{
          serialNumber: "",
          partNumber: "SP-TEMPORARY",
          salesOrderNumber: "",
          isNewDefectiveServicePart: true,
        }}
        draftLoadingStatus={{}}
        markSectionAsLoaded={mockMarkSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("done");
    });

    expect(mockMarkSectionAsLoaded).toHaveBeenCalledWith("productInformation");
  });
});
