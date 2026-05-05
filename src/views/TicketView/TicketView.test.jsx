import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import TicketView from "./TicketView";
import { CasesService } from "../../services/CaseManagementServices/casesService";
import { mapCaseResponseToFormData } from "../../services/DataMappers/caseDataMapper";
import { useMachine } from "@xstate/react";

vi.mock("../../services/CaseManagementServices/casesService");
vi.mock("../../services/DataMappers/caseDataMapper");
vi.mock("@xstate/react");
vi.mock("../../components/common/Navbar/Navbar", () => ({
  default: () => <div data-testid="navbar">Navbar</div>,
}));
vi.mock("./components/TicketHeader/TicketHeader", () => ({
  default: ({ ticketData }) => (
    <div data-testid="ticket-header" data-case-id={ticketData?.caseId}>
      TicketHeader
    </div>
  ),
}));
vi.mock("./components/TicketComments/TicketComments", () => ({
  default: ({ caseNumber, isDisabled }) => (
    <div
      data-testid="ticket-comments"
      data-case-number={caseNumber}
      data-disabled={isDisabled}
    >
      TicketComments
    </div>
  ),
}));
vi.mock("./components/TicketTimeline/TicketTimeline", () => ({
  default: () => <div data-testid="ticket-timeline">TicketTimeline</div>,
}));
vi.mock("./components/TicketReview/TicketReview", () => ({
  default: ({ state, send, loading }) => (
    <div
      data-testid="ticket-review"
      data-loading={loading}
      data-has-state={!!state}
      data-has-send={!!send}
    >
      TicketReview
    </div>
  ),
}));
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcLoader: ({ size, color, variant, slot, "aria-label": ariaLabel }) => (
    <div
      data-testid="modus-wc-loader"
      data-size={size}
      data-color={color}
      data-variant={variant}
      data-slot={slot}
      aria-label={ariaLabel}
    >
      Loading
    </div>
  ),
  ModusWcSwitch: ({ size, onInputChange }) => (
    <button
      data-testid="modus-wc-switch"
      data-size={size}
      onClick={onInputChange}
    >
      Switch
    </button>
  ),
  ModusWcTypography: ({ children, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
}));

describe("TicketView", () => {
  const mockSend = vi.fn();
  const mockState = { context: { formData: {} } };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});

    useMachine.mockReturnValue([mockState, mockSend]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderWithRouter = (caseId) => {
    return render(
      <MemoryRouter
        initialEntries={[{ pathname: "/ticket", state: { caseId } }]}
      >
        <Routes>
          <Route path="/ticket" element={<TicketView />} />
          <Route path="/home" element={<div>Home</div>} />
        </Routes>
      </MemoryRouter>,
    );
  };

  it("should redirect to home when no caseId provided", () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: "/ticket" }]}>
        <Routes>
          <Route path="/ticket" element={<TicketView />} />
          <Route
            path="/home"
            element={<div data-testid="home-page">Home</div>}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("home-page")).toBeInTheDocument();
  });

  it("should show loading state initially", async () => {
    CasesService.getCaseById.mockImplementation(() => new Promise(() => {}));

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByTestId("modus-wc-loader")).toBeInTheDocument();
    });
  });

  it("should fetch case data on mount", async () => {
    const mockCaseResponse = {
      caseId: "CASE123",
      subject: "Test Case",
    };
    const mockMappedData = {
      productInformation: { serialNumber: "SN123" },
      problemDescription: { description: "Issue" },
      requestor: {},
      expenses: {},
    };

    CasesService.getCaseById.mockResolvedValue(mockCaseResponse);
    mapCaseResponseToFormData.mockReturnValue(mockMappedData);

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(CasesService.getCaseById).toHaveBeenCalledWith("CASE123");
    });

    expect(mapCaseResponseToFormData).toHaveBeenCalledWith(mockCaseResponse);
  });

  it("should send LOAD_TICKET_DATA event to machine", async () => {
    const mockCaseResponse = { caseId: "CASE123" };
    const mockMappedData = {
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    };

    CasesService.getCaseById.mockResolvedValue(mockCaseResponse);
    mapCaseResponseToFormData.mockReturnValue(mockMappedData);

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(mockSend).toHaveBeenCalledWith({
        type: "LOAD_TICKET_DATA",
        data: mockMappedData,
        ticketId: "CASE123",
      });
    });
  });

  it("should display error message on fetch failure", async () => {
    CasesService.getCaseById.mockRejectedValue(
      new Error("Failed to fetch case"),
    );

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(
        screen.getByText("Oops, could not load case data"),
      ).toBeInTheDocument();
    });
  });

  it("should render navbar in all states", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByTestId("navbar")).toBeInTheDocument();
    });
  });

  it("should display case number in title", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByText("Case #CASE123")).toBeInTheDocument();
    });
  });

  it("should display MTP case number when origin is MTP", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      origin: "MTP",
      mtpCaseNumber: "MTP456",
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByText(/MTP456/)).toBeInTheDocument();
    });
  });

  it("should display N/A when MTP origin but no MTP case number", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      origin: "MTP",
      mtpCaseNumber: null,
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByText(/N\/A/)).toBeInTheDocument();
    });
  });

  it("should display status badge", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      externalCaseStatus: "Open",
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByText("Open")).toBeInTheDocument();
    });
  });

  it("should render TicketHeader by default", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByTestId("ticket-header")).toBeInTheDocument();
    });
  });

  it("should render TicketComments with correct props", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      origin: "MTP",
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      const comments = screen.getByTestId("ticket-comments");
      expect(comments).toHaveAttribute("data-case-number", "CASE123");
      expect(comments).toHaveAttribute("data-disabled", "true");
    });
  });

  it("should enable comments when origin is not MTP", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      origin: "Other",
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      const comments = screen.getByTestId("ticket-comments");
      expect(comments).toHaveAttribute("data-disabled", "false");
    });
  });

  it("should render TicketTimeline", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByTestId("ticket-timeline")).toBeInTheDocument();
    });
  });

  it("should toggle to review mode when switch clicked", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByTestId("ticket-header")).toBeInTheDocument();
    });

    const switchButton = screen.getByTestId("modus-wc-switch");
    switchButton.click();

    await waitFor(() => {
      expect(screen.getByTestId("ticket-review")).toBeInTheDocument();
      expect(screen.queryByTestId("ticket-header")).not.toBeInTheDocument();
    });
  });

  it("should render three columns in grid", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    const { container } = renderWithRouter("CASE123");

    await waitFor(() => {
      const columns = container.querySelectorAll(".ticket-column");
      expect(columns).toHaveLength(3);
    });
  });
});
