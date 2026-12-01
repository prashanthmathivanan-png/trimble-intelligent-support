import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HeroBanner from "./HeroBanner";
import { GainsightService } from "../../../../services/GainsightService/gainsightService";
import { CASE_REASON_IDS, CASE_REASONS_STORAGE_KEY, CASE_REASONS_STORAGE_KEY_V1 } from "./data/caseReasons";
import { resetCaseReasonsStorage } from "./hooks/useCaseReasons";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

let mockDraftCount = 0;
vi.mock("../Dashboard/hooks/useDrafts", () => ({
  default: () => ({ draftCount: mockDraftCount }),
}));

vi.mock("../../../../enums/constants", () => ({
  DRAFT_LIMIT: 25,
}));

vi.mock("../../../../components/common/ErrorModal/ErrorModal", () => ({
  default: ({ isOpen, onClose, title, primaryButtonText }) =>
    isOpen ? (
      <div data-testid="error-modal">
        <span data-testid="error-modal-title">{title}</span>
        <button type="button" data-testid="error-modal-close" onClick={onClose}>
          {primaryButtonText}
        </button>
      </div>
    ) : null,
}));

vi.mock("../../../../services/GainsightService/gainsightService", () => ({
  GainsightService: {
    track: vi.fn(),
  },
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, ...props }) => <div {...props}>{children}</div>,
  ModusWcChip: ({ children, onClick, ...props }) => (
    <button type="button" onClick={onClick} {...props}>
      {children}
    </button>
  ),
  ModusWcTooltip: ({ children, content, position, disabled }) => (
    <div
      data-testid="hero-chip-tooltip"
      data-content={content}
      data-position={position}
      data-disabled={disabled ? "true" : "false"}
    >
      {children}
    </div>
  ),
  ModusWcButton: ({ children, onClick, disabled, ...props }) => (
    <button type="button" onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));

const createLocalStorageMock = () => {
  let store = {};
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
};

