import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  beforeAll,
  afterAll,
} from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import WarrantyClaim from "./WarrantyClaim";
import React from "react";

// Mock navigate
const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock send function
const mockSend = vi.fn();

// Create a configurable mock state
let mockMachineState = {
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
    submitAttempted: false,
    touched: {},
    ui: {
      activeModal: null,
      modalData: {},
      modalHandlers: {},
    },
  },
};

// Mock the XState machine
vi.mock("@xstate/react", () => ({
  useMachine: () => [mockMachineState, mockSend],
}));

// Mock child components
vi.mock("../../components/common/Navbar/Navbar", () => ({
  default: () => <div data-testid="navbar">Navbar</div>,
}));

vi.mock("../../components/common/HorizontalStepper/HorizontalStepper", () => ({
  default: ({ steps, currentStep, progressValues, onStepClick }) => (
    <div
      data-testid="horizontal-stepper"
      data-current-step={currentStep}
      data-progress-values={JSON.stringify(progressValues ?? [])}
      data-invalid-steps={JSON.stringify(
        steps.map((s) => Boolean(s.isInvalid)),
      )}
      data-disabled-steps={JSON.stringify(
        steps.map((s) => Boolean(s.isDisabled)),
      )}
    >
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
    currentStep,
    totalSteps,
    onPrevious,
    onNext,
    onSubmit,
    onSaveDraft,
    onCancel,
    canGoNext,
    canGoPrevious,
    isLastStep,
  }) => (
    <div data-testid="step-navigation">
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
        <button onClick={onSubmit} data-testid="btn-submit">
          Submit
        </button>
      )}
      <button onClick={onSaveDraft} data-testid="btn-save-draft">
        Save Draft
      </button>
      <button onClick={onCancel} data-testid="btn-cancel">
        Cancel
      </button>
    </div>
  ),
}));

vi.mock(
  "../../components/ticketsegments/ProductInformation/ProductInformation",
  () => ({
    default: ({ send, isDisabled, machineState, showAllErrors }) => (
      <div
        data-testid="product-information"
        data-disabled={isDisabled}
        data-show-all-errors={String(Boolean(showAllErrors))}
      >
        Product Information
      </div>
    ),
  }),
);

vi.mock(
  "../../components/ticketsegments/ProblemDescription/ProblemDescription",
  () => ({
    default: ({ send, isDisabled, machineState, showAllErrors }) => (
      <div
        data-testid="problem-description"
        data-disabled={isDisabled}
        data-show-all-errors={String(Boolean(showAllErrors))}
      >
        Problem Description
      </div>
    ),
  }),
);

vi.mock("../../components/ticketsegments/Requestor/Requestor", () => ({
  default: ({ send, isDisabled, machineState, showAllErrors }) => (
    <div
      data-testid="requestor"
      data-disabled={isDisabled}
      data-show-all-errors={String(Boolean(showAllErrors))}
    >
      Requestor
    </div>
  ),
}));

vi.mock("../../components/ticketsegments/Expenses/Expenses", () => ({
  default: ({ send, isDisabled, machineState, showAllErrors }) => (
    <div
      data-testid="expenses"
      data-disabled={isDisabled}
      data-show-all-errors={String(Boolean(showAllErrors))}
    >
      Expenses
    </div>
  ),
}));

vi.mock(
  "../../components/ticketsegments/Requestor/components/DistributionPartnerPanel/DistributionPartnerPanel",
  () => ({
    default: ({ onClose, onSelect, searchValue }) => (
      <div data-testid="distribution-partner-panel">
        Distribution Partner Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  }),
);

vi.mock(
  "../../components/ticketsegments/Requestor/components/ContactPanel/ContactPanel",
  () => ({
    default: ({ onClose, onSelect, searchValue, accountId }) => (
      <div data-testid="contact-panel">
        Contact Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  }),
);

vi.mock(
  "../../components/ticketsegments/Expenses/components/PartsPanel/PartsPanel",
  () => ({
    default: ({
      onClose,
      onMultiSelect,
      searchValue,
      productPartNumber,
      currentTableData,
    }) => (
      <div data-testid="parts-panel">
        Parts Panel
        <button onClick={onClose} data-testid="close-panel">
          Close
        </button>
      </div>
    ),
  }),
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

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, customClass }) => (
    <div data-testid="modus-wc-typography" className={customClass}>
      {children}
    </div>
  ),
  ModusWcLoader: ({ id }) => (
    <div data-testid="modus-wc-loader" id={id}>
      Loading...
    </div>
  ),
}));

