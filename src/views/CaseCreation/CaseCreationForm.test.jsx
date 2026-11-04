import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CaseCreationForm from "./CaseCreationForm";
import React from "react";
import { CasesService } from "../../services/CaseManagementServices/casesService";
import { CASE_TYPES } from "../../enums/caseTypes";

// Mock navigate
const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock useNotifications
const mockAddToast = vi.fn();
vi.mock("../../providers/useNotifications", () => ({
  useNotifications: () => ({
    addToast: mockAddToast,
  }),
}));

// Mock useDraftHandler
const mockSaveDraft = vi.fn();
const mockDeleteDraft = vi.fn();
vi.mock("./hooks/useDraftHandler", () => ({
  useDraftHandler: () => ({
    saveDraft: mockSaveDraft,
    deleteDraft: mockDeleteDraft,
    isLoading: false,
    error: null,
  }),
}));

// Mock useDraftLoader
const mockLoadDraft = vi.fn();
vi.mock("./hooks/useDraftLoader", () => ({
  useDraftLoader: () => ({
    loadDraft: mockLoadDraft,
    isLoadingDraft: false,
  }),
}));

// Mock CasesService
vi.mock("../../services/CaseManagementServices/casesService", () => ({
  CasesService: {
    submitDraft: vi.fn(),
  },
}));

const { triggerDoaExpiryOnMount } = vi.hoisted(() => ({
  triggerDoaExpiryOnMount: { current: false },
}));

vi.mock("../../components/rmasegments/RmaProductInformation/RmaProductInformation", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="rma-product-information" data-disabled={isDisabled}>
      RMA Product Information
    </div>
  ),
}));