describe("HeroBanner Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockReset();
    mockDraftCount = 0;
    Object.defineProperty(window, "localStorage", {
      value: createLocalStorageMock(),
      configurable: true,
    });
    resetCaseReasonsStorage();
  });

  it("should render the hero banner with title", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-title-greeting")).toBeInTheDocument();
    expect(screen.getByTestId("hero-title-question")).toBeInTheDocument();
    expect(screen.getByTestId("hero-title-question").textContent).toContain("How can we help you?");
  });

  it("hides hero natural-language search for the focus-group demo", () => {
    render(<HeroBanner />);
    expect(screen.queryByTestId("hero-search-input")).not.toBeInTheDocument();
    expect(screen.queryByTestId("hero-search-wrapper")).not.toBeInTheDocument();
    expect(document.querySelector(".hero-banner--no-search")).toBeInTheDocument();
    expect(document.querySelector(".hero-input-and-chips-container--no-search")).toBeInTheDocument();
  });

  it("should render default case reasons", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-chips")).toBeInTheDocument();
    expect(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.SUPPORT}`)).toBeInTheDocument();
    expect(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.RMA}`)).toBeInTheDocument();
    expect(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.MISSHIPMENT}`)).toBeInTheDocument();
    expect(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.WARRANTY_CLAIM}`)).toBeInTheDocument();
  });

  it("should open and close Support dropdown with chevron state", () => {
    render(<HeroBanner />);

    const supportChip = screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.SUPPORT}`);
    expect(supportChip).toHaveAttribute("aria-expanded", "false");
    expect(supportChip.querySelector('[data-testid="hero-icon-expand-more"]')).toBeInTheDocument();

    fireEvent.click(supportChip);
    const openSupportChip = screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.SUPPORT}`);
    expect(openSupportChip).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId(`hero-case-reason-dropdown-${CASE_REASON_IDS.SUPPORT}`)).toBeInTheDocument();
    expect(openSupportChip.querySelector('[data-testid="hero-icon-expand-less"]')).toBeInTheDocument();
    expect(screen.getByTestId("hero-case-reason-option-technical-support")).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId(`hero-case-reason-dropdown-${CASE_REASON_IDS.SUPPORT}`)).not.toBeInTheDocument();
  });

  it("should accordion open dropdowns between groups", () => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.SUPPORT}`));
    fireEvent.click(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.RMA}`));

    expect(
      screen.queryByTestId(`hero-case-reason-dropdown-${CASE_REASON_IDS.SUPPORT}`)
    ).not.toBeInTheDocument();
    expect(screen.getByTestId(`hero-case-reason-dropdown-${CASE_REASON_IDS.RMA}`)).toBeInTheDocument();
  });

  it.each([
    ["technical-support", "/support-request", "Support Ticket"],
    ["repair-support", "/repair-support", "Repair Assistance"],
    ["admin-support", "/service-admin-support", "Administrative Assistance"],
    ["service-part-support", "/service-parts-support", "Service Parts Support"],
  ])("navigates support option %s", (childId, path, caseType) => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.SUPPORT}`));
    fireEvent.click(screen.getByTestId(`hero-case-reason-option-${childId}`));

    expect(mockNavigate).toHaveBeenCalledWith(path, { state: { caseType } });
  });

  it("navigates Misshipment directly", () => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.MISSHIPMENT}`));

    expect(mockNavigate).toHaveBeenCalledWith("/rma-request", {
      state: { caseType: "RMA Misshipment" },
    });
  });

  it("does not navigate for TPP Support", () => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.SUPPORT}`));
    fireEvent.click(screen.getByTestId("hero-case-reason-option-tpp-support"));

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(screen.getByTestId(`hero-case-reason-dropdown-${CASE_REASON_IDS.SUPPORT}`)).toBeInTheDocument();
  });

  it("enters customize mode with page scrim", () => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    expect(document.querySelector(".hero-banner--customizing")).toBeInTheDocument();
    expect(screen.getByTestId("hero-customize-scrim")).toBeInTheDocument();
    expect(screen.getByTestId("hero-customize-chips")).toBeInTheDocument();
    expect(screen.queryByTestId("hero-customize-trigger")).not.toBeInTheDocument();
  });

  it("resets ticket chips to default from customize mode", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.MISSHIPMENT}`));
    expect(screen.getByTestId("hero-customize-reset")).not.toBeDisabled();

    fireEvent.click(screen.getByTestId("hero-customize-reset"));
    expect(screen.getByTestId("hero-customize-save")).toBeDisabled();
    expect(screen.getByTestId(`hero-customize-reason-${CASE_REASON_IDS.MISSHIPMENT}`)).toBeInTheDocument();
    expect(window.localStorage.getItem(CASE_REASONS_STORAGE_KEY)).toBeNull();
  });

  it("disables reset to default when layout is already default", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    expect(screen.getByTestId("hero-customize-reset")).toBeDisabled();
  });

  it("disables save until a change is made", () => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    expect(screen.getByTestId("hero-customize-save")).toBeDisabled();

    fireEvent.click(screen.getByTestId(`hero-customize-reason-${CASE_REASON_IDS.RMA}-visibility`));
    expect(screen.getByTestId("hero-customize-save")).not.toBeDisabled();
  });

  it("toggles visibility and saves persistence", () => {
    const first = render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-customize-reason-${CASE_REASON_IDS.RMA}-visibility`));
    fireEvent.click(screen.getByTestId("hero-customize-save"));

    expect(screen.queryByTestId(`hero-case-reason-${CASE_REASON_IDS.RMA}`)).not.toBeInTheDocument();
    first.unmount();

    render(<HeroBanner />);
    expect(screen.queryByTestId(`hero-case-reason-${CASE_REASON_IDS.RMA}`)).not.toBeInTheDocument();
  });

  it("cancels customize changes", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-customize-reason-${CASE_REASON_IDS.RMA}-visibility`));
    fireEvent.click(screen.getByTestId("hero-customize-cancel"));

    expect(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.RMA}`)).toBeInTheDocument();
    expect(screen.queryByTestId("hero-customize-scrim")).not.toBeInTheDocument();
  });

  it("disables save when every navigable item is hidden", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));

    [
      CASE_REASON_IDS.SUPPORT,
      CASE_REASON_IDS.RMA,
      CASE_REASON_IDS.MISSHIPMENT,
      CASE_REASON_IDS.WARRANTY_CLAIM,
    ].forEach((id) => {
      fireEvent.click(screen.getByTestId(`hero-customize-reason-${id}-visibility`));
    });

    [
      "technical-support",
      "repair-support",
      "admin-support",
      "service-part-support",
      "service-request",
      "tech-upgrade",
      "inventory-stock-return",
    ].forEach((childId) => {
      fireEvent.click(screen.getByTestId(`hero-customize-option-${childId}-visibility`));
    });

    expect(screen.getByTestId("hero-customize-save")).toBeDisabled();
  });

  it("shows draft limit modal when navigating at limit", () => {
    mockDraftCount = 25;
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId(`hero-case-reason-${CASE_REASON_IDS.WARRANTY_CLAIM}`));
    expect(screen.getByTestId("error-modal")).toBeInTheDocument();
    expect(GainsightService.track).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("shows add slot only in customize mode when fewer than five slots are filled", () => {
    render(<HeroBanner />);
    expect(screen.queryByTestId("hero-add-slot")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    expect(screen.getByTestId("hero-add-slot")).toBeInTheDocument();
  });

  it("opens picker with slot counter and hides already-added defaults", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId("hero-add-slot"));

    expect(screen.getByTestId("hero-slot-picker")).toBeInTheDocument();
    expect(screen.getByTestId("hero-slot-picker-counter")).toHaveTextContent("4 of 5 slots used");
    expect(screen.getByTestId("hero-slot-picker-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("hero-slot-picker-item-support")).not.toBeInTheDocument();
    expect(screen.queryByTestId("hero-slot-picker-item-tpp-support")).not.toBeInTheDocument();
  });

  it("adds a full category slot via Add all and enables save", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.SUPPORT}`));
    fireEvent.click(screen.getByTestId("hero-add-slot"));
    expect(screen.getByTestId("hero-slot-picker-counter")).toHaveTextContent("3 of 5 slots used");
    fireEvent.click(screen.getByTestId("hero-slot-picker-item-support"));

    expect(screen.getByTestId(`hero-customize-reason-${CASE_REASON_IDS.SUPPORT}`)).toBeInTheDocument();
    expect(screen.getByTestId("hero-customize-save")).not.toBeDisabled();
  });

  it("shows partial category header when a ticket is already slotted", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.SUPPORT}`));
    fireEvent.click(screen.getByTestId("hero-add-slot"));
    fireEvent.click(screen.getByTestId("hero-slot-picker-item-technical-support"));
    fireEvent.click(screen.getByTestId("hero-add-slot"));

    expect(screen.queryByTestId("hero-slot-picker-item-support")).not.toBeInTheDocument();
    expect(screen.getByText("Some tickets already added")).toBeInTheDocument();
    expect(screen.getByTestId("hero-slot-picker-item-repair-support")).toBeInTheDocument();
  });

  it("adds a standalone ticket chip and navigates like the child option", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.SUPPORT}`));
    fireEvent.click(screen.getByTestId("hero-add-slot"));
    fireEvent.click(screen.getByTestId("hero-slot-picker-item-technical-support"));
    fireEvent.click(screen.getByTestId("hero-customize-save"));

    fireEvent.click(screen.getByTestId("hero-case-reason-technical-support"));
    expect(mockNavigate).toHaveBeenCalledWith("/support-request", {
      state: { caseType: "Support Ticket" },
    });
  });

  it("removes a slot and hides it from the saved view", () => {
    const first = render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.MISSHIPMENT}`));
    fireEvent.click(screen.getByTestId("hero-customize-save"));

    expect(screen.queryByTestId(`hero-case-reason-${CASE_REASON_IDS.MISSHIPMENT}`)).not.toBeInTheDocument();
    first.unmount();

    render(<HeroBanner />);
    expect(screen.queryByTestId(`hero-case-reason-${CASE_REASON_IDS.MISSHIPMENT}`)).not.toBeInTheDocument();
  });

  it("hides the add slot when five slots are filled", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.SUPPORT}`));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.WARRANTY_CLAIM}`));
    fireEvent.click(screen.getByTestId("hero-add-slot"));
    fireEvent.click(screen.getByTestId("hero-slot-picker-item-technical-support"));
    fireEvent.click(screen.getByTestId("hero-add-slot"));
    fireEvent.click(screen.getByTestId("hero-slot-picker-item-tpp-support"));
    fireEvent.click(screen.getByTestId("hero-add-slot"));
    fireEvent.click(screen.getByTestId("hero-slot-picker-item-repair-support"));

    expect(screen.queryByTestId("hero-add-slot")).not.toBeInTheDocument();
  });

  it("reorders slots with keyboard navigation", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));

    const rmaChip = screen.getByTestId(`hero-customize-reason-${CASE_REASON_IDS.RMA}`);
    fireEvent.keyDown(rmaChip, { key: "ArrowLeft" });

    expect(screen.getByTestId("hero-customize-save")).not.toBeDisabled();
  });

  it("persists v2 config in localStorage", () => {
    render(<HeroBanner />);
    fireEvent.click(screen.getByTestId("hero-customize-trigger"));
    fireEvent.click(screen.getByTestId(`hero-slot-remove-${CASE_REASON_IDS.RMA}`));
    fireEvent.click(screen.getByTestId("hero-customize-save"));

    const stored = window.localStorage.getItem(CASE_REASONS_STORAGE_KEY);
    expect(stored).toBeTruthy();
    expect(JSON.parse(stored).slots.some((slot) => slot.id === CASE_REASON_IDS.RMA)).toBe(false);
    expect(window.localStorage.getItem(CASE_REASONS_STORAGE_KEY_V1)).toBeNull();
  });

  it("migrates saved v1 config when v2 is absent", () => {
    window.localStorage.setItem(
      CASE_REASONS_STORAGE_KEY_V1,
      JSON.stringify({
        order: [CASE_REASON_IDS.WARRANTY_CLAIM, CASE_REASON_IDS.SUPPORT],
        visibility: { [CASE_REASON_IDS.RMA]: false },
      })
    );

    render(<HeroBanner />);
    const chips = screen.getAllByTestId(/^hero-case-reason-/);
    expect(chips[0]).toHaveAttribute("data-testid", `hero-case-reason-${CASE_REASON_IDS.WARRANTY_CLAIM}`);
    expect(screen.queryByTestId(`hero-case-reason-${CASE_REASON_IDS.RMA}`)).not.toBeInTheDocument();
  });
});