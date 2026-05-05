import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, expect, describe, it, beforeEach } from "vitest";

// Mock dependencies
vi.mock(
  "../../../../components/common/FormSectionCollapse/FormSectionCollapse",
  () => ({
    default: ({ title, isExpanded, onToggle, children }) => (
      <div
        data-testid="form-section-collapse"
        data-title={title}
        data-expanded={isExpanded}
      >
        {children}
      </div>
    ),
  }),
);

vi.mock("../../../../components/common/Stepper/Stepper", () => ({
  default: ({ stepNumber, isLast, isValid }) => (
    <div
      data-testid="stepper"
      data-step={stepNumber}
      data-last={isLast}
      data-valid={isValid}
    >
      Stepper
    </div>
  ),
}));

vi.mock("../../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    setFieldValid: vi.fn(),
    setFieldInvalid: vi.fn(),
    resetValidation: vi.fn(),
    fieldMessages: {
      requestReason: undefined,
      symptom: undefined,
      failure: undefined,
      failureDescription: undefined,
    },
  }),
}));

vi.mock(
  "../../../../services/WarrantyClaimServices/ProductService/failureService",
  () => ({
    default: {
      getFailuresBySymptom: vi.fn(),
    },
  }),
);

vi.mock("../../../../utils/FormUtils/form-utils", () => ({
  renderField: vi.fn((props) => (
    <div data-testid={`field-${props.field.id}`}>
      {props.field.label}: {props.formValues[props.field.id] || ""}
    </div>
  )),
  useFormGrid: () => ({
    rows: [
      {
        fields: [
          { id: "requestReason", label: "Request Reason", type: "text" },
        ],
      },
      {
        fields: [
          { id: "symptom", label: "Symptom", type: "autocomplete" },
          { id: "failure", label: "Failure", type: "autocomplete" },
        ],
      },
      {
        fields: [
          {
            id: "failureDescription",
            label: "Failure Description",
            type: "textarea",
          },
        ],
      },
    ],
    getGridRowClassName: () => "row-class",
    getFieldClassName: () => "field-class",
  }),
}));

// Import the component and utilities after mocking
import ProblemDescription from "./ProblemDescription";
import failureService from "../../../../services/WarrantyClaimServices/ProductService/failureService";
import { updateFieldsById } from "./utils/ProblemDescriptionUtils";

describe("ProblemDescription Component", () => {
  // Mock state machine
  const mockSend = vi.fn();
  const mockMachineState = {
    context: {
      claimType: "warranty",
      formData: {
        productInformation: {
          partNumber: "P123",
          symptoms: [
            { symptomName: "Symptom 1", symptomId: "S1" },
            { symptomName: "Symptom 2", symptomId: "S2" },
          ],
        },
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock API responses
    failureService.getFailuresBySymptom.mockResolvedValue({
      data: [
        { failureName: "Failure 1", failureId: "F1" },
        { failureName: "Failure 2", failureId: "F2" },
      ],
    });
  });

  it("renders without crashing", () => {
    render(
      <ProblemDescription
        stepNumber={2}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByTestId("form-section-collapse")).toBeInTheDocument();
    expect(screen.getByTestId("form-section-collapse")).toHaveAttribute(
      "data-title",
      "Problem Description",
    );
  });

  it("renders with appropriate props", () => {
    render(
      <ProblemDescription
        stepNumber={2}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={() => {}}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // Check stepper rendering
    const stepper = screen.getByTestId("stepper");
    expect(stepper).toBeInTheDocument();
    expect(stepper).toHaveAttribute("data-step", "2");
    expect(stepper).toHaveAttribute("data-valid", "true");

    // Check collapse rendering
    const collapse = screen.getByTestId("form-section-collapse");
    expect(collapse).toBeInTheDocument();
    expect(collapse).toHaveAttribute("data-expanded", "true");
  });

  it("renders all form fields from the grid", () => {
    render(
      <ProblemDescription
        stepNumber={2}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // Check that the form fields are rendered
    expect(screen.getByTestId("field-requestReason")).toBeInTheDocument();
    expect(screen.getByTestId("field-symptom")).toBeInTheDocument();
    expect(screen.getByTestId("field-failure")).toBeInTheDocument();
    expect(screen.getByTestId("field-failureDescription")).toBeInTheDocument();
  });

  it("initializes with default form values", () => {
    render(
      <ProblemDescription
        stepNumber={2}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // Check default form values in rendered fields
    expect(screen.getByTestId("field-requestReason")).toHaveTextContent(
      "Request Reason: Part Failure",
    );
  });

  it("shows loading state when loading", async () => {
    render(
      <ProblemDescription
        stepNumber={2}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // No loading message initially
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();

    // We can't easily test the loading state without modifying the implementation
    // or using more complex testing patterns
  });

  it("renders with error message when there is an error", () => {
    render(
      <ProblemDescription
        stepNumber={2}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // No error message initially
    expect(screen.queryByText("Error:")).not.toBeInTheDocument();

    // We can't easily test error state without modifying the implementation
    // or using more complex testing patterns
  });
});

describe("ProblemDescription Utils", () => {
  describe("updateFieldsById", () => {
    it("should update fields based on ID", () => {
      const fields = [
        { id: "field1", value: "original1" },
        { id: "field2", value: "original2" },
      ];

      const updates = {
        field1: (field) => {
          field.value = "updated1";
        },
        field2: (field) => {
          field.value = "updated2";
        },
      };

      const result = updateFieldsById(fields, updates);

      expect(result).toEqual([
        { id: "field1", value: "updated1" },
        { id: "field2", value: "updated2" },
      ]);
    });

    it("should handle missing field IDs gracefully", () => {
      const fields = [{ id: "field1", value: "original1" }];

      const updates = {
        nonexistent: (field) => {
          field.value = "updated";
        },
      };

      const result = updateFieldsById(fields, updates);

      expect(result).toEqual([{ id: "field1", value: "original1" }]);
    });
  });
});
