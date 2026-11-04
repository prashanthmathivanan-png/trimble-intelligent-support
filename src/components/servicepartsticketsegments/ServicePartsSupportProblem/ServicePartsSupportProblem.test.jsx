import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ServicePartsSupportProblem from "./ServicePartsSupportProblem";

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "mock-row",
    getFieldClassName: () => "mock-field",
  }),
  renderField: ({ field, formValues }) => {
    if (field.type === "readOnlyTable") {
      const rows = formValues?.[field.id] || [];
      return <div data-testid={field.testId || "order-reference-lines-table"}>{rows.length}</div>;
    }

    return (
      <div data-testid={`field-${field.id}`}>
        <span data-testid={`label-${field.id}`}>{field.label}</span>
        {field.type === "radio" ? (
          <div>
            {(field.options || []).map((option) => (
              <button
                key={String(option.value)}
                type="button"
                data-testid={`radio-${field.id}-${option.value}`}
                onClick={() =>
                  (field.onInputChange || field.onInput || field.onChange)?.({
                    target: { name: field.id, value: option.value },
                  })
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : field.type === "chipsInput" ? (
          <button
            type="button"
            data-testid={`chips-${field.id}`}
            onClick={() => field.onIconClick?.()}
          >
            {(formValues[field.id] || [])
              .map((item) => (typeof item === "string" ? item : item.partNumber || item.id))
              .join(",")}
          </button>
        ) : (
          <input
            data-testid={`input-${field.id}`}
            name={field.id}
            value={formValues[field.id] || ""}
            data-loading={field.isLoading ? "true" : "false"}
            onChange={field.onChange || field.onInput}
            onBlur={field.onBlur}
          />
        )}
      </div>
    );
  },
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    updateFieldsById: (fields, updates) =>
      fields.map((field) => {
        if (!updates[field.id]) return field;
        const next = { ...field };
        updates[field.id](next);
        return next;
      }),
  };
});

const {
  setFieldValid,
  setFieldInvalid,
  setFieldMessage,
  setFieldError,
  setFieldInfo,
  clearFieldMessage,
  lookupOrderReference,
} = vi.hoisted(() => ({
  setFieldValid: vi.fn(),
  setFieldInvalid: vi.fn(),
  setFieldMessage: vi.fn(),
  setFieldError: vi.fn(),
  setFieldInfo: vi.fn(),
  clearFieldMessage: vi.fn(),
  lookupOrderReference: vi.fn(async ({ orderReferenceNumber }) => {
    if (String(orderReferenceNumber).trim() === "248050247") {
      return {
        orderNumber: "248050247",
        lines: [
          {
            id: "1",
            itemName: "EWLS-GPR-FV",
            lineStatus: "Open",
            qty: 1,
            scheduledShipDate: "31 AUG 2026 18:30:02",
            actualShipDate: "07 SEP 2026 18:30:02",
          },
        ],
      };
    }
    return null;
  }),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid,
    setFieldInvalid,
    setFieldMessage,
    setFieldError,
    setFieldInfo,
    clearFieldMessage,
    requiredFieldIds: ["subject", "description"],
  }),
}));

vi.mock("./utils/servicePartsSupportProblemUtils", async (importOriginal) => {
  const actual = await importOriginal();
  // Same-module: replace the shared lookup fn so the form hook sees the spy.
  actual.orderReferenceLookup.lookup = lookupOrderReference;
  return actual;
});

vi.mock("../../ticketsegments/shared/attachments/attachmentStateUtils", () => ({
  createAttachmentChangeHandler: () => vi.fn(),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ number, name }) => (
    <div data-testid="section-header">
      {number} {name}
    </div>
  ),
}));