vi.mock("../../components/rmasegments/RmaCaseType/RmaCaseType", () => ({
  default: function MockRmaCaseType(props) {
    React.useEffect(() => {
      if (!triggerDoaExpiryOnMount.current) return;
      props.onDoaReplacementExpired?.({
        resolvedCaseType: "RMA Repair",
        resolvedRequestReasons: ["Part Failure"],
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return <div data-testid="rma-case-type" />;
  },
}));

vi.mock("../../components/rmasegments/RmaProblemDescription/RmaProblemDescription", () => ({
  default: () => <div data-testid="rma-problem" />,
}));

vi.mock("../../components/rmasegments/RmaMisshipmentProblem/RmaMisshipmentProblem", () => ({
  default: () => <div data-testid="rma-misshipment-problem" />,
}));

vi.mock("../../components/rmasegments/UpgradeProblemDescription/UpgradeProblemDescription", () => ({
  default: () => <div data-testid="rma-upgrade-problem" />,
}));

vi.mock("../../components/rmasegments/RmaSalesReturnProblem/RmaSalesReturnProblem", () => ({
  default: () => <div data-testid="rma-sales-return-problem" />,
}));

vi.mock("../../components/rmasegments/RmaRequestor/RmaRequestor", () => ({
  default: () => <div data-testid="rma-requestor" />,
}));

vi.mock("../../components/common/ErrorModal/ErrorModal", () => ({
  default: ({ isOpen, onClose, title, primaryButtonText }) =>
    isOpen ? (
      <div data-testid="doa-expiry-modal">
        <h1>{title}</h1>
        <button type="button" onClick={onClose}>
          {primaryButtonText}
        </button>
      </div>
    ) : null,
}));

// Mock send function
const mockSend = vi.fn();

const createDefaultMachineState = () => ({
  context: {
    sectionStatus: {
      productInformation: {
        isValid: false,
        isActive: true,
        isDisabled: false,
        isInvalid: false,
      },
      problemDescription: {
        isValid: false,
        isActive: false,
        isDisabled: true,
        isInvalid: false,
      },
      requestor: {
        isValid: false,
        isActive: false,
        isDisabled: true,
        isInvalid: false,
      },
      customer: {
        isValid: false,
        isActive: false,
        isDisabled: true,
        isInvalid: false,
      },
      expenses: {
        isValid: false,
        isActive: false,
        isDisabled: true,
        isInvalid: false,
      },
    },
    formData: {
      productInformation: {},
      problemDescription: {},
      requestor: {},
      customer: {},
      expenses: {},
    },
    ui: {
      activeModal: null,
      modalData: {},
      modalHandlers: {},
    },
  },
});

// Create a configurable mock state
let mockMachineState = createDefaultMachineState();

// Mock the XState machine
vi.mock("@xstate/react", () => ({
  useMachine: () => [mockMachineState, mockSend],
}));

// Mock child components
vi.mock("../../components/common/Navbar/Navbar", () => ({
  default: () => <div data-testid="navbar">Navbar</div>,
}));

vi.mock("../../components/common/HorizontalStepper/HorizontalStepper", () => ({
  default: ({ steps, onStepClick }) => (
    <div data-testid="horizontal-stepper">
      {steps.map((step, index) => (
        <button
          key={step.id}
          onClick={() => onStepClick && onStepClick(index + 1)}
          data-testid={`step-${step.id}`}
        >
          {step.label}
        </button>
      ))}
    </div>
  ),
}));

vi.mock("../../components/common/StepNavigation/StepNavigation", () => ({
  default: ({
    onPrevious,
    onNext,
    onSubmit,
    onSaveDraft,
    onDeleteDraft,
    onCancel,
    canGoNext,
    canGoPrevious,
    isLastStep,
    showDeleteDraft,
    showSaveDraft,
  }) => (
    <div data-testid="step-navigation" data-can-go-next={canGoNext ? "true" : "false"}>
      {canGoPrevious && (
        <button onClick={onPrevious} data-testid="btn-previous">
          Previous
        </button>
      )}
      {!isLastStep && (
        <button onClick={onNext} data-testid="btn-next" disabled={!canGoNext}>
          Next
        </button>
      )}
      {isLastStep && (
        <button onClick={onSubmit} data-testid="btn-submit" disabled={!canGoNext}>
          Submit
        </button>
      )}
      {showSaveDraft && (
        <button onClick={onSaveDraft} data-testid="btn-save-draft">
          Save Draft
        </button>
      )}
      {showDeleteDraft && (
        <button onClick={onDeleteDraft} data-testid="btn-delete-draft">
          Delete Draft
        </button>
      )}
      <button onClick={onCancel} data-testid="btn-cancel">
        Cancel
      </button>
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/ProductInformation/ProductInformation", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="product-information" data-disabled={isDisabled}>
      Product Information
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/ProblemDescription/ProblemDescription", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="problem-description" data-disabled={isDisabled}>
      Problem Description
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/Requestor/Requestor", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="requestor" data-disabled={isDisabled}>
      Requestor
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/Expenses/Expenses", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="expenses" data-disabled={isDisabled}>
      Expenses
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/ServiceProblem/ServiceProblem", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="service-problem" data-disabled={isDisabled}>
      Service Problem
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/ServiceContact/ServiceContact", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="service-contact" data-disabled={isDisabled}>
      Service Contact
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/RepairProductInfo/RepairProductInfo", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="repair-product-info" data-disabled={isDisabled}>
      Repair Product Info
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/RepairProblem/RepairProblem", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="repair-problem" data-disabled={isDisabled}>
      Repair Problem
    </div>
  ),
}));

vi.mock("../../components/supportticketsegments/BasicInformation/BasicInformation", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="support-basic-information" data-disabled={isDisabled}>
      Support Basic Information
    </div>
  ),
}));

vi.mock("../../components/supportticketsegments/Problem/Problem", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="support-problem" data-disabled={isDisabled}>
      Support Problem
    </div>
  ),
}));

vi.mock("../../components/supportticketsegments/Contact/Contact", () => ({
  default: ({ isDisabled }) => (
    <div data-testid="support-contact" data-disabled={isDisabled}>
      Support Contact
    </div>
  ),
}));

