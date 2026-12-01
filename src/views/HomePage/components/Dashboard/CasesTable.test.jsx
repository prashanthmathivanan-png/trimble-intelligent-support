import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import CasesTable from "./CasesTable.jsx";
import { BrowserRouter } from "react-router-dom";

// Define a mock navigate function
const mockNavigate = vi.fn();
const NotificationProvider = ({ children }) => children;

// Mock the useDrafts hook
const mockUseDrafts = vi.fn();

// Mock useCases hook for notification-refresh tests
const mockSoftRefresh = vi.fn();
const mockUseCases = vi.fn();
const mockFindCaseByNumber = vi.fn();
const { mockShouldShowCases } = vi.hoisted(() => ({
  mockShouldShowCases: vi.fn(),
}));

// Mock dependencies
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("./hooks/useDrafts", () => ({
  useDrafts: () => mockUseDrafts(),
}));

vi.mock("./hooks/useCases", () => ({
  useCases: (...args) => mockUseCases(...args),
}));

vi.mock("./utils/findCaseByNumber", () => ({
  findCaseByNumber: (...args) => mockFindCaseByNumber(...args),
}));

const APP_OPENED_AT = "2026-01-01T08:00:00.000Z";
const SUBMITTED_AFTER_OPEN = "2026-01-01T09:00:00.000Z";
const SUBMITTED_BEFORE_OPEN = "2026-01-01T07:00:00.000Z";
const mockGetAppOpenedAt = vi.fn(() => APP_OPENED_AT);

vi.mock("../../../../services/NotificationsService/notificationsService", () => ({
  NotificationsService: {
    getAppOpenedAt: (...args) => mockGetAppOpenedAt(...args),
  },
}));

vi.mock("./utils/caseOperations", async (importOriginal) => {
  const actual = await importOriginal();
  mockShouldShowCases.mockImplementation((filters) => actual.shouldShowCases(filters));
  return {
    ...actual,
    shouldShowCases: (...args) => mockShouldShowCases(...args),
  };
});

// Mock notification hook
const mockNotificationState = { current: {} };
const mockTrackSubmittingDraft = vi.fn();
const mockUntrackSubmittingDraft = vi.fn();

vi.mock("../../../../providers/useNotifications", () => ({
  useNotifications: () => ({
    state: mockNotificationState.current,
    trackSubmittingDraft: mockTrackSubmittingDraft,
    untrackSubmittingDraft: mockUntrackSubmittingDraft,
  }),
}));

// Mock data
const mockTableData = [
  {
    caseNumber: "12345",
    requestType: "Product Replacement",
    progress: 75,
    status: "Inprogress",
    serialNumber: "SN78901234",
    partNumber: "PN-X500-001",
    productDescription: "Wireless Headphones Model X-500",
    subject: "Defective right ear speaker",
    dateTime: "2023-08-15T14:30:45",
  },
  {
    caseNumber: "12346",
    requestType: "Software Update",
    progress: 50,
    status: "Open",
    serialNumber: "SN78901235",
    partNumber: "PN-Y300-002",
    productDescription: "Smartphone Model Y-300",
    subject: "Update to latest OS version",
    dateTime: "2023-08-16T10:15:30",
  },
];

