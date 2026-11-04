import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HeroBanner from "./HeroBanner";
import { GainsightService } from "../../../../services/GainsightService/gainsightService";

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
        <button data-testid="error-modal-close" onClick={onClose}>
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
  ModusWcTooltip: ({ children, content, position }) => (
    <div data-testid="hero-chip-tooltip" data-content={content} data-position={position}>
      {children}
    </div>
  ),
}));

const CHIP_TOOLTIPS = [
  {
    chipTestId: "hero-chip-1",
    content: "Submit a warranty claim for reimbursement of services or fees",
  },
  {
    chipTestId: "hero-chip-2",
    content: "Get help with hardware repairs and troubleshooting",
  },
  {
    chipTestId: "hero-chip-3",
    content: "Get technical assistance for Trimble hardware or software",
  },
  {
    chipTestId: "hero-chip-4",
    content: "Get help with warranty registration or service administration",
  },
  {
    chipTestId: "hero-chip-5",
    content:
      "Request an RMA for Repair, Replacement, Upgrade, Sales Return, or Report a Misshipment",
  },
  {
    chipTestId: "hero-chip-6",
    content: "Get help with service parts orders, shipments, or catalog questions",
  },
];

describe("HeroBanner Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockReset();
    mockDraftCount = 0;
  });

  it("should render the hero banner with title", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-title-greeting")).toBeInTheDocument();
    expect(screen.getByTestId("hero-title-question")).toBeInTheDocument();
    expect(screen.getByTestId("hero-title-question").textContent).toContain("How can we help you?");
  });

  it("should not render search input while feature is disabled", () => {
    render(<HeroBanner />);

    expect(screen.queryByTestId("hero-search-input")).not.toBeInTheDocument();
  });

  it("should render the Warranty Claim chip", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-chips")).toBeInTheDocument();
    expect(screen.getByTestId("hero-chip-1")).toBeInTheDocument();
  });

  it("should render the Repair Support chip", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-chip-2")).toBeInTheDocument();
  });

  it("should wrap each chip with the expected tooltip content", () => {
    render(<HeroBanner />);

    const tooltips = screen.getAllByTestId("hero-chip-tooltip");
    expect(tooltips).toHaveLength(CHIP_TOOLTIPS.length);

    CHIP_TOOLTIPS.forEach(({ chipTestId, content }, index) => {
      expect(tooltips[index]).toHaveAttribute("data-content", content);
      expect(tooltips[index]).toHaveAttribute("data-position", "bottom");
      expect(tooltips[index].querySelector(`[data-testid="${chipTestId}"]`)).toBeInTheDocument();
    });
  });

  it("should navigate to warranty-claim page when Warranty Claim chip is clicked", () => {
    render(<HeroBanner />);

    const chip = screen.getByTestId("hero-chip-1");
    fireEvent.click(chip);

    expect(GainsightService.track).toHaveBeenCalledWith("Case Creation Started", {
      label: "Warranty Claim",
      path: "/warranty-claim-request",
    });
    expect(mockNavigate).toHaveBeenCalledWith("/warranty-claim-request", {
      state: { caseType: "Dealer Warranty Claim" },
    });
  });

  it("should navigate to repair-support page when Repair Support chip is clicked", () => {
    render(<HeroBanner />);

    const chip = screen.getByTestId("hero-chip-2");
    fireEvent.click(chip);

    expect(mockNavigate).toHaveBeenCalledWith("/repair-support", {
      state: { caseType: "Repair Assistance" },
    });
  });

  it("should render the Return a Product chip", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-chip-3")).toBeInTheDocument();
  });

  it("should render the Admin Support chip", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-chip-4")).toBeInTheDocument();
  });

  it("should navigate to service-admin-support page when Admin Support chip is clicked", () => {
    render(<HeroBanner />);

    const chip = screen.getByTestId("hero-chip-4");
    fireEvent.click(chip);

    expect(mockNavigate).toHaveBeenCalledWith("/service-admin-support", {
      state: { caseType: "Administrative Assistance" },
    });
  });

  it("should render the RMA chip", () => {
    render(<HeroBanner />);

    expect(screen.getByTestId("hero-chip-5")).toBeInTheDocument();
  });

  it("should navigate to rma-request page when RMA chip is clicked", () => {
    render(<HeroBanner />);

    const chip = screen.getByTestId("hero-chip-5");
    fireEvent.click(chip);

    expect(GainsightService.track).toHaveBeenCalledWith("Case Creation Started", {
      label: "RMA",
      path: "/rma-request",
    });
    expect(mockNavigate).toHaveBeenCalledWith("/rma-request", {
      state: { caseType: "RMA Repair" },
    });
  });

  it("should render the Service Parts Support chip last with a tooltip", () => {
    render(<HeroBanner />);

    const chip = screen.getByTestId("hero-chip-6");
    expect(chip).toBeInTheDocument();
    expect(chip.textContent).toContain("Service Parts Support");
    const tooltips = screen.getAllByTestId("hero-chip-tooltip");
    expect(tooltips).toHaveLength(CHIP_TOOLTIPS.length);
    expect(tooltips[5]).toHaveAttribute(
      "data-content",
      "Get help with service parts orders, shipments, or catalog questions"
    );
    expect(tooltips[5].querySelector('[data-testid="hero-chip-6"]')).toBeInTheDocument();
  });

  it("should navigate to service-parts-support when Service Parts Support chip is clicked", () => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId("hero-chip-6"));

    expect(GainsightService.track).toHaveBeenCalledWith("Case Creation Started", {
      label: "Service Parts Support",
      path: "/service-parts-support",
    });
    expect(mockNavigate).toHaveBeenCalledWith("/service-parts-support", {
      state: { caseType: "Service Parts Support" },
    });
  });

  it("should not navigate and show error modal when draft limit is reached", () => {
    mockDraftCount = 25;
    render(<HeroBanner />);

    const chip = screen.getByTestId("hero-chip-1");
    fireEvent.click(chip);

    expect(GainsightService.track).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(screen.getByTestId("error-modal")).toBeInTheDocument();
    expect(screen.getByTestId("error-modal-title").textContent).toBe("Draft Limit Reached!");
  });

  it("should close the error modal when the primary button is clicked", () => {
    mockDraftCount = 25;
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId("hero-chip-1"));
    expect(screen.getByTestId("error-modal")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("error-modal-close"));
    expect(screen.queryByTestId("error-modal")).not.toBeInTheDocument();
  });

  it("should not render search input when chip is clicked while search is disabled", () => {
    render(<HeroBanner />);

    fireEvent.click(screen.getByTestId("hero-chip-1"));

    expect(screen.queryByTestId("hero-search-input")).not.toBeInTheDocument();
  });
});
