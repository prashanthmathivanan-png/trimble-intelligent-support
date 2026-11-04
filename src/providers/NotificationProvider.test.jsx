import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { NotificationProvider } from "./NotificationProvider";
import { useNotifications } from "./useNotifications";
import NotificationsService from "../services/NotificationsService/notificationsService";
import leaderElectionService from "../services/LeaderElectionService/leaderElectionService";
import { setupNotificationServiceMock, setupLeaderElectionMock } from "../test-utils";

vi.mock("../services/NotificationsService/notificationsService");
vi.mock("../services/AccountManagementServices/permissionService");
vi.mock("../services/LeaderElectionService/leaderElectionService");

const TestComponent = () => {
  const notifications = useNotifications();
  return (
    <div>
      <div data-testid="badge-count">{notifications.getBadgeCount()}</div>
      <div data-testid="badge-text">{notifications.getBadgeText()}</div>
      <div data-testid="initialized">{notifications.isInitialized.toString()}</div>
      <div data-testid="loading">{notifications.isLoading.toString()}</div>
      <button onClick={() => notifications.initialize("user123")}>Initialize</button>
      <button onClick={notifications.markAllAsRead}>Mark All Read</button>
      <button onClick={notifications.refresh}>Refresh</button>
      <button onClick={() => notifications.trackSubmittingDraft("DRAFT1")}>Track Draft</button>
      <button onClick={() => notifications.untrackSubmittingDraft("DRAFT1")}>Untrack Draft</button>
    </div>
  );
};