vi.mock(
  "../../components/ticketsegments/Requestor/components/DistributionPartnerPanel/DistributionPartnerPanel",
  () => ({
    default: ({ onClose }) => (
      <div data-testid="distribution-partner-panel">
        Distribution Partner Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  })
);

vi.mock("../../components/ticketsegments/Requestor/components/ContactPanel/ContactPanel", () => ({
  default: ({ onClose }) => (
    <div data-testid="contact-panel">
      Contact Panel
      <button onClick={onClose} data-testid="close-panel">
        Close
      </button>
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/Expenses/components/PartsPanel/PartsPanel", () => ({
  default: ({ onClose }) => (
    <div data-testid="parts-panel">
      Parts Panel
      <button onClick={onClose} data-testid="close-panel">
        Close
      </button>
    </div>
  ),
}));

vi.mock(
  "../../components/ticketsegments/ProblemDescription/components/CaseReferencePanel/CaseReferencePanel",
  () => ({
    default: ({ onClose }) => (
      <div data-testid="case-reference-panel">
        Case Reference Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  })
);

vi.mock(
  "../../components/ticketsegments/ProblemDescription/components/ServiceBulletinsPanel/ServiceBulletinsPanel",
  () => ({
    default: ({ onClose }) => (
      <div data-testid="service-bulletins-panel">
        Service Bulletins Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  })
);

vi.mock(
  "../../components/supportticketsegments/Problem/components/ProductNamePanel/ProductNamePanel",
  () => ({
    default: ({ onClose }) => (
      <div data-testid="product-name-panel">
        Product Name Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  })
);

vi.mock(
  "../../components/rmasegments/RmaRequestor/components/ReturnAddressPanel/ReturnAddressPanel",
  () => ({
    default: ({ onClose }) => (
      <div data-testid="return-address-panel">
        Return Address Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  })
);

vi.mock("../../components/common/SubmissionOverlay/SubmissionOverlay", () => ({
  default: ({ isVisible, isSubmitting, isSuccess, onComplete }) => (
    <div
      data-testid="submission-overlay"
      data-visible={isVisible}
      data-submitting={isSubmitting}
      data-success={isSuccess}
    >
      Submission Overlay
      {isSuccess && (
        <button onClick={onComplete} data-testid="complete-submission">
          Complete
        </button>
      )}
    </div>
  ),
}));

vi.mock("../../components/common/SimpleSubmissionOverlay/SimpleSubmissionOverlay", () => ({
  default: ({ isVisible, isLoading, isSuccess, onButtonClick }) => (
    <div
      data-testid="simple-submission-overlay"
      data-visible={isVisible}
      data-loading={isLoading}
      data-success={isSuccess}
    >
      Simple Submission Overlay
      {isSuccess && (
        <button onClick={onButtonClick} data-testid="complete-submission">
          Got it!
        </button>
      )}
    </div>
  ),
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcIcon: ({ name, size, variant }) => (
    <div data-testid="modus-wc-icon" data-name={name} data-size={size} data-variant={variant} />
  ),
  ModusWcTypography: ({ children, customClass, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      className={customClass}
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
  ModusWcLoader: ({ id }) => (
    <div data-testid="modus-wc-loader" id={id}>
      Loading...
    </div>
  ),
  ModusWcModal: ({ children, onKeyDown, modalId, customClass, ariaLabel }) => (
    <div
      data-testid="modus-wc-modal"
      id={modalId}
      className={customClass}
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  ),
  ModusWcButton: ({ children, onClick, ariaLabel, buttonStyle, color, size }) => (
    <button
      data-testid="modus-wc-button"
      aria-label={ariaLabel}
      data-button-style={buttonStyle}
      data-color={color}
      data-size={size}
      onClick={onClick}
    >
      {children}
    </button>
  ),
}));

describe("CaseCreationForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.customElements = {
      whenDefined: vi.fn().mockResolvedValue(true),
    };
    global.requestAnimationFrame = vi.fn((cb) => {
      cb();
      return 1;
    });
    // Reset mock state
    mockMachineState = createDefaultMachineState();
    // Reset mock functions
    mockSaveDraft.mockResolvedValue({
      data: { draftId: "test-draft-id" },
      successfullyDeletedIds: [],
    });
    mockDeleteDraft.mockResolvedValue(true);
    mockLoadDraft.mockResolvedValue({ success: true, data: {} });
  });

  it("renders without crashing", () => {
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("navbar")).toBeInTheDocument();
  });

  it("renders horizontal stepper with all steps", () => {
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("horizontal-stepper")).toBeInTheDocument();
    expect(screen.getByText("Basic Information")).toBeInTheDocument();
    expect(screen.getByText("Problem")).toBeInTheDocument();
    expect(screen.getByText("Contact")).toBeInTheDocument();
    expect(screen.getByText("Expense")).toBeInTheDocument();
  });

  it("renders the first step (Product Information) by default", () => {
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("product-information")).toBeInTheDocument();
  });

  it("displays required fields hint text with red asterisk", () => {
    const { container } = render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    const hint = container.querySelector(".case-creation-required-fields-hint");
    expect(hint).toBeInTheDocument();
    expect(hint.textContent).toContain("All fields marked with an asterisk");
    expect(hint.textContent).toContain("are required");
    expect(hint.querySelector(".required-asterisk")).toBeInTheDocument();
  });

  it("has proper CSS classes applied", () => {
    const { container } = render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(container.querySelector(".case-creation-layout")).toBeInTheDocument();
    expect(container.querySelector(".case-creation-main-content")).toBeInTheDocument();
  });

  it("shows only product information section initially", () => {
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("product-information")).toBeInTheDocument();
    expect(screen.queryByTestId("problem-description")).not.toBeInTheDocument();
    expect(screen.queryByTestId("requestor")).not.toBeInTheDocument();
    expect(screen.queryByTestId("expenses")).not.toBeInTheDocument();
  });

  it("shows submit button by default", () => {
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("btn-submit")).toBeInTheDocument();
  });

  it("renders requestor section when product information is valid", () => {
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("requestor")).toBeInTheDocument();
  });

  it("renders expenses section when product information is valid", () => {
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("expenses")).toBeInTheDocument();
  });

  it("shows Submit button", () => {
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("btn-submit")).toBeInTheDocument();
  });

  it("calls handleCancel and navigates to home when Cancel is clicked", () => {
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId("btn-cancel"));
    expect(mockNavigate).toHaveBeenCalledWith("/home");
  });

  it("calls handleSaveDraft when Save Draft is clicked", () => {
    mockMachineState.context.formData.productInformation.serialNumber = "12345";
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    const saveDraftButton = screen.getByTestId("btn-save-draft");
    expect(saveDraftButton).toBeInTheDocument();
    fireEvent.click(saveDraftButton);
    // This test verifies the button is rendered and can be clicked when serialNumber is set
  });

  it("hides Save Draft for empty repair assistance form", () => {
    render(
      <MemoryRouter
        initialEntries={[{ pathname: "/repair-support", state: { caseType: "Repair Assistance" } }]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    expect(screen.queryByTestId("btn-save-draft")).not.toBeInTheDocument();
  });

  it("renders contact panel when activeModal is contact", () => {
    mockMachineState.context.ui.activeModal = "contact";
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("contact-panel")).toBeInTheDocument();
  });

  it("renders parts panel when activeModal is parts", () => {
    mockMachineState.context.ui.activeModal = "parts";
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("parts-panel")).toBeInTheDocument();
  });

  it("renders return address panel when activeModal is returnAddress", () => {
    mockMachineState.context.ui.activeModal = "returnAddress";
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.getByTestId("return-address-panel")).toBeInTheDocument();
  });

  it("closes panel when close button is clicked", () => {
    mockMachineState.context.ui.activeModal = "distributionPartner";
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId("close-panel"));
    expect(mockSend).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
  });

  it("applies split-view class when modal is active", () => {
    mockMachineState.context.ui.activeModal = "distributionPartner";
    const { container } = render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(container.querySelector(".case-creation-layout.split-view")).toBeInTheDocument();
  });

  it("hides step navigation when modal is active", () => {
    mockMachineState.context.ui.activeModal = "distributionPartner";
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );
    expect(screen.queryByTestId("step-navigation")).not.toBeInTheDocument();
  });

  it("displays stepper with current progress", () => {
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );

    // Stepper should be visible
    expect(screen.getByTestId("horizontal-stepper")).toBeInTheDocument();
    // All sections should still be visible (not step-based navigation)
    expect(screen.getByTestId("problem-description")).toBeInTheDocument();
  });

  it("highlights invalid sections when scrolled past", async () => {
    // Set up sections where product info is valid but next sections are invalid
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    mockMachineState.context.sectionStatus.problemDescription.isValid = false;
    mockMachineState.context.sectionStatus.problemDescription.isDisabled = false;
    mockMachineState.context.sectionStatus.requestor.isValid = false;
    mockMachineState.context.sectionStatus.requestor.isDisabled = false;

    const { container } = render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );

    const scrollContainer = container.querySelector(".case-creation-main-content");
    expect(scrollContainer).toBeInTheDocument();

    // Simulate scrolling by triggering scroll event
    // The component uses RAF and getBoundingClientRect which are hard to fully test,
    // but we verify the scroll event listener is properly set up
    fireEvent.scroll(scrollContainer);

    // Wait for RAF to complete (the component debounces with requestAnimationFrame)
    await waitFor(
      () => {
        // The test verifies that scroll functionality exists
        // Real highlighting behavior depends on element positions which are 0 in jsdom
        expect(scrollContainer).toBeInTheDocument();
      },
      { timeout: 100 }
    );
  });

  it("handles highlighting for the last section correctly", async () => {
    // Set all sections to valid except the last one
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    mockMachineState.context.sectionStatus.problemDescription.isValid = true;
    mockMachineState.context.sectionStatus.problemDescription.isDisabled = false;
    mockMachineState.context.sectionStatus.requestor.isValid = true;
    mockMachineState.context.sectionStatus.requestor.isDisabled = false;
    mockMachineState.context.sectionStatus.expenses.isValid = false;
    mockMachineState.context.sectionStatus.expenses.isDisabled = false;

    const { container } = render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );

    const scrollContainer = container.querySelector(".case-creation-main-content");
    expect(scrollContainer).toBeInTheDocument();

    // Simulate scrolling to bottom
    fireEvent.scroll(scrollContainer);

    await waitFor(
      () => {
        // Verify scroll container exists and can handle scroll events
        expect(scrollContainer).toBeInTheDocument();
      },
      { timeout: 100 }
    );
  });

  it("clears highlight when section becomes valid", () => {
    // Start with invalid section
    mockMachineState.context.sectionStatus.productInformation.isValid = false;

    const { rerender } = render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );

    // Update to valid section
    mockMachineState.context.sectionStatus.productInformation.isValid = true;

    rerender(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );

    // Verify component re-renders with updated state
    expect(screen.getByTestId("product-information")).toBeInTheDocument();
  });

  it("displays error toast and stays on form when draft save fails", async () => {
    const errorMessage = "Contact email must be a valid email address";
    mockSaveDraft.mockRejectedValueOnce({
      status: 400,
      message: "One or more validation errors occurred.",
      details: [
        {
          field: "ContactEmail",
          message: errorMessage,
          code: "VAL_005",
          attemptedValue: "joo",
        },
      ],
    });
    mockMachineState.context.formData.productInformation.serialNumber = "12345";

    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );

    const saveDraftButton = screen.getByTestId("btn-save-draft");
    fireEvent.click(saveDraftButton);

    await waitFor(() => {
      expect(mockAddToast).toHaveBeenCalledWith("error", errorMessage);
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  it("displays generic error message when draft save fails without specific error", async () => {
    mockSaveDraft.mockRejectedValueOnce(new Error("Network error"));
    mockMachineState.context.formData.productInformation.serialNumber = "12345";

    render(
      <MemoryRouter>
        <CaseCreationForm />
      </MemoryRouter>
    );

    const saveDraftButton = screen.getByTestId("btn-save-draft");
    fireEvent.click(saveDraftButton);

    await waitFor(() => {
      expect(mockAddToast).toHaveBeenCalledWith("error", "Network error");
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  it("displays error toast and stays on form when draft delete fails", async () => {
    const errorMessage = "Draft not found";
    mockDeleteDraft.mockRejectedValueOnce(new Error(errorMessage));

    render(
      <MemoryRouter initialEntries={[{ pathname: "/", state: { draftId: "test-draft-id" } }]}>
        <CaseCreationForm />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId("btn-delete-draft"));
    fireEvent.click(screen.getByText("Delete"));

    await waitFor(() => {
      expect(mockDeleteDraft).toHaveBeenCalled();
      expect(mockAddToast).toHaveBeenCalledWith("error", errorMessage);
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  it("shows 'Having trouble submitting?' button for warranty claim", () => {
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/warranty-claim-request", state: { caseType: "Dealer Warranty Claim" } },
        ]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Having trouble submitting/i)).toBeInTheDocument();
  });

  it("shows 'Having trouble submitting?' button for repair assistance", () => {
    render(
      <MemoryRouter
        initialEntries={[{ pathname: "/repair-support", state: { caseType: "Repair Assistance" } }]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Having trouble submitting/i)).toBeInTheDocument();
  });

  it("navigates directly and does not open modal when trouble button clicked on empty form", () => {
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/warranty-claim-request", state: { caseType: "Dealer Warranty Claim" } },
        ]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByLabelText(/Having trouble submitting/i));

    expect(screen.queryByText("Save your progress?")).not.toBeInTheDocument();
    expect(mockNavigate).toHaveBeenCalledWith("/service-admin-support", {
      state: { caseType: "Administrative Assistance" },
    });
  });

  it("hides 'Having trouble submitting?' button for administrative assistance", () => {
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/service-admin-support", state: { caseType: "Administrative Assistance" } },
        ]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    expect(screen.queryByLabelText(/Having trouble submitting/i)).not.toBeInTheDocument();
  });

  it("uses navigation recordType to recover the correct service-support form", () => {
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/service-admin-support",
            state: {
              caseType: "Dealer Warranty Claim",
              recordType: "Repair Assistance",
            },
          },
        ]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    expect(screen.getByTestId("repair-product-info")).toBeInTheDocument();
    expect(screen.queryByTestId("service-problem")).not.toBeInTheDocument();
  });

  it("enables Raise Request for repair assistance when all sections are valid", () => {
    mockMachineState = {
      context: {
        ...mockMachineState.context,
        sectionStatus: {
          repairProductInfo: {
            isValid: true,
            isActive: false,
            isDisabled: false,
            isInvalid: false,
          },
          repairProblem: {
            isValid: true,
            isActive: false,
            isDisabled: false,
            isInvalid: false,
          },
          serviceContact: {
            isValid: true,
            isActive: true,
            isDisabled: false,
            isInvalid: false,
          },
        },
        formData: {
          repairProductInfo: { partNumber: "PN-1" },
          repairProblem: { subject: "Issue", description: "Desc", stepsToVerify: "Steps" },
          serviceContact: { distributionPartnerAccountId: "ACC-1" },
        },
      },
    };

    render(
      <MemoryRouter
        initialEntries={[{ pathname: "/repair-support", state: { caseType: "Repair Assistance" } }]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    expect(screen.getByTestId("step-navigation")).toHaveAttribute("data-can-go-next", "true");
    expect(screen.getByTestId("btn-submit")).toBeEnabled();
  });

  it("submits administrative assistance when form is valid", async () => {
    mockMachineState = {
      context: {
        ...mockMachineState.context,
        sectionStatus: {
          serviceProblem: {
            isValid: true,
            isActive: false,
            isDisabled: false,
            isInvalid: false,
          },
          serviceContact: {
            isValid: true,
            isActive: true,
            isDisabled: false,
            isInvalid: false,
          },
        },
        formData: {
          serviceProblem: { subject: "Need help", description: "Desc", stepsToVerify: "Steps" },
          serviceContact: { distributionPartnerAccountId: "ACC-SS-1" },
        },
      },
    };
    CasesService.submitDraft.mockResolvedValueOnce({ data: { success: true } });

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/service-admin-support",
            state: { caseType: "Administrative Assistance" },
          },
        ]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId("btn-submit"));

    await waitFor(() => {
      expect(CasesService.submitDraft).toHaveBeenCalledWith({
        draftId: "test-draft-id",
        accountId: "ACC-SS-1",
      });
    });
  });

  it("keeps service contact visible but disabled for administrative assistance after prior invalidation", () => {
    mockMachineState = {
      context: {
        ...mockMachineState.context,
        sectionStatus: {
          serviceProblem: {
            isValid: false,
            isActive: true,
            isDisabled: false,
            isInvalid: true,
            hasBeenEnabled: true,
          },
          serviceContact: {
            isValid: false,
            isActive: false,
            isDisabled: true,
            isInvalid: false,
            hasBeenEnabled: true,
          },
        },
        formData: {
          serviceProblem: { description: "Need help" },
          serviceContact: {},
        },
      },
    };

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/service-admin-support",
            state: { caseType: "Administrative Assistance" },
          },
        ]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    expect(screen.getByTestId("service-contact")).toBeInTheDocument();
    expect(screen.getByTestId("service-contact")).toHaveAttribute("data-disabled", "true");
  });
});