describe("WarrantyClaim", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock state — the WarrantyClaim component reads these on every
    // render so leaks here cause hard-to-debug flakes in other tests.
    mockMachineState.context.ui.activeModal = null;
    mockMachineState.context.submitAttempted = false;
    mockMachineState.context.touched = {};
    Object.values(mockMachineState.context.sectionStatus).forEach((s) => {
      s.isInvalid = false;
    });
    // Reset the gating defaults so an earlier test toggling isDisabled
    // can't bleed into the next one.
    mockMachineState.context.sectionStatus.productInformation.isDisabled = false;
    mockMachineState.context.sectionStatus.problemDescription.isDisabled = true;
    mockMachineState.context.sectionStatus.requestor.isDisabled = true;
    mockMachineState.context.sectionStatus.expenses.isDisabled = true;
    mockMachineState.context.sectionStatus.productInformation.isValid = false;
  });

  it("renders without crashing", () => {
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("navbar")).toBeInTheDocument();
  });

  it("renders horizontal stepper with all steps", () => {
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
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
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("product-information")).toBeInTheDocument();
  });

  it("has proper CSS classes applied", () => {
    const { container } = render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(
      container.querySelector(".warranty-claim-layout"),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".warranty-claim-main-content"),
    ).toBeInTheDocument();
  });

  it("shows only product information section initially", () => {
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("product-information")).toBeInTheDocument();
    expect(screen.queryByTestId("problem-description")).not.toBeInTheDocument();
    expect(screen.queryByTestId("requestor")).not.toBeInTheDocument();
    expect(screen.queryByTestId("expenses")).not.toBeInTheDocument();
  });

  it("shows submit button by default", () => {
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("btn-submit")).toBeInTheDocument();
  });

  it("renders requestor section when product information is valid", () => {
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("requestor")).toBeInTheDocument();
  });

  it("renders expenses section when product information is valid", () => {
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("expenses")).toBeInTheDocument();
  });

  it("shows Submit button", () => {
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("btn-submit")).toBeInTheDocument();
  });

  it("calls handleCancel and navigates to home when Cancel is clicked", () => {
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId("btn-cancel"));
    expect(mockNavigate).toHaveBeenCalledWith("/home");
  });

  it("calls handleSaveDraft when Save Draft is clicked", () => {
    mockMachineState.context.formData.productInformation.serialNumber = "12345";
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    const saveDraftButton = screen.getByTestId("btn-save-draft");
    expect(saveDraftButton).toBeInTheDocument();
    fireEvent.click(saveDraftButton);
    // This test verifies the button is rendered and can be clicked when serialNumber is set
  });

  it("renders contact panel when activeModal is contact", () => {
    mockMachineState.context.ui.activeModal = "contact";
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("contact-panel")).toBeInTheDocument();
  });

  it("renders parts panel when activeModal is parts", () => {
    mockMachineState.context.ui.activeModal = "parts";
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("parts-panel")).toBeInTheDocument();
  });

  it("closes panel when close button is clicked", () => {
    mockMachineState.context.ui.activeModal = "distributionPartner";
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId("close-panel"));
    expect(mockSend).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
  });

  it("applies split-view class when modal is active", () => {
    mockMachineState.context.ui.activeModal = "distributionPartner";
    const { container } = render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(
      container.querySelector(".warranty-claim-layout.split-view"),
    ).toBeInTheDocument();
  });

  it("hides step navigation when modal is active", () => {
    mockMachineState.context.ui.activeModal = "distributionPartner";
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId("step-navigation")).not.toBeInTheDocument();
  });

  it("displays stepper with current progress", () => {
    mockMachineState.context.sectionStatus.productInformation.isValid = true;
    render(
      <MemoryRouter>
        <WarrantyClaim />
      </MemoryRouter>,
    );

    // Stepper should be visible
    expect(screen.getByTestId("horizontal-stepper")).toBeInTheDocument();
    // All sections should still be visible (not step-based navigation)
    expect(screen.getByTestId("problem-description")).toBeInTheDocument();
  });

  // -------------------------------------------------------------------
  // Scroll-driven progress fill
  //
  // The HorizontalStepper here is mocked but exposes the
  // `progressValues` prop it receives via a `data-progress-values`
  // attribute, so we can verify that the scroll handler in
  // `WarrantyClaim` computes per-section fill correctly as the user
  // scrolls through `.warranty-claim-main-content`.
  //
  // Layout used by these tests:
  //   - 4 rendered sections (productInformation valid → 2–4 mount).
  //   - Each section is 200px tall.
  //   - Container `clientHeight` = 200, `scrollHeight` = 800
  //     (4 sections × 200), so `maxScroll` = 600.
  //   - Container's bounding box: top = 80, height = 200, so the
  //     visible viewport runs from y=80 to y=280.
  //
  // The page's anchor model: `anchorY = containerTop + scrollFraction *
  // clientHeight`. So at scroll 0 → anchor = 80, at scroll 600 →
  // anchor = 280. This means at the very bottom of the page every
  // rendered section is at 100%.
  // -------------------------------------------------------------------
  describe("scroll-driven stepper fill", () => {
    let originalRO;
    beforeAll(() => {
      // jsdom doesn't ship ResizeObserver. The page only feature-detects
      // it, so we provide a no-op stand-in to keep the production code
      // path quiet during tests.
      originalRO = window.ResizeObserver;
      class NoopResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      window.ResizeObserver = NoopResizeObserver;
    });
    afterAll(() => {
      window.ResizeObserver = originalRO;
    });

    // Reset every section status before each scroll test — the parent
    // `beforeEach` only resets `productInformation`, so leaks from earlier
    // tests in this block would otherwise lock segments at 100%.
    beforeEach(() => {
      mockMachineState.context.sectionStatus.productInformation.isValid = false;
      mockMachineState.context.sectionStatus.problemDescription.isValid = false;
      mockMachineState.context.sectionStatus.requestor.isValid = false;
      mockMachineState.context.sectionStatus.expenses.isValid = false;
    });

    const flushFrame = async () => {
      await act(async () => {
        await new Promise((resolve) =>
          window.requestAnimationFrame(() => resolve()),
        );
      });
      // The page schedules its own rAF inside scroll handlers; a second
      // flush ensures it has committed.
      await act(async () => {
        await new Promise((resolve) =>
          window.requestAnimationFrame(() => resolve()),
        );
      });
    };

    const stubRect = (el, rect) => {
      el.getBoundingClientRect = () => ({
        x: 0,
        y: rect.top,
        left: 0,
        right: 0,
        width: 0,
        bottom: rect.top + rect.height,
        height: rect.height,
        top: rect.top,
        toJSON: () => rect,
      });
    };

    const stubScroll = (el, { scrollTop, scrollHeight, clientHeight }) => {
      Object.defineProperty(el, "scrollTop", {
        configurable: true,
        get: () => scrollTop,
      });
      Object.defineProperty(el, "scrollHeight", {
        configurable: true,
        get: () => scrollHeight,
      });
      Object.defineProperty(el, "clientHeight", {
        configurable: true,
        get: () => clientHeight,
      });
    };

    const SECTION_HEIGHT = 200;
    const CLIENT_HEIGHT = 200;
    // 4 sections back-to-back, total scroll range = 4*200 - 200 = 600.
    const layoutSections = (scrollOffset) => {
      const main = document.querySelector(".warranty-claim-main-content");
      const sections = document.querySelectorAll(".warranty-claim-section");
      const scrollHeight = sections.length * SECTION_HEIGHT;
      stubRect(main, { top: 80, height: CLIENT_HEIGHT });
      stubScroll(main, {
        scrollTop: scrollOffset,
        scrollHeight,
        clientHeight: CLIENT_HEIGHT,
      });
      sections.forEach((node, idx) => {
        const documentTop = 80 + idx * SECTION_HEIGHT;
        stubRect(node, {
          top: documentTop - scrollOffset,
          height: SECTION_HEIGHT,
        });
      });
    };

    const readProgress = () =>
      JSON.parse(
        screen
          .getByTestId("horizontal-stepper")
          .getAttribute("data-progress-values"),
      );

    it("fills the active segment proportionally as the user scrolls", async () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      const main = document.querySelector(".warranty-claim-main-content");

      // ---- No scroll yet: anchor at containerTop = 80. ----
      // Section 1 isValid → 100; sections 2–4 sit at/below the anchor → 0.
      layoutSections(0);
      fireEvent.scroll(main);
      await flushFrame();
      let progress = readProgress();
      expect(progress).toEqual([100, 0, 0, 0]);

      // ---- Scroll 200px: scrollFraction = 200/600 ≈ 0.333. ----
      // anchorY = 80 + 0.333*200 ≈ 146.67.
      // Section 2 top = 280 - 200 = 80. progressedPx ≈ 66.67 → ~33.3%.
      // Section 3 top = 480 - 200 = 280. progressedPx < 0 → 0%.
      layoutSections(200);
      fireEvent.scroll(main);
      await flushFrame();
      progress = readProgress();
      expect(progress[0]).toBe(100);
      expect(progress[1]).toBeCloseTo(100 / 3, 1);
      expect(progress[2]).toBe(0);
      expect(progress[3]).toBe(0);
    });

    it("fills every section to 100% at the bottom of the scrollable page", async () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      const main = document.querySelector(".warranty-claim-main-content");
      // scrollOffset = maxScroll = 600 (= 4*200 - 200). Anchor lands at the
      // bottom of the visible viewport (y = 280). Every section's top is
      // far enough above this that progressedPx >= sectionHeight, so each
      // segment clamps to 100%. This is the case the user reported broken.
      layoutSections(600);
      fireEvent.scroll(main);
      await flushFrame();
      expect(readProgress()).toEqual([100, 100, 100, 100]);
    });

    it("locks completed sections at 100% even if the user hasn't scrolled there yet", async () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;
      mockMachineState.context.sectionStatus.problemDescription.isValid = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      const main = document.querySelector(".warranty-claim-main-content");
      layoutSections(0);
      fireEvent.scroll(main);
      await flushFrame();

      const progress = readProgress();
      expect(progress[0]).toBe(100);
      expect(progress[1]).toBe(100);
      expect(progress[2]).toBe(0);
      expect(progress[3]).toBe(0);
    });

    it("empties the segment when the user scrolls back up", async () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      const main = document.querySelector(".warranty-claim-main-content");

      layoutSections(200);
      fireEvent.scroll(main);
      await flushFrame();
      let progress = readProgress();
      expect(progress[1]).toBeCloseTo(100 / 3, 1);

      layoutSections(0);
      fireEvent.scroll(main);
      await flushFrame();
      progress = readProgress();
      expect(progress[1]).toBe(0);
    });

    it("dispatches SECTION_TOUCHED once the user scrolls into an enabled section", async () => {
      // Simulate the state the real machine would produce after the user
      // fills serial+part numbers: section 1 valid, section 2 unlocked,
      // sections 3+4 still grey because problemDescription isn't valid.
      mockMachineState.context.sectionStatus.productInformation.isValid = true;
      mockMachineState.context.sectionStatus.problemDescription.isDisabled = false;
      mockMachineState.context.sectionStatus.requestor.isDisabled = true;
      mockMachineState.context.sectionStatus.expenses.isDisabled = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      const main = document.querySelector(".warranty-claim-main-content");

      // Scroll halfway through Section 2 (problemDescription). This should
      // emit exactly one SECTION_TOUCHED for problemDescription. Sections
      // 3 and 4 are still grey and per spec we never auto-touch a disabled
      // section — they would just stay greyed-out, not turn red.
      mockSend.mockClear();
      layoutSections(200);
      fireEvent.scroll(main);
      await flushFrame();

      const touched = mockSend.mock.calls
        .map(([call]) => call)
        .filter((c) => c?.type === "SECTION_TOUCHED");
      expect(touched).toContainEqual({
        type: "SECTION_TOUCHED",
        section: "problemDescription",
      });
      expect(
        touched.find((c) => c.section === "requestor"),
      ).toBeUndefined();
      expect(
        touched.find((c) => c.section === "expenses"),
      ).toBeUndefined();
    });
  });

  // -------------------------------------------------------------------
  // Free-scroll: invalid signaling on the stepper bar
  // -------------------------------------------------------------------
  describe("invalid section signaling", () => {
    it("forwards each section's isInvalid flag to the stepper", () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;
      mockMachineState.context.sectionStatus.problemDescription.isInvalid = true;
      mockMachineState.context.sectionStatus.requestor.isInvalid = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      const invalidFlags = JSON.parse(
        screen
          .getByTestId("horizontal-stepper")
          .getAttribute("data-invalid-steps"),
      );
      // [productInformation, problemDescription, requestor, expenses]
      expect(invalidFlags).toEqual([false, true, true, false]);
    });
  });

  // -------------------------------------------------------------------
  // Free-scroll: showAllErrors threading
  //
  // Each section flips its OWN fields to "Required" red the moment its
  // bar segment turns red — so the bar and the form stay in sync. The
  // global submit attempt flips them all at once.
  // -------------------------------------------------------------------
  describe("showAllErrors threading", () => {
    it("passes showAllErrors=false to every visible section by default", () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      ["product-information", "problem-description", "requestor", "expenses"].forEach(
        (id) => {
          expect(screen.getByTestId(id)).toHaveAttribute(
            "data-show-all-errors",
            "false",
          );
        },
      );
    });

    it("passes showAllErrors=true to every visible section once submit is attempted", () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;
      mockMachineState.context.submitAttempted = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      ["product-information", "problem-description", "requestor", "expenses"].forEach(
        (id) => {
          expect(screen.getByTestId(id)).toHaveAttribute(
            "data-show-all-errors",
            "true",
          );
        },
      );
    });

    it("only flips the touched section's fields red, not its neighbors", () => {
      // Simulates the user scrolling past the Problem section without
      // filling it: the machine sets problemDescription.isInvalid=true,
      // and that section's fields should now show "Required" — but the
      // siblings (still untouched) should stay quiet.
      mockMachineState.context.sectionStatus.productInformation.isValid = true;
      mockMachineState.context.sectionStatus.problemDescription.isInvalid = true;

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      expect(screen.getByTestId("problem-description")).toHaveAttribute(
        "data-show-all-errors",
        "true",
      );
      ["product-information", "requestor", "expenses"].forEach((id) => {
        expect(screen.getByTestId(id)).toHaveAttribute(
          "data-show-all-errors",
          "false",
        );
      });
    });
  });

  // -------------------------------------------------------------------
  // Free-scroll: submit always dispatches ATTEMPT_SUBMIT
  // -------------------------------------------------------------------
  describe("submit dispatch behavior", () => {
    it("dispatches ATTEMPT_SUBMIT and bails out when sections are still empty", async () => {
      mockMachineState.context.sectionStatus.productInformation.isValid = true;
      // Other three intentionally left isValid=false.

      render(
        <MemoryRouter>
          <WarrantyClaim />
        </MemoryRouter>,
      );

      mockSend.mockClear();
      fireEvent.click(screen.getByTestId("btn-submit"));

      // ATTEMPT_SUBMIT must always fire — it's how the machine paints
      // missing sections red.
      expect(mockSend).toHaveBeenCalledWith({ type: "ATTEMPT_SUBMIT" });
      // SUBMIT must NOT fire — the form isn't ready.
      const sentTypes = mockSend.mock.calls.map(([c]) => c?.type);
      expect(sentTypes).not.toContain("SUBMIT");
    });
  });
});
