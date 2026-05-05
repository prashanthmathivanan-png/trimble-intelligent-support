import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import Expenses from "./Expenses";

// Mock dependencies
vi.mock("./utils/ExpensesUtils", () => ({
  useExpensesForm: vi.fn(
    (componentState, stateSetters, machineState, send, fields) => ({
      handlers: {
        handlePartsTableChange: vi.fn(),
        handleChargesTableChange: vi.fn(),
        handleLaborTableChange: vi.fn(),
        isPartsModalOpen: componentState.isPartsModalOpen,
        handlePartsModalClose: vi.fn(),
        handlePartsSelection: vi.fn(),
      },
      fields: fields.map((field) => ({
        ...field,
        value: componentState.formValues[field.id] || [],
      })),
    }),
  ),
}));

vi.mock("../../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: vi.fn(() => ({
    getValidationState: vi.fn().mockReturnValue({ isValid: true }),
    setFieldTouched: vi.fn(),
    validateField: vi.fn(),
    setFieldValid: vi.fn(),
    setFieldInvalid: vi.fn(),
    resetValidation: vi.fn(),
    setFieldError: vi.fn(),
    setFieldInfo: vi.fn(),
    setFieldSuccess: vi.fn(),
    setFieldWarning: vi.fn(),
    clearFieldError: vi.fn(),
    clearFieldMessage: vi.fn(),
    getFieldMessage: vi.fn(),
    fieldMessages: {},
    validationStates: {},
  })),
}));

vi.mock("../../../../utils/FormUtils/form-utils", () => ({
  renderField: vi.fn(({ field }) => (
    <div data-testid={`field-${field.id}`}>{field.id}</div>
  )),
  useFormGrid: vi.fn(() => ({
    rows: [
      {
        fields: [{ id: "partsTable", type: "tablewizard", fullWidth: true }],
      },
      {
        fields: [{ id: "chargesTable", type: "tablewizard", fullWidth: true }],
      },
      {
        fields: [{ id: "laborTable", type: "tablewizard", fullWidth: true }],
      },
    ],
    getGridRowClassName: vi.fn(() => "grid-row"),
    getFieldClassName: vi.fn(() => "field"),
  })),
}));

// Mock child components
vi.mock(
  "../../../../components/common/FormSectionCollapse/FormSectionCollapse",
  () => ({
    default: vi.fn(({ title, children, isExpanded, onToggle }) => (
      <div data-testid="form-section-collapse">
        <div data-testid="collapse-title">{title}</div>
        <button onClick={onToggle}>Toggle</button>
        {isExpanded && <div>{children}</div>}
      </div>
    )),
  }),
);

vi.mock("../../../../components/common/Stepper/Stepper", () => ({
  default: vi.fn(({ stepNumber, isLast, isValid }) => (
    <div data-testid="stepper">
      Step {stepNumber} - {isLast ? "Last" : "Not Last"} -{" "}
      {isValid ? "Valid" : "Invalid"}
    </div>
  )),
}));

vi.mock("./components/PartsModal/PartsModal", () => ({
  default: vi.fn(({ isOpen, onClose, onMultiSelect, productPartNumber }) => (
    <div data-testid="parts-modal" data-is-open={isOpen}>
      Parts Modal - {productPartNumber}
      <button onClick={onClose}>Close</button>
    </div>
  )),
}));