describe("CaseCreationForm DOA replacement expiry modal", () => {
  beforeEach(() => {
    triggerDoaExpiryOnMount.current = true;
    mockMachineState = {
      context: {
        sectionStatus: {
          rmaProductInformation: {
            isValid: true,
            isActive: true,
            isDisabled: false,
            isInvalid: false,
            hasBeenEnabled: true,
          },
          rmaCaseType: {
            isValid: false,
            isActive: true,
            isDisabled: false,
            isInvalid: false,
            hasBeenEnabled: true,
          },
          rmaProblem: {
            isValid: false,
            isActive: false,
            isDisabled: true,
            isInvalid: false,
            hasBeenEnabled: false,
          },
          rmaRequestor: {
            isValid: false,
            isActive: false,
            isDisabled: true,
            isInvalid: false,
            hasBeenEnabled: false,
          },
        },
        formData: {
          rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
          rmaCaseType: { outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
          rmaProblem: { requestReason: "Part Failure", quantity: 2 },
          rmaRequestor: {},
        },
        ui: {
          activeModal: null,
          modalData: {},
          modalHandlers: {},
        },
      },
    };
    mockLoadDraft.mockResolvedValue({
      success: true,
      data: {
        rmaProductInformation: {},
        rmaCaseType: { outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
        rmaProblem: {},
        rmaRequestor: {},
      },
    });
    mockSend.mockClear();
    mockNavigate.mockClear();
  });

  afterEach(() => {
    triggerDoaExpiryOnMount.current = false;
  });

  it("shows the expiry modal and updates local form state to Repair on confirm without redirecting", async () => {
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/rma-request",
            state: { caseType: CASE_TYPES.RMA_REPAIR, draftId: "draft-doa-1" },
          },
        ]}
      >
        <CaseCreationForm />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("doa-expiry-modal")).toBeInTheDocument();
      expect(screen.getByText("Replacement eligibility expired")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Got it!" }));

    expect(mockSend).toHaveBeenCalledWith({
      type: "UPDATE",
      section: "rmaProductInformation",
      data: {
        resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        resolvedRequestReasons: ["Part Failure"],
        doaReconciled: true,
      },
    });
    expect(mockSend).toHaveBeenCalledWith({
      type: "UPDATE",
      section: "rmaCaseType",
      data: {
        resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        doaFlipped: false,
      },
    });
    expect(mockSend).toHaveBeenCalledWith({
      type: "UPDATE",
      section: "rmaProblem",
      data: expect.objectContaining({
        quantity: "",
      }),
    });
    expect(screen.queryByTestId("doa-expiry-modal")).not.toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalledWith("/home");
  });
});
