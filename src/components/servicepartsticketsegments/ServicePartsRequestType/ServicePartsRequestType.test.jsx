import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ServicePartsRequestType from "./ServicePartsRequestType";

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "mock-row",
    getFieldClassName: () => "mock-field",
  }),
  renderField: ({ field, formValues }) => (
    <div data-testid={`field-${field.id}`}>
      <span>{field.label}</span>
      <select
        data-testid={`input-${field.id}`}
        name={field.id}
        value={formValues[field.id] || ""}
        onChange={field.onChange}
      >
        {(field.options || []).map((option) => (
          <option key={option.value || "empty"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  ),
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  applyMatrixBehaviors: (fields) => fields,
  filterVisibleFields: (fields) => fields,
  updateFieldsById: (fields, updates = {}) =>
    fields.map((field) => {
      const next = { ...field };
      updates[field.id]?.(next);
      return next;
    }),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: vi.fn(),
    setFieldInvalid: vi.fn(),
    setFieldMessage: vi.fn(),
    requiredFieldIds: ["reason"],
  }),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ number, name, description }) => (
    <div data-testid="section-header">
      {number} {name} {description}
    </div>
  ),
}));

describe("ServicePartsRequestType", () => {
  const send = vi.fn();
  const markSectionAsLoaded = vi.fn();

  const baseProps = {
    send,
    isDisabled: false,
    machineState: { context: { formData: { servicePartsRequestType: {} } } },
    isDraft: false,
    draftData: null,
    draftLoadingStatus: {},
    markSectionAsLoaded,
    shouldHighlight: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders request type section and reason field", () => {
    render(<ServicePartsRequestType {...baseProps} />);

    expect(screen.getByTestId("service-parts-request-type")).toBeInTheDocument();
    expect(screen.getByTestId("section-header")).toHaveTextContent("Request type");
    expect(screen.getByTestId("field-reason")).toBeInTheDocument();
  });

  it("updates reason and sends section data", () => {
    render(<ServicePartsRequestType {...baseProps} />);

    fireEvent.change(screen.getByTestId("input-reason"), {
      target: { name: "reason", value: "Service Part Inquiry" },
    });

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "UPDATE",
        section: "servicePartsRequestType",
        data: expect.objectContaining({ reason: "Service Part Inquiry" }),
      })
    );
  });
});