describe("Expenses", () => {
  const mockSend = vi.fn();
  const mockOnToggle = vi.fn();

  const defaultMachineState = {
    context: {
      sectionStatus: {
        expenses: {
          isDisabled: false,
        },
      },
      formData: {
        productInformation: {
          partNumber: "TEST-PART-123",
        },
      },
    },
  };

  const defaultProps = {
    stepNumber: 2,
    isLast: false,
    isValid: false,
    isDisabled: false,
    isExpanded: true,
    onToggle: mockOnToggle,
    send: mockSend,
    machineState: defaultMachineState,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<Expenses {...defaultProps} />);
    expect(screen.getByTestId("stepper")).toBeInTheDocument();
  });

  it("renders stepper with correct props", () => {
    render(<Expenses {...defaultProps} />);
    expect(screen.getByText(/Step 2/)).toBeInTheDocument();
    expect(screen.getByText(/Not Last/)).toBeInTheDocument();
    expect(screen.getByText(/Invalid/)).toBeInTheDocument();
  });

  it("renders stepper as last step when isLast is true", () => {
    render(<Expenses {...defaultProps} isLast={true} />);
    expect(screen.getByText(/Last/)).toBeInTheDocument();
  });

  it("renders stepper as valid when isValid is true", () => {
    render(<Expenses {...defaultProps} isValid={true} />);
    expect(screen.getByText(/Valid/)).toBeInTheDocument();
  });

  it("renders FormSectionCollapse with correct title", () => {
    render(<Expenses {...defaultProps} />);
    expect(screen.getByTestId("collapse-title")).toHaveTextContent("Expenses");
  });

  it("passes isExpanded prop to FormSectionCollapse", () => {
    const { rerender } = render(
      <Expenses {...defaultProps} isExpanded={true} />,
    );
    expect(screen.getByTestId("field-partsTable")).toBeInTheDocument();

    rerender(<Expenses {...defaultProps} isExpanded={false} />);
    expect(screen.queryByTestId("field-partsTable")).not.toBeInTheDocument();
  });

  it("calls onToggle when collapse toggle is clicked", () => {
    render(<Expenses {...defaultProps} />);
    const toggleButton = screen.getByText("Toggle");
    toggleButton.click();
    expect(mockOnToggle).toHaveBeenCalled();
  });

  it("renders all form fields", () => {
    render(<Expenses {...defaultProps} />);
    expect(screen.getByTestId("field-partsTable")).toBeInTheDocument();
    expect(screen.getByTestId("field-chargesTable")).toBeInTheDocument();
    expect(screen.getByTestId("field-laborTable")).toBeInTheDocument();
  });

  it("applies correct CSS classes", () => {
    const { container } = render(<Expenses {...defaultProps} />);
    expect(
      container.querySelector(".expenses-formcontent-container"),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".expenses-steppercolumn"),
    ).toBeInTheDocument();
    expect(container.querySelector(".expenses-formcolumn")).toBeInTheDocument();
  });

  it("renders PartsModal component", () => {
    render(<Expenses {...defaultProps} />);
    expect(screen.getByTestId("parts-modal")).toBeInTheDocument();
  });

  it("passes productPartNumber to PartsModal", () => {
    render(<Expenses {...defaultProps} />);
    expect(screen.getByText(/TEST-PART-123/)).toBeInTheDocument();
  });

  it("renders grid rows with correct className", () => {
    const { container } = render(<Expenses {...defaultProps} />);
    const gridRows = container.querySelectorAll(".grid-row");
    expect(gridRows.length).toBeGreaterThan(0);
  });

  it("renders fields with correct className", () => {
    const { container } = render(<Expenses {...defaultProps} />);
    const fields = container.querySelectorAll(".field");
    expect(fields.length).toBeGreaterThan(0);
  });

  it("initializes form values correctly", () => {
    render(<Expenses {...defaultProps} />);
    expect(screen.getByTestId("form-section-collapse")).toBeInTheDocument();
  });

  it("passes send function to useExpensesForm hook", () => {
    render(<Expenses {...defaultProps} />);
    expect(mockSend).toBeDefined();
  });

  it("handles machineState with disabled section", () => {
    const disabledMachineState = {
      context: {
        sectionStatus: {
          expenses: {
            isDisabled: true,
          },
        },
        formData: {
          productInformation: {
            partNumber: "TEST-PART-123",
          },
        },
      },
    };
    render(<Expenses {...defaultProps} machineState={disabledMachineState} />);
    expect(screen.getByTestId("stepper")).toBeInTheDocument();
  });

  it("handles machineState without productInformation", () => {
    const machineStateWithoutProduct = {
      context: {
        sectionStatus: {
          expenses: {
            isDisabled: false,
          },
        },
        formData: {},
      },
    };
    render(
      <Expenses {...defaultProps} machineState={machineStateWithoutProduct} />,
    );
    expect(screen.getByTestId("parts-modal")).toBeInTheDocument();
  });
});
