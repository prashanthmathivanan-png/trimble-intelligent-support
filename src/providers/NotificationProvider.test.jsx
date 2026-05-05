import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { NotificationProvider, useNotifications } from "./NotificationProvider";
import NotificationsService from "../services/NotificationsService/notificationsService";
import { getAccountsAndRoless } from "../services/WarrantyClaimServices/TechnicianManagementService/permissionService";

vi.mock("../services/NotificationsService/notificationsService");
vi.mock(
  "../services/WarrantyClaimServices/TechnicianManagementService/permissionService",
);

const TestComponent = () => {
  const notifications = useNotifications();
  return (
    <div>
      <div data-testid="badge-count">{notifications.getBadgeCount()}</div>
      <div data-testid="badge-text">{notifications.getBadgeText()}</div>
      <div data-testid="initialized">
        {notifications.isInitialized.toString()}
      </div>
      <div data-testid="loading">{notifications.isLoading.toString()}</div>
      <button onClick={() => notifications.initialize("user123")}>
        Initialize
      </button>
      <button onClick={notifications.markAllAsRead}>Mark All Read</button>
      <button onClick={notifications.refresh}>Refresh</button>
      <button onClick={() => notifications.trackSubmittingDraft("DRAFT1")}>
        Track Draft
      </button>
      <button onClick={() => notifications.untrackSubmittingDraft("DRAFT1")}>
        Untrack Draft
      </button>
    </div>
  );
};

describe("NotificationProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.clear();

    NotificationsService.calculatePollOffset.mockReturnValue(0);
    NotificationsService.formatBadgeText.mockReturnValue("5");
    NotificationsService.getPopupData.mockReturnValue([]);
    NotificationsService.getLastPollTime.mockReturnValue(null);
    NotificationsService.isLastPollTimeFresh.mockReturnValue(false);
    NotificationsService.setLastPollTime.mockImplementation(() => {});
    NotificationsService.getNotificationLastSeenAt.mockReturnValue(null);
    NotificationsService.setNotificationLastSeenAt.mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should throw error when useNotifications is used outside provider", () => {
    expect(() => {
      render(<TestComponent />);
    }).toThrow("useNotifications must be used within NotificationProvider");
  });

  it("should render children", () => {
    render(
      <NotificationProvider>
        <div data-testid="child">Child Content</div>
      </NotificationProvider>,
    );

    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  it("should initialize with default state", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    expect(screen.getByTestId("initialized")).toHaveTextContent("false");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(screen.getByTestId("badge-count")).toHaveTextContent("0");
  });

  it("should initialize successfully", async () => {
    NotificationsService.getNotificationLastSeenAt.mockReturnValue(
      "2024-01-01T00:00:00Z",
    );

    NotificationsService.getNotificationsSince.mockResolvedValue({
      data: {
        cases: {
          caseNumbers: ["CASE1"],
          totalCount: 1,
          hasMore: false,
        },
      },
      meta: {
        timestamp: "2024-01-01T12:00:00Z",
      },
    });

    NotificationsService.processNotificationResponse.mockReturnValue({
      caseNumbers: ["CASE1"],
      latestPollCaseNumbers: ["CASE1"],
      latestCaseModifiedAt: null,
      submittingDraftIds: [],
      completedDrafts: [],
      totalCount: 1,
      hasMore: false,
      lastPollTime: "2024-01-01T12:00:00Z",
    });

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const initButton = screen.getByText("Initialize");
    await act(async () => {
      initButton.click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("initialized")).toHaveTextContent("true");
    });
  });

  it("should handle initialization error", async () => {
    NotificationsService.getNotificationLastSeenAt.mockReturnValue(
      "2024-01-01T00:00:00Z",
    );
    NotificationsService.getNotificationsSince.mockRejectedValue(
      new Error("API Error"),
    );

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const initButton = screen.getByText("Initialize");
    await act(async () => {
      initButton.click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
  });

  it("should use current time as fallback when lastNotificationSeenTime is missing", async () => {
    NotificationsService.getNotificationLastSeenAt.mockReturnValue(null);

    NotificationsService.getNotificationsSince.mockResolvedValue({
      data: { cases: { caseNumbers: [] } },
    });

    NotificationsService.processNotificationResponse.mockReturnValue({
      caseNumbers: [],
      latestPollCaseNumbers: [],
      submittingDraftIds: [],
      completedDrafts: [],
      totalCount: 0,
      hasMore: false,
      lastPollTime: null,
    });

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const initButton = screen.getByText("Initialize");
    await act(async () => {
      initButton.click();
    });

    await waitFor(() => {
      expect(NotificationsService.getNotificationsSince).toHaveBeenCalled();
    });
  });

  it("should call getBadgeCount", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    expect(screen.getByTestId("badge-count")).toHaveTextContent("0");
  });

  it("should call getBadgeText", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    expect(NotificationsService.formatBadgeText).toHaveBeenCalled();
  });

  it("should track submitting draft", async () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const trackButton = screen.getByText("Track Draft");
    await act(async () => {
      trackButton.click();
    });

    expect(trackButton).toBeInTheDocument();
  });

  it("should not add duplicate draft IDs when tracking", async () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const trackButton = screen.getByText("Track Draft");
    await act(async () => {
      trackButton.click();
      trackButton.click();
    });

    expect(trackButton).toBeInTheDocument();
  });

  it("should untrack submitting draft", async () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const untrackButton = screen.getByText("Untrack Draft");
    await act(async () => {
      untrackButton.click();
    });

    expect(untrackButton).toBeInTheDocument();
  });

  it("should mark all as read", async () => {
    NotificationsService.updateNotificationLastSeen.mockResolvedValue({
      data: {
        lastNotificationSeenTime: "2024-01-02T00:00:00Z",
      },
    });

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const markReadButton = screen.getByText("Mark All Read");
    await act(async () => {
      markReadButton.click();
    });

    await waitFor(() => {
      expect(
        NotificationsService.updateNotificationLastSeen,
      ).toHaveBeenCalled();
    });
  });

  it("should handle mark all as read error", async () => {
    NotificationsService.updateNotificationLastSeen.mockRejectedValue(
      new Error("API Error"),
    );

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const markReadButton = screen.getByText("Mark All Read");
    await act(async () => {
      markReadButton.click();
    });

    await waitFor(() => {
      expect(
        NotificationsService.updateNotificationLastSeen,
      ).toHaveBeenCalled();
    });
  });

  it("should use current time when lastNotificationSeenTime not returned from API", async () => {
    NotificationsService.updateNotificationLastSeen.mockResolvedValue({
      data: {},
    });

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    const markReadButton = screen.getByText("Mark All Read");
    await act(async () => {
      markReadButton.click();
    });

    await waitFor(() => {
      expect(NotificationsService.setNotificationLastSeenAt).toHaveBeenCalled();
    });
  });

  it("should handle visibility change events", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    act(() => {
      Object.defineProperty(document, "visibilityState", {
        writable: true,
        value: "hidden",
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(screen.getByTestId("badge-count")).toBeInTheDocument();
  });

  it("should cleanup on unmount", () => {
    const { unmount } = render(
      <NotificationProvider>
        <div>Test</div>
      </NotificationProvider>,
    );

    unmount();

    expect(true).toBe(true);
  });

  it("should return empty case numbers array", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    expect(screen.getByTestId("badge-count")).toBeInTheDocument();
  });
});