describe("ServicePartsSupportProblem", () => {
  const send = vi.fn();

  const baseProps = {
    send,
    isDisabled: false,
    machineState: {
      context: {
        formData: {
          servicePartsRequestType: {
            reason: "Service Part Order Status",
          },
          servicePartsSupportProblem: {
            orderReferenceType: "salesOrder",
            orderReferenceNumber: "SO-123",
            serviceParts: [{ id: "SP-1", partNumber: "SP-1" }],
            subject: "Keep me",
            description: "Also keep me",
          },
        },
      },
    },
    isDraft: false,
    draftData: null,
    draftLoadingStatus: {},
    markSectionAsLoaded: vi.fn(),
    shouldHighlight: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    lookupOrderReference.mockClear();
  });

  it("renders problem section fields", () => {
    render(<ServicePartsSupportProblem {...baseProps} />);

    expect(screen.getByTestId("service-parts-support-problem")).toBeInTheDocument();
    expect(screen.getByTestId("section-header")).toHaveTextContent("Problem");
    expect(screen.getByTestId("field-orderReferenceType")).toBeInTheDocument();
    expect(screen.getByTestId("field-serviceParts")).toBeInTheDocument();
    expect(screen.getByTestId("label-serviceParts")).toHaveTextContent("Service Part Number");
    expect(screen.getByTestId("field-subject")).toBeInTheDocument();
    // Empty orderLines must not reserve a blank grid row / table wrapper
    expect(screen.queryByTestId("order-reference-lines-table")).not.toBeInTheDocument();
  });

  it("opens add-parts modal when service parts chips input is clicked", () => {
    render(<ServicePartsSupportProblem {...baseProps} />);

    fireEvent.click(screen.getByTestId("chips-serviceParts"));

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "OPEN_MODAL",
        modal: "servicePartsSupportParts",
        data: expect.objectContaining({
          currentSelectedParts: [expect.objectContaining({ partNumber: "SP-1" })],
        }),
      })
    );
  });

  it("clears only the order number when order reference type changes", () => {
    render(<ServicePartsSupportProblem {...baseProps} />);

    expect(screen.getByTestId("input-orderReferenceNumber")).toHaveValue("SO-123");
    expect(screen.getByTestId("label-orderReferenceNumber")).toHaveTextContent(
      "Sales Order Number"
    );

    fireEvent.click(screen.getByTestId("radio-orderReferenceType-purchaseOrder"));

    expect(screen.getByTestId("input-orderReferenceNumber")).toHaveValue("");
    expect(screen.getByTestId("label-orderReferenceNumber")).toHaveTextContent(
      "Purchase Order Number"
    );
    expect(screen.getByTestId("chips-serviceParts")).toHaveTextContent("SP-1");
    expect(screen.getByTestId("input-subject")).toHaveValue("Keep me");
    expect(screen.getByTestId("input-description")).toHaveValue("Also keep me");
  });

  it("shows Press Enter to Search when typing an order number", () => {
    render(<ServicePartsSupportProblem {...baseProps} />);

    fireEvent.change(screen.getByTestId("input-orderReferenceNumber"), {
      target: { name: "orderReferenceNumber", value: "248050247" },
    });

    expect(setFieldInfo).toHaveBeenCalledWith("orderReferenceNumber", "Press Enter to Search");
  });

  it("shows order lines table when a matching sales order is looked up", async () => {
    render(<ServicePartsSupportProblem {...baseProps} />);

    fireEvent.change(screen.getByTestId("input-orderReferenceNumber"), {
      target: { name: "orderReferenceNumber", value: "248050247" },
    });
    fireEvent.blur(screen.getByTestId("input-orderReferenceNumber"));

    expect(await screen.findByTestId("order-reference-lines-table")).toBeInTheDocument();
  });

  it("ignores a stale order lookup result after the number is edited again", async () => {
    let resolveFirstLookup;
    lookupOrderReference.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirstLookup = resolve;
        })
    );

    render(<ServicePartsSupportProblem {...baseProps} />);

    fireEvent.change(screen.getByTestId("input-orderReferenceNumber"), {
      target: { name: "orderReferenceNumber", value: "248050247" },
    });
    fireEvent.blur(screen.getByTestId("input-orderReferenceNumber"));

    await vi.waitFor(() => {
      expect(screen.getByTestId("input-orderReferenceNumber")).toHaveAttribute(
        "data-loading",
        "true"
      );
    });

    // Edit the number again before the first (slow) lookup resolves.
    fireEvent.change(screen.getByTestId("input-orderReferenceNumber"), {
      target: { name: "orderReferenceNumber", value: "999999" },
    });

    expect(screen.getByTestId("input-orderReferenceNumber")).toHaveAttribute(
      "data-loading",
      "false"
    );

    resolveFirstLookup({
      orderNumber: "248050247",
      lines: [{ id: "1", itemName: "EWLS-GPR-FV" }],
    });

    await vi.waitFor(() => {
      expect(screen.queryByTestId("order-reference-lines-table")).not.toBeInTheDocument();
    });
  });

  it("shows sales-order not-found error when lookup returns no match", async () => {
    render(<ServicePartsSupportProblem {...baseProps} />);

    fireEvent.change(screen.getByTestId("input-orderReferenceNumber"), {
      target: { name: "orderReferenceNumber", value: "missing-so" },
    });
    fireEvent.blur(screen.getByTestId("input-orderReferenceNumber"));

    await vi.waitFor(() => {
      expect(setFieldError).toHaveBeenCalledWith(
        "orderReferenceNumber",
        "Sales order number could not be found"
      );
    });
  });

  it("does not look up orders when reason is not Order Status", async () => {
    const props = {
      ...baseProps,
      machineState: {
        context: {
          formData: {
            servicePartsRequestType: { reason: "Service Part Inquiry" },
            servicePartsSupportProblem:
              baseProps.machineState.context.formData.servicePartsSupportProblem,
          },
        },
      },
    };

    render(<ServicePartsSupportProblem {...props} />);

    fireEvent.change(screen.getByTestId("input-orderReferenceNumber"), {
      target: { name: "orderReferenceNumber", value: "248050247" },
    });
    fireEvent.blur(screen.getByTestId("input-orderReferenceNumber"));

    await vi.waitFor(() => {
      expect(lookupOrderReference).not.toHaveBeenCalled();
    });
  });

  it("re-runs order lookup once when a draft with an order number is opened", async () => {
    const markSectionAsLoaded = vi.fn();
    const props = {
      ...baseProps,
      isDraft: true,
      draftData: {
        orderReferenceType: "salesOrder",
        orderReferenceNumber: "248050247",
        subject: "Draft subject",
        description: "Draft description",
        serviceParts: [],
      },
      draftLoadingStatus: {
        serviceContact: true,
      },
      markSectionAsLoaded,
      machineState: {
        context: {
          formData: {
            servicePartsRequestType: {
              reason: "Service Part Order Status",
            },
            servicePartsSupportProblem: {},
          },
        },
      },
    };

    render(<ServicePartsSupportProblem {...props} />);

    await vi.waitFor(() => {
      expect(lookupOrderReference).toHaveBeenCalledTimes(1);
      expect(lookupOrderReference).toHaveBeenCalledWith({
        orderReferenceType: "salesOrder",
        orderReferenceNumber: "248050247",
      });
    });

    expect(await screen.findByTestId("order-reference-lines-table")).toBeInTheDocument();
    expect(markSectionAsLoaded).toHaveBeenCalledWith("servicePartsSupportProblem");
    expect(markSectionAsLoaded).toHaveBeenCalledWith("done");
  });
});