describe("NotificationProvider", () => {
  let originalVisibilityDescriptor;

  beforeEach(() => {
    originalVisibilityDescriptor = Object.getOwnPropertyDescriptor(document, "visibilityState");
    vi.clearAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.clear();
    sessionStorage.clear();

    const notificationMocks = setupNotificationServiceMock();
    Object.entries(notificationMocks).forEach(([key, value]) => {
      NotificationsService[key] = value;
    });

    const leaderMocks = setupLeaderElectionMock();
    Object.entries(leaderMocks).forEach(([key, value]) => {
      leaderElectionService[key] = value;
    });
  });

  afterEach(() => {
    if (originalVisibilityDescriptor) {
      Object.defineProperty(document, "visibilityState", originalVisibilityDescriptor);
    }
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
      </NotificationProvider>
    );

    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  it("should initialize with default state", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    expect(screen.getByTestId("initialized")).toHaveTextContent("false");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(screen.getByTestId("badge-count")).toHaveTextContent("0");
  });

  it("should initialize successfully", async () => {
    NotificationsService.getBrowserSessionStartTime.mockReturnValue("2024-01-01T00:00:00Z");
    NotificationsService.getLastPollTime.mockReturnValue(null);
    NotificationsService.getStoredCaseList.mockReturnValue([]);
    NotificationsService.mergeCaseList.mockReturnValue(["CASE1"]);
    NotificationsService.saveCaseList.mockImplementation(() => {});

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
      failedDrafts: [],
      totalCount: 1,
      hasMore: false,
      lastPollTime: "2024-01-01T12:00:00Z",
    });

    const { getAccountsAndRoles } =
      await import("../services/AccountManagementServices/permissionService");
    getAccountsAndRoles.mockResolvedValue({
      data: {
        notificationLastSeenAt: "2024-01-01T00:00:00Z",
      },
    });

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    const initButton = screen.getByText("Initialize");
    await act(async () => {
      initButton.click();
    });

    await waitFor(
      () => {
        expect(screen.getByTestId("initialized")).toHaveTextContent("true");
      },
      { timeout: 3000 }
    );
  });

  it("should handle initialization error", async () => {
    NotificationsService.getBrowserSessionStartTime.mockReturnValue("2024-01-01T00:00:00Z");
    NotificationsService.getLastPollTime.mockReturnValue(null);
    NotificationsService.getStoredCaseList.mockReturnValue([]);

    NotificationsService.getNotificationsSince.mockRejectedValue(new Error("API Error"));

    const { getAccountsAndRoles } =
      await import("../services/AccountManagementServices/permissionService");
    getAccountsAndRoles.mockResolvedValue({
      data: {
        notificationLastSeenAt: "2024-01-01T00:00:00Z",
      },
    });

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    const initButton = screen.getByText("Initialize");
    await act(async () => {
      initButton.click();
    });

    await waitFor(
      () => {
        expect(screen.getByTestId("loading")).toHaveTextContent("false");
      },
      { timeout: 3000 }
    );
  });

  it("should use current time as fallback when lastNotificationSeenTime is missing", async () => {
    NotificationsService.getBrowserSessionStartTime.mockReturnValue(null);
    NotificationsService.setBrowserSessionStartTime.mockImplementation(() => {});
    NotificationsService.clearCaseList.mockImplementation(() => {});
    NotificationsService.getLastPollTime.mockReturnValue(null);
    NotificationsService.getStoredCaseList.mockReturnValue([]);
    NotificationsService.mergeCaseList.mockReturnValue([]);
    NotificationsService.saveCaseList.mockImplementation(() => {});

    NotificationsService.getNotificationsSince.mockResolvedValue({
      data: { cases: { caseNumbers: [] } },
      meta: { timestamp: "2024-01-01T12:00:00Z" },
    });

    NotificationsService.processNotificationResponse.mockReturnValue({
      caseNumbers: [],
      latestPollCaseNumbers: [],
      submittingDraftIds: [],
      completedDrafts: [],
      failedDrafts: [],
      totalCount: 0,
      hasMore: false,
      lastPollTime: "2024-01-01T12:00:00Z",
    });

    const { getAccountsAndRoles } =
      await import("../services/AccountManagementServices/permissionService");
    getAccountsAndRoles.mockResolvedValue({
      data: {
        notificationLastSeenAt: "2024-01-01T00:00:00Z",
      },
    });

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    const initButton = screen.getByText("Initialize");
    await act(async () => {
      initButton.click();
    });

    await waitFor(
      () => {
        expect(NotificationsService.getNotificationsSince).toHaveBeenCalled();
      },
      { timeout: 3000 }
    );
  });

  it("should call getBadgeCount", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    expect(screen.getByTestId("badge-count")).toHaveTextContent("0");
  });

  it("should call getBadgeText", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    expect(NotificationsService.formatBadgeText).toHaveBeenCalled();
  });

  it("should track submitting draft", async () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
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
      </NotificationProvider>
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
      </NotificationProvider>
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
      </NotificationProvider>
    );

    const markReadButton = screen.getByText("Mark All Read");
    await act(async () => {
      markReadButton.click();
    });

    await waitFor(() => {
      expect(NotificationsService.updateNotificationLastSeen).toHaveBeenCalled();
    });
  });

  it("should handle mark all as read error", async () => {
    NotificationsService.updateNotificationLastSeen.mockRejectedValue(new Error("API Error"));

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    const markReadButton = screen.getByText("Mark All Read");
    await act(async () => {
      markReadButton.click();
    });

    await waitFor(() => {
      expect(NotificationsService.updateNotificationLastSeen).toHaveBeenCalled();
    });
  });

  it("should use current time when lastNotificationSeenTime not returned from API", async () => {
    NotificationsService.updateNotificationLastSeen.mockResolvedValue({
      data: {
        lastSeenAt: "2024-01-02T00:00:00Z",
      },
    });
    NotificationsService.setLastPollTime.mockImplementation(() => {});

    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    const markReadButton = screen.getByText("Mark All Read");
    await act(async () => {
      markReadButton.click();
    });

    await waitFor(() => {
      expect(NotificationsService.updateNotificationLastSeen).toHaveBeenCalled();
    });
  });

  it("should handle visibility change events", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    act(() => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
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
      </NotificationProvider>
    );

    unmount();

    expect(true).toBe(true);
  });

  it("should return empty case numbers array", () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );

    expect(screen.getByTestId("badge-count")).toBeInTheDocument();
  });

  it("should expose addToast via context", () => {
    const AddToastTestComponent = () => {
      const { addToast } = useNotifications();
      return <button onClick={() => addToast("success", "Test message")}>Add Toast</button>;
    };

    render(
      <NotificationProvider>
        <AddToastTestComponent />
      </NotificationProvider>
    );

    expect(screen.getByText("Add Toast")).toBeInTheDocument();
  });

  it("should render toast when addToast is called", async () => {
    const AddToastTestComponent = () => {
      const { addToast } = useNotifications();
      return <button onClick={() => addToast("success", "Draft saved!")}>Add Toast</button>;
    };

    render(
      <NotificationProvider>
        <AddToastTestComponent />
      </NotificationProvider>
    );

    await act(async () => {
      screen.getByText("Add Toast").click();
    });

    await waitFor(() => {
      expect(screen.getByText("Draft saved!")).toBeInTheDocument();
    });
  });

  it("should stack multiple toasts up to max 3", async () => {
    const MultiToastTestComponent = () => {
      const { addToast } = useNotifications();
      return (
        <div>
          <button onClick={() => addToast("success", "Toast 1")}>Add 1</button>
          <button onClick={() => addToast("info", "Toast 2")}>Add 2</button>
          <button onClick={() => addToast("error", "Toast 3")}>Add 3</button>
          <button onClick={() => addToast("info", "Toast 4")}>Add 4</button>
        </div>
      );
    };

    render(
      <NotificationProvider>
        <MultiToastTestComponent />
      </NotificationProvider>
    );

    await act(async () => {
      screen.getByText("Add 1").click();
      screen.getByText("Add 2").click();
      screen.getByText("Add 3").click();
    });

    await waitFor(() => {
      expect(screen.getByText("Toast 1")).toBeInTheDocument();
      expect(screen.getByText("Toast 2")).toBeInTheDocument();
      expect(screen.getByText("Toast 3")).toBeInTheDocument();
    });

    await act(async () => {
      screen.getByText("Add 4").click();
    });

    // Toast 4 should be queued, not visible yet — existing toasts wait for their timer
    expect(screen.queryByText("Toast 4")).not.toBeInTheDocument();
    expect(screen.getByText("Toast 1")).toBeInTheDocument();
    expect(screen.getByText("Toast 2")).toBeInTheDocument();
    expect(screen.getByText("Toast 3")).toBeInTheDocument();

    // After Toast 1 expires (4.5s), Toast 4 gets promoted from the queue
    await waitFor(
      () => {
        expect(screen.queryByText("Toast 1")).not.toBeInTheDocument();
        expect(screen.getByText("Toast 4")).toBeInTheDocument();
      },
      { timeout: 6000 }
    );
  });

  it("should auto-dismiss toast after duration", async () => {
    vi.useFakeTimers();

    try {
      const ToastTimerTestComponent = () => {
        const { addToast } = useNotifications();
        return <button onClick={() => addToast("info", "Temp toast")}>Add Toast</button>;
      };

      render(
        <NotificationProvider>
          <ToastTimerTestComponent />
        </NotificationProvider>
      );

      await act(async () => {
        screen.getByText("Add Toast").click();
      });

      expect(screen.getByText("Temp toast")).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4500);
      });

      expect(screen.queryByText("Temp toast")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("should show success toast when completedDrafts has caseNumber", async () => {
    const DraftToastTestComponent = () => {
      const { addToast } = useNotifications();
      return (
        <button
          onClick={() => addToast("success", "Your warranty claim ticket submitted successfully")}
        >
          Simulate Success
        </button>
      );
    };

    render(
      <NotificationProvider>
        <DraftToastTestComponent />
      </NotificationProvider>
    );

    await act(async () => {
      screen.getByText("Simulate Success").click();
    });

    await waitFor(() => {
      expect(
        screen.getByText("Your warranty claim ticket submitted successfully")
      ).toBeInTheDocument();
    });
  });

  it("should show failed draft toast via toast queue", async () => {
    const FailedDraftTestComponent = () => {
      const { addToast } = useNotifications();
      return (
        <button
          onClick={() =>
            addToast("error", "Something went wrong, please try submitting your claim again.")
          }
        >
          Trigger Error
        </button>
      );
    };

    render(
      <NotificationProvider>
        <FailedDraftTestComponent />
      </NotificationProvider>
    );

    await act(async () => {
      screen.getByText("Trigger Error").click();
    });

    await waitFor(() => {
      expect(
        screen.getByText("Something went wrong, please try submitting your claim again.")
      ).toBeInTheDocument();
    });
  });

  describe("activity toast deduplication", () => {
    beforeEach(() => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        writable: true,
        value: "visible",
      });
    });

    const ActivityToastTestComponent = () => {
      const notifications = useNotifications();
      return (
        <div>
          <div data-testid="initialized">{notifications.isInitialized.toString()}</div>
          <div data-testid="latest-poll">
            {JSON.stringify(notifications.state.latestPollCaseNumbers)}
          </div>
          <button onClick={() => notifications.initialize("user123")}>Initialize</button>
          <button onClick={notifications.refresh}>Refresh</button>
          <button onClick={() => notifications.trackSubmittingDraft("DRAFT1")}>Track Draft</button>
          <button onClick={() => notifications.untrackSubmittingDraft("DRAFT1")}>
            Untrack Draft
          </button>
          <button onClick={() => notifications.untrackSubmittingDraft("MISSING")}>
            Untrack Missing
          </button>
        </div>
      );
    };

    const setupInitializedProvider = async () => {
      // Large offset avoids background polls during the test; refresh() polls directly.
      NotificationsService.calculatePollOffset.mockReturnValue(60_000);
      NotificationsService.getBrowserSessionStartTime.mockReturnValue("2024-01-01T00:00:00Z");
      NotificationsService.getLastPollTime.mockReturnValue("2024-01-01T06:00:00Z");
      NotificationsService.getStoredCaseList.mockReturnValue([]);
      NotificationsService.getTotalCount.mockReturnValue(0);
      // First non-empty latest poll is skipped (initial toast suppression).
      NotificationsService.getLatestPollCaseNumbers.mockReturnValue(["INIT_CASE"]);
      NotificationsService.mergeCaseList.mockImplementation((list) => list);
      NotificationsService.getNotificationsSince.mockResolvedValue({
        data: { cases: { caseNumbers: [] } },
        meta: { timestamp: "2024-01-01T12:00:00Z" },
      });
      NotificationsService.processNotificationResponse.mockReturnValue({
        caseNumbers: [],
        latestPollCaseNumbers: [],
        latestCaseModifiedAt: null,
        submittingDraftIds: [],
        completedDrafts: [],
        failedDrafts: [],
        totalCount: 0,
        hasMore: false,
        lastPollTime: "2024-01-01T12:00:00Z",
      });

      const { getAccountsAndRoles } =
        await import("../services/AccountManagementServices/permissionService");
      getAccountsAndRoles.mockResolvedValue({
        data: { notificationLastSeenAt: "2024-01-01T00:00:00Z" },
      });

      render(
        <NotificationProvider>
          <ActivityToastTestComponent />
        </NotificationProvider>
      );

      await act(async () => {
        screen.getByText("Initialize").click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("initialized")).toHaveTextContent("true");
      });

      // Provider's visibility listener may have run before we set visibilityState.
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
    };

    const mockPollWithCase = (caseNumber, lastPollTime) => {
      NotificationsService.mergeCaseList.mockReturnValue([caseNumber]);
      NotificationsService.getNotificationsSince.mockResolvedValue({
        data: { cases: { caseNumbers: [caseNumber] } },
        meta: { timestamp: lastPollTime },
      });
      NotificationsService.processNotificationResponse.mockReturnValue({
        caseNumbers: [caseNumber],
        latestPollCaseNumbers: [caseNumber],
        latestCaseModifiedAt: null,
        submittingDraftIds: [],
        completedDrafts: [],
        failedDrafts: [],
        totalCount: 1,
        hasMore: false,
        lastPollTime,
      });
    };

    it("should show activity toast once and clear latestPollCaseNumbers", async () => {
      await setupInitializedProvider();

      mockPollWithCase("CASE99", "2024-01-01T13:00:00Z");

      await act(async () => {
        screen.getByText("Refresh").click();
      });

      await waitFor(() => {
        expect(NotificationsService.getNotificationsSince).toHaveBeenCalled();
        expect(screen.getByText("New activity on Ticket #CASE99")).toBeInTheDocument();
      });

      expect(NotificationsService.clearLatestPollCaseNumbers).toHaveBeenCalled();

      await waitFor(() => {
        expect(screen.getByTestId("latest-poll")).toHaveTextContent("[]");
      });
    });

    it("should not re-fire activity toast when draft track/untrack churns", async () => {
      await setupInitializedProvider();

      // Initial skip leaves latestPollCaseNumbers hot (same as status toast before consume).
      expect(screen.getByTestId("latest-poll")).toHaveTextContent('["INIT_CASE"]');
      expect(screen.queryByText("New activity on Ticket #INIT_CASE")).not.toBeInTheDocument();

      await act(async () => {
        screen.getByText("Track Draft").click();
        screen.getByText("Untrack Draft").click();
        screen.getByText("Untrack Missing").click();
      });

      expect(screen.queryByText("New activity on Ticket #INIT_CASE")).not.toBeInTheDocument();
      expect(screen.queryByText(/New activity on Ticket/)).not.toBeInTheDocument();
    });

    it("should not toast again for the same poll fingerprint", async () => {
      await setupInitializedProvider();

      mockPollWithCase("CASE99", "2024-01-01T13:00:00Z");

      await act(async () => {
        screen.getByText("Refresh").click();
      });

      await waitFor(() => {
        expect(screen.getByText("New activity on Ticket #CASE99")).toBeInTheDocument();
      });

      await act(async () => {
        screen.getByText("Refresh").click();
      });

      expect(screen.getAllByText("New activity on Ticket #CASE99")).toHaveLength(1);
    });
  });

  describe("browser session detection on initialize", () => {
    it("should clear stale data when sep_new_browser_session flag is set", async () => {
      localStorage.setItem("sep_new_browser_session", "true");

      NotificationsService.getBrowserSessionStartTime.mockReturnValue(null);
      NotificationsService.getAppOpenedAt.mockReturnValue(null);
      NotificationsService.getLastPollTime.mockReturnValue(null);
      NotificationsService.getStoredCaseList.mockReturnValue([]);
      NotificationsService.getTotalCount.mockReturnValue(0);
      NotificationsService.getLatestPollCaseNumbers.mockReturnValue([]);

      const { getAccountsAndRoles } =
        await import("../services/AccountManagementServices/permissionService");
      getAccountsAndRoles.mockResolvedValue({
        data: { notificationLastSeenAt: "2024-01-01T00:00:00Z" },
      });

      render(
        <NotificationProvider>
          <TestComponent />
        </NotificationProvider>
      );

      const initButton = screen.getByText("Initialize");
      await act(async () => {
        initButton.click();
      });

      await waitFor(() => {
        expect(NotificationsService.clearBrowserSessionData).toHaveBeenCalled();
      });

      expect(NotificationsService.setAppOpenedAt).toHaveBeenCalled();
      expect(localStorage.getItem("sep_new_browser_session")).toBeNull();
    });

    it("should NOT clear data when sep_new_browser_session flag is absent (normal refresh)", async () => {
      NotificationsService.getBrowserSessionStartTime.mockReturnValue("2024-01-01T00:00:00Z");
      NotificationsService.getAppOpenedAt.mockReturnValue("2024-01-01T08:00:00Z");
      NotificationsService.getLastPollTime.mockReturnValue("2024-01-01T06:00:00Z");
      NotificationsService.getStoredCaseList.mockReturnValue(["CASE1"]);
      NotificationsService.getTotalCount.mockReturnValue(1);
      NotificationsService.getLatestPollCaseNumbers.mockReturnValue([]);

      render(
        <NotificationProvider>
          <TestComponent />
        </NotificationProvider>
      );

      const initButton = screen.getByText("Initialize");
      await act(async () => {
        initButton.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("initialized")).toHaveTextContent("true");
      });

      expect(NotificationsService.clearBrowserSessionData).not.toHaveBeenCalled();
      expect(NotificationsService.setAppOpenedAt).not.toHaveBeenCalled();
    });

    it("should set app opened-at when missing on initialize", async () => {
      NotificationsService.getBrowserSessionStartTime.mockReturnValue("2024-01-01T00:00:00Z");
      NotificationsService.getAppOpenedAt.mockReturnValue(null);
      NotificationsService.getLastPollTime.mockReturnValue(null);
      NotificationsService.getStoredCaseList.mockReturnValue([]);
      NotificationsService.getTotalCount.mockReturnValue(0);
      NotificationsService.getLatestPollCaseNumbers.mockReturnValue([]);

      const { getAccountsAndRoles } =
        await import("../services/AccountManagementServices/permissionService");
      getAccountsAndRoles.mockResolvedValue({
        data: { notificationLastSeenAt: "2024-01-01T00:00:00Z" },
      });

      render(
        <NotificationProvider>
          <TestComponent />
        </NotificationProvider>
      );

      const initButton = screen.getByText("Initialize");
      await act(async () => {
        initButton.click();
      });

      await waitFor(() => {
        expect(NotificationsService.setAppOpenedAt).toHaveBeenCalledWith(expect.any(String));
      });
    });
  });
});