describe("CasesTable Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockNotificationState.current = {
      latestPollCaseNumbers: [],
      completedDrafts: [],
      submittingDraftIds: [],
    };

    mockUseDrafts.mockReturnValue({
      tableData: mockTableData,
      loading: false,
      error: null,
      refresh: vi.fn(),
    });

    mockUseCases.mockReturnValue({
      data: mockTableData,
      loading: false,
      error: null,
      hasNext: false,
      hasPrevious: false,
      isAtFirstPage: true,
      loadMore: vi.fn(),
      loadPrevious: vi.fn(),
      refresh: vi.fn(),
      softRefresh: mockSoftRefresh,
    });
  });

  it("should render the cases table with action buttons", () => {
    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(screen.getByText("Sort")).toBeInTheDocument();
  });

  it("should display loading state when data is being fetched", () => {
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: true,
      error: null,
      refresh: vi.fn(),
    });

    mockUseCases.mockReturnValue({
      data: [],
      loading: true,
      error: null,
      hasNext: false,
      hasPrevious: false,
      isAtFirstPage: true,
      loadMore: vi.fn(),
      loadPrevious: vi.fn(),
      refresh: vi.fn(),
      softRefresh: mockSoftRefresh,
    });

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    const loader = container.querySelector(".cases-table-loading");
    expect(loader).toBeInTheDocument();
  });

  it("should display error state when fetch fails", () => {
    const mockRefresh = vi.fn();
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: false,
      error: "Failed to fetch drafts",
      refresh: mockRefresh,
    });

    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    expect(screen.getByText(/Oops, Could not load cases/i)).toBeInTheDocument();
    expect(screen.getByText(/Please try again by refreshing the page/i)).toBeInTheDocument();
  });

  it("should display error message in error container", () => {
    const mockRefresh = vi.fn();
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: false,
      error: "Failed to fetch drafts",
      refresh: mockRefresh,
    });

    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    const errorContainer = document.querySelector(".cases-table-error");
    expect(errorContainer).toBeInTheDocument();
  });

  it("should render table with data when loaded successfully", () => {
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    // The table should be rendered (checking for the content class)
    const tableContent = container.querySelector(".cases-table-content");
    expect(tableContent).toBeInTheDocument();
  });

  it("should handle empty data gracefully", () => {
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: false,
      error: null,
      refresh: vi.fn(),
    });

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    // Should still render the table content
    const tableContent = container.querySelector(".cases-table-content");
    expect(tableContent).toBeInTheDocument();
  });

  const mockTableAtBottom = (tableContent) => {
    Object.defineProperty(tableContent, "scrollHeight", { configurable: true, value: 500 });
    Object.defineProperty(tableContent, "clientHeight", { configurable: true, value: 500 });
    Object.defineProperty(tableContent, "scrollTop", { configurable: true, value: 0 });
  };

  it("loads more cases on vertical wheel at the bottom", () => {
    const loadMore = vi.fn();
    mockUseCases.mockReturnValue({
      data: mockTableData,
      loading: false,
      error: null,
      hasNext: true,
      hasPrevious: false,
      isAtFirstPage: true,
      loadMore,
      loadPrevious: vi.fn(),
      refresh: vi.fn(),
      softRefresh: mockSoftRefresh,
    });

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    const tableContent = container.querySelector(".cases-table-content");
    mockTableAtBottom(tableContent);
    fireEvent.wheel(tableContent, { deltaY: 120, deltaX: 0 });

    expect(loadMore).toHaveBeenCalled();
  });

  it("does not load more cases on shift+wheel or horizontal pan", () => {
    const loadMore = vi.fn();
    mockUseCases.mockReturnValue({
      data: mockTableData,
      loading: false,
      error: null,
      hasNext: true,
      hasPrevious: false,
      isAtFirstPage: true,
      loadMore,
      loadPrevious: vi.fn(),
      refresh: vi.fn(),
      softRefresh: mockSoftRefresh,
    });

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    const tableContent = container.querySelector(".cases-table-content");
    mockTableAtBottom(tableContent);

    fireEvent.wheel(tableContent, { deltaY: 120, deltaX: 0, shiftKey: true });
    fireEvent.wheel(tableContent, { deltaX: 120, deltaY: 0 });

    expect(loadMore).not.toHaveBeenCalled();
  });
});

