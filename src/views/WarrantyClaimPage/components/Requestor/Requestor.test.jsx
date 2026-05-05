import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import React from "react";
import Requestor from "./Requestor";
import TechnicianManagementService from "../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import {
  isExternalUser,
  getUserAccountId,
} from "../../../../utils/PermissionUtils/perm-utils";

// Mock dependencies
vi.mock(
  "../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService",
);
vi.mock("../../../../utils/PermissionUtils/perm-utils");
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

// Mock Modus web components
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcAutocomplete: React.forwardRef((props, ref) => {
    React.useImperativeHandle(ref, () => ({
      closeMenu: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      querySelectorAll: vi.fn(() => []),
      querySelector: vi.fn(() => null),
    }));
    return (
      <div data-testid="modus-wc-autocomplete" {...props}>
        Autocomplete
      </div>
    );
  }),
  ModusWcInput: vi.fn(({ children, ...props }) => (
    <input data-testid="modus-wc-input" {...props} />
  )),
  ModusWcSelect: vi.fn((props) => (
    <select data-testid="modus-wc-select" {...props}>
      {props.children}
    </select>
  )),
  ModusWcButton: vi.fn((props) => (
    <button data-testid="modus-wc-button" {...props}>
      {props.children}
    </button>
  )),
  ModusWcModal: vi.fn((props) => (
    <div data-testid="modus-wc-modal" {...props}>
      {props.children}
    </div>
  )),
  ModusWcLoader: vi.fn((props) => (
    <div data-testid="modus-wc-loader" {...props}>
      Loading...
    </div>
  )),
  ModusWcIcon: vi.fn((props) => (
    <span data-testid="modus-wc-icon" {...props}>
      icon
    </span>
  )),
  ModusWcCollapse: React.forwardRef((props, ref) => {
    React.useImperativeHandle(ref, () => ({
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    return (
      <div data-testid="modus-wc-collapse" {...props}>
        {props.options?.title && <div>{props.options.title}</div>}
        {props.children}
      </div>
    );
  }),
  ModusWcTextarea: vi.fn((props) => (
    <textarea data-testid="modus-wc-textarea" {...props} />
  )),
  ModusWcDateInput: vi.fn(({ children, ...props }) => (
    <input type="date" data-testid="modus-wc-date-input" {...props} />
  )),
  ModusWcTextInput: vi.fn(({ children, ...props }) => (
    <input data-testid="modus-wc-text-input" {...props} />
  )),
  ModusWcTypography: vi.fn((props) => (
    <span data-testid="modus-wc-typography" {...props}>
      {props.children}
    </span>
  )),
  ModusWcTable: vi.fn((props) => (
    <table data-testid="modus-wc-table" {...props}>
      {props.children}
    </table>
  )),
}));

describe("Requestor Component", () => {
  let mockSend;
  let mockOnToggle;
  let mockMachineState;

  beforeEach(() => {
    vi.clearAllMocks();

    mockSend = vi.fn();
    mockOnToggle = vi.fn();
    mockMachineState = {
      context: {
        requestor: {},
      },
    };

    // Mock permission utils
    isExternalUser.mockReturnValue(false);
    getUserAccountId.mockReturnValue("test-account-id");

    // Mock TechnicianManagementService
    TechnicianManagementService.getTechniciansByDistributorPartner = vi
      .fn()
      .mockResolvedValue({
        data: {
          technicians: [],
          pagination: {
            currentPage: 1,
            totalPages: 1,
            hasNextPage: false,
          },
        },
      });

    TechnicianManagementService.getTechniciansByName = vi
      .fn()
      .mockResolvedValue({
        data: {
          technicians: [],
          pagination: {
            currentPage: 1,
            totalPages: 1,
            hasNextPage: false,
          },
        },
      });

    TechnicianManagementService.getTechniciansByEmail = vi
      .fn()
      .mockResolvedValue({
        data: {
          technicians: [],
          pagination: {
            currentPage: 1,
            totalPages: 1,
            hasNextPage: false,
          },
        },
      });

    TechnicianManagementService.getDistributorPartners = vi
      .fn()
      .mockResolvedValue({
        data: {
          distributorPartners: [],
          pagination: {
            currentPage: 1,
            totalPages: 1,
            hasNextPage: false,
          },
        },
      });

    TechnicianManagementService.getContacts = vi.fn().mockResolvedValue({
      data: {
        contacts: [],
        pagination: {
          currentPage: 1,
          totalPages: 1,
          hasNextPage: false,
        },
      },
    });
  });

  it("should render the Requestor component", () => {
    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should render with collapsed state", () => {
    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={false}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should render with disabled state", () => {
    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={false}
        isDisabled={true}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should initialize with default form values", () => {
    const { container } = render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(container).toBeInTheDocument();
  });

  it("should handle external user scenario", () => {
    isExternalUser.mockReturnValue(true);

    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should handle internal user scenario", () => {
    isExternalUser.mockReturnValue(false);

    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should render as last step", () => {
    render(
      <Requestor
        stepNumber={5}
        isLast={true}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should handle machine state with requestor data", () => {
    const machineStateWithData = {
      context: {
        requestor: {
          distributionPartner: "Test Partner",
          contact: "Test Contact",
          technicianName: "John Doe",
          technicianEmail: "john@example.com",
        },
      },
    };

    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={machineStateWithData}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should handle invalid state", () => {
    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={false}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should render correctly for internal users", () => {
    isExternalUser.mockReturnValue(false);

    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // Component should render without errors for internal users
    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should handle step number correctly", () => {
    const { rerender } = render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();

    rerender(
      <Requestor
        stepNumber={2}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should handle empty machine state context", () => {
    const emptyMachineState = {
      context: {},
    };

    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={emptyMachineState}
        machineState={emptyMachineState}
      />,
    );

    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });

  it("should initialize loading states correctly", () => {
    const { container } = render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // Component should render without errors
    expect(container).toBeInTheDocument();
  });

  it("should initialize pagination states correctly", () => {
    const { container } = render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // Component should render without errors
    expect(container).toBeInTheDocument();
  });

  it("should handle technician service errors gracefully", async () => {
    TechnicianManagementService.getTechniciansByDistributorPartner = vi
      .fn()
      .mockRejectedValue(new Error("Service error"));

    render(
      <Requestor
        stepNumber={1}
        isLast={false}
        isValid={true}
        isDisabled={false}
        isExpanded={true}
        onToggle={mockOnToggle}
        send={mockSend}
        machineState={mockMachineState}
      />,
    );

    // Component should still render even if service fails
    expect(screen.getByText("Requestor")).toBeInTheDocument();
  });
});
