import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
import TicketView from "./TicketView";
import { CasesService } from "../../services/CaseManagementServices/casesService";
import { mapCaseViewData } from "../../services/DataMappers/caseViewMapperResolver";
import { useMachine } from "@xstate/react";

const mapCaseResponseToFormData = mapCaseViewData;

vi.mock("../../services/CaseManagementServices/casesService");
vi.mock("../../services/DataMappers/caseViewMapperResolver");
vi.mock("@xstate/react");
vi.mock("../../components/common/Navbar/Navbar", () => ({
  default: () => <div data-testid="navbar">Navbar</div>,
}));
vi.mock("./components/TicketHeader/TicketHeader", () => ({
  default: ({ ticketData, caseType, headerSections, headerFields }) => (
    <div
      data-testid="ticket-header"
      data-case-id={ticketData?.caseId}
      data-case-type={caseType || ""}
      data-has-header-sections={!!headerSections}
      data-has-header-fields={!!headerFields}
    >
      TicketHeader
    </div>
  ),
}));
vi.mock("./components/TicketComments/TicketComments", () => ({
  default: ({ caseNumber, isDisabled }) => (
    <div data-testid="ticket-comments" data-case-number={caseNumber} data-disabled={isDisabled}>
      TicketComments
    </div>
  ),
}));
vi.mock("./components/TicketTimeline/TicketTimeline", () => ({
  default: () => <div data-testid="ticket-timeline">TicketTimeline</div>,
}));
vi.mock("./components/TicketReview/TicketReview", () => ({
  default: ({ state, send, loading, caseTypeKey }) => (
    <div
      data-testid="ticket-review"
      data-loading={loading}
      data-has-state={!!state}
      data-has-send={!!send}
      data-case-type-key={caseTypeKey}
    >
      TicketReview
    </div>
  ),
}));
vi.mock("./components/ExportCasePdfButton/ExportCasePdfButton", () => ({
  default: () => (
    <button type="button" data-testid="export-case-pdf-button">
      Export PDF
    </button>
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
    <button data-testid="modus-wc-switch" data-size={size} onClick={onInputChange}>
      Switch
    </button>
  ),
  ModusWcTypography: ({ children, size, weight }) => (
    <div data-testid="modus-wc-typography" data-size={size} data-weight={weight}>
      {children}
    </div>
  ),
  ModusWcButton: ({ children, onButtonClick, ariaLabel, size, variant, shape, color }) => (
    <button
      type="button"
      data-testid="back-to-dashboard-button"
      aria-label={ariaLabel}
      data-size={size}
      data-variant={variant}
      data-shape={shape}
      data-color={color}
      onClick={onButtonClick}
    >
      {children}
    </button>
  ),
  ModusWcIcon: ({ name, size }) => (
    <span data-testid="modus-wc-icon" data-name={name} data-size={size} />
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

  // Accepts either a plain caseType string (legacy Service Support tests) or
  // an extra-state object (e.g. `{ caseType: "RMA Repair" }`) as the second arg.
  const renderWithRouter = (caseId, caseTypeOrExtraState) => {
    const extraState =
      typeof caseTypeOrExtraState === "string"
        ? { caseType: caseTypeOrExtraState }
        : caseTypeOrExtraState || {};
    const pathname = caseId ? `/ticket-view/${encodeURIComponent(caseId)}` : "/ticket-view";
    return render(
      <MemoryRouter initialEntries={[{ pathname, state: extraState }]}>
        <Routes>
          <Route path="/ticket-view" element={<Navigate to="/home" replace />} />
          <Route path="/ticket-view/:caseId" element={<TicketView />} />
          <Route path="/home" element={<div>Home</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  it("should redirect to home when no caseId provided", () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: "/ticket-view" }]}>
        <Routes>
          <Route path="/ticket-view" element={<Navigate to="/home" replace />} />
          <Route path="/ticket-view/:caseId" element={<TicketView />} />
          <Route path="/home" element={<div data-testid="home-page">Home</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("home-page")).toBeInTheDocument();
  });

  it("should decode encoded case numbers from the path", async () => {
    const caseNumber = "CASE/001 A";
    const mockMappedData = {
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    };

    CasesService.getCaseById.mockResolvedValue({ caseId: caseNumber });
    mapCaseResponseToFormData.mockReturnValue(mockMappedData);

    render(
      <MemoryRouter
        initialEntries={[{ pathname: `/ticket-view/${encodeURIComponent(caseNumber)}` }]}
      >
        <Routes>
          <Route path="/ticket-view/:caseId" element={<TicketView />} />
          <Route path="/home" element={<div>Home</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(CasesService.getCaseById).toHaveBeenCalledWith(caseNumber);
    });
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

    expect(mapCaseResponseToFormData).toHaveBeenCalledWith(mockCaseResponse, undefined);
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
        sections: ["productInformation", "problemDescription", "requestor", "expenses"],
      });
    });
  });

  it("should display error message on fetch failure", async () => {
    CasesService.getCaseById.mockRejectedValue(new Error("Failed to fetch case"));

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByText("Oops, could not load case data")).toBeInTheDocument();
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

  it("should display technical support title when caseType is Support Case", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Support Case",
      basicInformation: {},
      problem: {},
      contact: {},
    });

    renderWithRouter("CASE123", "Support Case");

    await waitFor(() => {
      expect(screen.getByText("Technical Support Case #CASE123")).toBeInTheDocument();
    });
  });

  it("should pass canonical support ticket type to TicketHeader", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Support Case",
      basicInformation: {},
      problem: {},
      contact: {},
    });

    renderWithRouter("CASE123", "Support Case");

    await waitFor(() => {
      const header = screen.getByTestId("ticket-header");
      expect(header).toHaveAttribute("data-case-type", "Support Ticket");
    });
  });

  it("should navigate to home when Back to Dashboard is activated", async () => {
    const user = userEvent.setup();
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    const backButton = await screen.findByRole("button", { name: "Back to Dashboard" });
    expect(backButton).toHaveAttribute("data-size", "sm");
    expect(backButton).toHaveAttribute("data-variant", "borderless");
    expect(backButton).toHaveAttribute("data-color", "primary");

    await user.click(backButton);

    expect(screen.getByText("Home")).toBeInTheDocument();
  });

  it("should display warranty claim title in header", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Dealer Warranty Claim",
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    });

    renderWithRouter("CASE123");

    await waitFor(() => {
      expect(screen.getByText("Warranty Claim Case #CASE123")).toBeInTheDocument();
    });
  });

  it("should display administrative support title in header", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Administrative Assistance",
      serviceProblem: {},
      serviceContact: {},
    });

    renderWithRouter("CASE123", "Service Support Case");

    await waitFor(() => {
      expect(screen.getByText("Administrative Support Case #CASE123")).toBeInTheDocument();
    });
  });

  it("should display repair service support title in header", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Repair Assistance",
      repairProductInfo: {},
      repairProblem: {},
      serviceContact: {},
    });

    renderWithRouter("CASE123", "Service Support Case");

    await waitFor(() => {
      expect(screen.getByText("Repair Service Support Case #CASE123")).toBeInTheDocument();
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
      expect(screen.getByTestId("export-case-pdf-button")).toBeInTheDocument();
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

  it("should enable comments when origin is TIS", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      origin: "TIS",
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

  it("should disable comments for warranty claims when origin is not TIS", async () => {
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
      expect(comments).toHaveAttribute("data-disabled", "true");
    });
  });

  it("should disable comments for administrative assistance when origin is MTP", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Administrative Assistance",
      origin: "MTP",
      serviceProblem: {},
      serviceContact: {},
    });

    renderWithRouter("CASE123", "Service Support Case");

    await waitFor(() => {
      const comments = screen.getByTestId("ticket-comments");
      expect(comments).toHaveAttribute("data-disabled", "true");
    });
  });

  it("should enable comments for non-warranty cases when origin is not MTP", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Repair Assistance",
      origin: "Other",
      repairProductInfo: {},
      repairProblem: {},
      serviceContact: {},
    });

    renderWithRouter("CASE123", "Service Support Case");

    await waitFor(() => {
      const comments = screen.getByTestId("ticket-comments");
      expect(comments).toHaveAttribute("data-disabled", "false");
    });
  });

  it("should enable comments for support tickets when origin is not MTP", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Support Ticket",
      origin: "Other",
      basicInformation: {},
      problem: {},
      contact: {},
    });

    renderWithRouter("CASE123", "Support Ticket");

    await waitFor(() => {
      const comments = screen.getByTestId("ticket-comments");
      expect(comments).toHaveAttribute("data-disabled", "false");
    });
  });

  it("should disable comments for support tickets when origin is MTP", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Support Ticket",
      origin: "MTP",
      basicInformation: {},
      problem: {},
      contact: {},
    });

    renderWithRouter("CASE123", "Support Ticket");

    await waitFor(() => {
      const comments = screen.getByTestId("ticket-comments");
      expect(comments).toHaveAttribute("data-disabled", "true");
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

  it("should pass mapped case type to TicketHeader", async () => {
    CasesService.getCaseById.mockResolvedValue({});
    mapCaseResponseToFormData.mockReturnValue({
      caseType: "Repair Assistance",
      repairProductInfo: {},
      repairProblem: {},
      serviceContact: {},
    });

    renderWithRouter("CASE123", "Service Support Case");

    await waitFor(() => {
      const header = screen.getByTestId("ticket-header");
      expect(header).toHaveAttribute("data-case-type", "Repair Assistance");
    });
  });

  describe("RMA case type", () => {
    it("should resolve RMA family section components for RMA Repair via caseTypeKey", async () => {
      CasesService.getCaseById.mockResolvedValue({ caseNumber: "CASE900", data: {} });
      mapCaseResponseToFormData.mockReturnValue({
        caseType: "RMA Repair",
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      });

      renderWithRouter("CASE900", { caseType: "RMA Repair" });

      const switchButton = await screen.findByTestId("modus-wc-switch");
      switchButton.click();

      await waitFor(() => {
        expect(screen.getByTestId("ticket-review")).toHaveAttribute(
          "data-case-type-key",
          "rmaDefectivePart"
        );
      });
    });

    it("should resolve RMA family section components for RMA Replacement via caseTypeKey", async () => {
      CasesService.getCaseById.mockResolvedValue({ caseNumber: "CASE901", data: {} });
      mapCaseResponseToFormData.mockReturnValue({
        caseType: "RMA Replacement",
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      });

      renderWithRouter("CASE901", { caseType: "RMA Replacement" });

      const switchButton = await screen.findByTestId("modus-wc-switch");
      switchButton.click();

      await waitFor(() => {
        expect(screen.getByTestId("ticket-review")).toHaveAttribute(
          "data-case-type-key",
          "rmaDefectivePart"
        );
      });
    });

    it("should pass RMA header config to TicketHeader", async () => {
      CasesService.getCaseById.mockResolvedValue({ caseNumber: "CASE902", data: {} });
      mapCaseResponseToFormData.mockReturnValue({
        caseType: "RMA Repair",
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      });

      renderWithRouter("CASE902", { caseType: "RMA Repair" });

      await waitFor(() => {
        const header = screen.getByTestId("ticket-header");
        expect(header).toHaveAttribute("data-has-header-sections", "true");
        expect(header).toHaveAttribute("data-has-header-fields", "true");
      });
    });

    it("should enable comments for RMA cases when origin is not TIS or MTP", async () => {
      CasesService.getCaseById.mockResolvedValue({
        caseNumber: "CASE904",
        data: { origin: "Other" },
      });
      mapCaseResponseToFormData.mockReturnValue({
        caseType: "RMA Repair",
        origin: "Other",
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      });

      renderWithRouter("CASE904", { caseType: "RMA Repair" });

      await waitFor(() => {
        const comments = screen.getByTestId("ticket-comments");
        expect(comments).toHaveAttribute("data-disabled", "false");
      });
    });

    it("should disable comments for RMA cases when origin is MTP", async () => {
      CasesService.getCaseById.mockResolvedValue({
        caseNumber: "CASE906",
        data: { origin: "MTP" },
      });
      mapCaseResponseToFormData.mockReturnValue({
        caseType: "RMA Repair",
        origin: "MTP",
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      });

      renderWithRouter("CASE906", { caseType: "RMA Repair" });

      await waitFor(() => {
        const comments = screen.getByTestId("ticket-comments");
        expect(comments).toHaveAttribute("data-disabled", "true");
      });
    });

    it("should disable comments for non-RMA cases when origin is not TIS", async () => {
      CasesService.getCaseById.mockResolvedValue({
        caseNumber: "CASE905",
        data: { origin: "MTP" },
      });
      mapCaseResponseToFormData.mockReturnValue({
        origin: "MTP",
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      });

      renderWithRouter("CASE905", { caseType: "Dealer Warranty Claim" });

      await waitFor(() => {
        const comments = screen.getByTestId("ticket-comments");
        expect(comments).toHaveAttribute("data-disabled", "true");
      });
    });
  });
});