describe("CasesTable - Notification-driven refresh", () => {
  let mockRefreshDrafts;
  let mockRefreshFailedDrafts;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    mockRefreshDrafts = vi.fn();
    mockRefreshFailedDrafts = vi.fn().mockResolvedValue(true);
    mockFindCaseByNumber.mockResolvedValue({ found: true });
    mockSoftRefresh.mockResolvedValue(true);
    mockShouldShowCases.mockReturnValue(true);
    mockGetAppOpenedAt.mockReturnValue(APP_OPENED_AT);

    mockNotificationState.current = {
      latestPollCaseNumbers: [],
      completedDrafts: [],
      submittingDraftIds: [],
    };

    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: false,
      error: null,
      refresh: mockRefreshDrafts,
      refreshFailedDrafts: mockRefreshFailedDrafts,
    });

    mockUseCases.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      hasNext: false,
      hasPrevious: false,
      isAtFirstPage: true,
      loadMore: vi.fn(),
      loadPrevious: vi.fn(),
      refresh: vi.fn(),
      softRefresh: mockSoftRefresh,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should trigger softRefresh after 2s debounce when latestPollCaseNumbers arrives", async () => {
    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001"],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    expect(mockSoftRefresh).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).toHaveBeenCalledWith();
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
  });

  it("should resolve completed draft via findCaseByNumber then softRefresh without requiredCaseNumbers", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledWith("CASE-001");
    expect(mockRefreshDrafts).toHaveBeenCalled();
    expect(mockSoftRefresh).toHaveBeenCalledWith();
    expect(mockSoftRefresh).not.toHaveBeenCalledWith(
      expect.objectContaining({ requiredCaseNumbers: expect.anything() })
    );
  });

  it("should retry findCaseByNumber then refresh when case becomes available", async () => {
    mockFindCaseByNumber
      .mockResolvedValueOnce({ found: false })
      .mockResolvedValueOnce({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledTimes(1);
    expect(mockRefreshDrafts).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledTimes(2);
    expect(mockRefreshDrafts).toHaveBeenCalled();
    expect(mockSoftRefresh).toHaveBeenCalledWith();
  });

  it("should stop after first attempt plus 2 retries when case never found", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: false });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledTimes(3);
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("removes unresolved cases after max retries and does not retry on later signals", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: false });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
      lastPollTime: "2026-01-01T00:00:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledTimes(3);
    mockFindCaseByNumber.mockClear();

    // Unrelated later signal while the same completed draft is still in state
    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
      failedDrafts: [{ draftId: "DRAFT-FAILED-OTHER", error: "Timeout" }],
      lastPollTime: "2026-01-01T00:10:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(mockFindCaseByNumber).not.toHaveBeenCalled();
    expect(mockRefreshFailedDrafts).toHaveBeenCalledWith(["DRAFT-FAILED-OTHER"]);
  });

  it("dedupes duplicate completedDrafts with the same caseNumber to one find and one refresh", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
        {
          draftId: "DRAFT-2",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledTimes(1);
    expect(mockFindCaseByNumber).toHaveBeenCalledWith("CASE-001");
    expect(mockRefreshDrafts).toHaveBeenCalledTimes(1);
    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
  });

  it("refreshes drafts and cases once when multiple distinct cases resolve together", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
        {
          draftId: "DRAFT-2",
          caseNumber: "CASE-002",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledTimes(2);
    expect(mockRefreshDrafts).toHaveBeenCalledTimes(1);
    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
  });

  it("unlocks drafts without softRefresh when cases filter is hidden", async () => {
    mockShouldShowCases.mockReturnValue(false);
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledWith("CASE-001");
    expect(mockRefreshDrafts).toHaveBeenCalledTimes(1);
    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("resolves completed draft when submittedAt is after app opened-at", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledWith("CASE-001");
    expect(mockRefreshDrafts).toHaveBeenCalled();
    expect(mockSoftRefresh).toHaveBeenCalledWith();
  });

  it("skips findCaseByNumber when submittedAt is before app opened-at", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-OLD",
          caseNumber: "CASE-OLD",
          submittedAt: SUBMITTED_BEFORE_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).not.toHaveBeenCalled();
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("skips findCaseByNumber when submittedAt is missing", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [{ draftId: "DRAFT-1", caseNumber: "CASE-001" }],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).not.toHaveBeenCalled();
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("skips findCaseByNumber when submittedAt is an invalid datetime string", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: "not-a-date",
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).not.toHaveBeenCalled();
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("skips findCaseByNumber when appOpenedAt is an invalid datetime string", async () => {
    mockGetAppOpenedAt.mockReturnValue("not-a-date");
    mockFindCaseByNumber.mockResolvedValue({ found: true });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).not.toHaveBeenCalled();
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("should selectively refresh failed drafts when failedDrafts notification arrives", async () => {
    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      failedDrafts: [{ draftId: "DRAFT-FAILED-1", error: "Timeout" }],
      lastPollTime: "2026-01-01T00:00:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockRefreshFailedDrafts).toHaveBeenCalledWith(["DRAFT-FAILED-1"]);
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("should still selectively refresh failed drafts when completed draft case is not found yet", async () => {
    mockFindCaseByNumber.mockResolvedValue({ found: false });

    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      completedDrafts: [
        {
          draftId: "DRAFT-OK",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
      failedDrafts: [{ draftId: "DRAFT-FAILED-1", error: "Timeout" }],
      lastPollTime: "2026-01-01T00:00:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockFindCaseByNumber).toHaveBeenCalledWith("CASE-001");
    expect(mockRefreshDrafts).not.toHaveBeenCalled();
    expect(mockRefreshFailedDrafts).toHaveBeenCalledWith(["DRAFT-FAILED-1"]);
  });

  it("should NOT trigger softRefresh when signals are empty", async () => {
    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("should debounce rapid signals into a single refresh", async () => {
    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001"],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001", "CASE-002"],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
  });

  it("should dedup same latestPollCaseNumbers with same lastPollTime across renders", async () => {
    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001"],
      lastPollTime: "2026-01-01T00:00:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
    mockSoftRefresh.mockClear();

    // Same case numbers + same lastPollTime = deduplicated
    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: [...["CASE-001"]],
      lastPollTime: "2026-01-01T00:00:00Z",
      completedDrafts: [],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).not.toHaveBeenCalled();
  });

  it("should refresh when same latestPollCaseNumbers arrives with new lastPollTime", async () => {
    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001"],
      lastPollTime: "2026-01-01T00:00:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
    mockSoftRefresh.mockClear();

    // Same case numbers but new lastPollTime = new activity, should refresh
    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001"],
      lastPollTime: "2026-01-01T00:15:00Z",
      completedDrafts: [],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
  });

  it("should reset dedupe when latestPollCaseNumbers clears and allow same case later", async () => {
    const { rerender } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001"],
      lastPollTime: "2026-01-01T00:00:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
    mockSoftRefresh.mockClear();

    // Notifications clear
    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: [],
      completedDrafts: [],
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    // Same case number reappears with same poll time — should still refresh because ref was reset
    mockNotificationState.current = {
      ...mockNotificationState.current,
      latestPollCaseNumbers: ["CASE-001"],
      lastPollTime: "2026-01-01T00:00:00Z",
    };

    rerender(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockSoftRefresh).toHaveBeenCalledTimes(1);
  });

  it("should not re-track a draft that is in completedDrafts", () => {
    mockUseDrafts.mockReturnValue({
      tableData: [{ draftId: "DRAFT-1", isSubmitting: true }],
      loading: false,
      error: null,
      refresh: mockRefreshDrafts,
      refreshFailedDrafts: mockRefreshFailedDrafts,
    });

    mockNotificationState.current = {
      latestPollCaseNumbers: [],
      completedDrafts: [
        {
          draftId: "DRAFT-1",
          caseNumber: "CASE-001",
          submittedAt: SUBMITTED_AFTER_OPEN,
        },
      ],
      submittingDraftIds: [],
    };

    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    expect(mockTrackSubmittingDraft).not.toHaveBeenCalled();
  });

  it("should keep tracking submitting drafts from unfiltered draftData when not shown in processed table", () => {
    mockUseDrafts.mockReturnValue({
      tableData: [{ draftId: "DRAFT-HIDDEN", isSubmitting: true, requestType: "Submitting..." }],
      loading: false,
      error: null,
      refresh: mockRefreshDrafts,
      refreshFailedDrafts: mockRefreshFailedDrafts,
    });

    // Not on first page → drafts omitted from processedTableData, but still in draftData
    mockUseCases.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      hasNext: false,
      hasPrevious: true,
      isAtFirstPage: false,
      loadMore: vi.fn(),
      loadPrevious: vi.fn(),
      refresh: vi.fn(),
      softRefresh: mockSoftRefresh,
    });

    mockNotificationState.current = {
      latestPollCaseNumbers: [],
      completedDrafts: [],
      submittingDraftIds: [],
    };

    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    expect(mockTrackSubmittingDraft).toHaveBeenCalledWith("DRAFT-HIDDEN");
  });

  it("renders dashboard scope insight without toolbar switcher", () => {
    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>
    );

    expect(screen.queryByTestId("dashboard-scope-switcher")).not.toBeInTheDocument();
    expect(screen.getByTestId("dashboard-scope-insight")).toBeInTheDocument();
  });
});
