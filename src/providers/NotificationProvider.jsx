import { useState, useEffect, useRef, useCallback } from "react";
import NotificationsService from "../services/NotificationsService/notificationsService";
import leaderElectionService from "../services/LeaderElectionService/leaderElectionService";
import { getAccountsAndRoles } from "../services/AccountManagementServices/permissionService";
import MiniAlert from "../components/common/MiniAlert/MiniAlert";
import "../components/common/MiniAlert/MiniAlert.css";
import "./styles/ToastPosition.css";
import { NotificationContext } from "./NotificationContext";

const POLL_INTERVAL_MS = 15000;
const MAX_CASE_NUMBERS = 50;
const MAX_VISIBLE_TOASTS = 3;
const TOAST_DURATION_MS = 4500;
const SUCCESS_TOAST_DELAY_MS = 3000;
const FAILED_DRAFT_TOAST_MESSAGE = "Something went wrong, please try submitting your claim again.";

export const NotificationProvider = ({ children }) => {
  const [state, setState] = useState({
    lastNotificationSeenTime: null,
    lastPollTime: null,
    caseNumbers: [],
    latestPollCaseNumbers: [],
    latestCaseModifiedAt: null,
    submittingDraftIds: [],
    completedDrafts: [],
    failedDrafts: [],
    totalCount: 0,
    hasMore: false,
    userId: null,
    isInitialized: false,
    isLoading: false,
    error: null,
  });

  const [visibleToasts, setVisibleToasts] = useState([]);
  const toastQueueRef = useRef([]);
  const toastTimeoutsRef = useRef(new Map());
  const [isNotificationPopupOpen, setIsNotificationPopupOpen] = useState(false);
  const isPopupOpenRef = useRef(false);
  const hasShownInitialToastRef = useRef(false);
  const toastedPollKeyRef = useRef(null);
  const suppressedCaseNumbersRef = useRef(new Set());
  const successToastTimersRef = useRef(new Map());
  const processedCompletedDraftsRef = useRef(new Set());

  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);
  const isPollingRef = useRef(false);
  const isTabVisibleRef = useRef(true);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const clearAllToastTimeouts = useCallback(() => {
    toastTimeoutsRef.current.forEach((timeoutId) => clearTimeout(timeoutId));
    toastTimeoutsRef.current.clear();
  }, []);

  const promoteFromQueue = useCallback(() => {
    setVisibleToasts((prev) => {
      if (prev.length >= MAX_VISIBLE_TOASTS || toastQueueRef.current.length === 0) {
        return prev;
      }
      const slotsAvailable = MAX_VISIBLE_TOASTS - prev.length;
      const promoted = toastQueueRef.current.splice(0, slotsAvailable);
      promoted.forEach((toast) => {
        const timeoutId = setTimeout(() => {
          toastTimeoutsRef.current.delete(toast.id);
          setVisibleToasts((current) => current.filter((t) => t.id !== toast.id));
          promoteFromQueue();
        }, TOAST_DURATION_MS);
        toastTimeoutsRef.current.set(toast.id, timeoutId);
      });
      return [...prev, ...promoted];
    });
  }, []);

  const addToast = useCallback(
    (type, message) => {
      if (isPopupOpenRef.current) return;

      const id = Date.now() + Math.random();
      const toast = { id, type, message };

      setVisibleToasts((prev) => {
        if (prev.length < MAX_VISIBLE_TOASTS) {
          const timeoutId = setTimeout(() => {
            toastTimeoutsRef.current.delete(id);
            setVisibleToasts((current) => current.filter((t) => t.id !== id));
            promoteFromQueue();
          }, TOAST_DURATION_MS);
          toastTimeoutsRef.current.set(id, timeoutId);
          return [...prev, toast];
        }
        toastQueueRef.current.push(toast);
        return prev;
      });
    },
    [promoteFromQueue]
  );
  const executePoll = async () => {
    // Only poll if tab is visible (existing logic)
    if (isPollingRef.current || !isTabVisibleRef.current) {
      return;
    }

    isPollingRef.current = true;
    try {
      const currentState = stateRef.current;
      const since = currentState.lastPollTime || currentState.lastNotificationSeenTime;
      if (!since) {
        return;
      }

      const includeDraftNotifications = currentState.submittingDraftIds.length > 0;

      const requestedByMe = NotificationsService.shouldFilterByRequestedByMe();
      const response = await NotificationsService.getNotificationsSince({
        since,
        requestedByMe,
        includeDraftNotifications,
      });
      const newCaseNumbers = response.data?.cases?.caseNumbers || [];
      // Merge with stored case list (mergeCaseList reads stored list internally)
      const mergedCaseList = NotificationsService.mergeCaseList(newCaseNumbers, MAX_CASE_NUMBERS);
      // Save to localStorage
      NotificationsService.saveCaseList(mergedCaseList);
      const processedState = NotificationsService.processNotificationResponse(
        response,
        mergedCaseList,
        currentState.submittingDraftIds,
        MAX_CASE_NUMBERS
      );

      if (processedState.lastPollTime) {
        NotificationsService.setLastPollTime(processedState.lastPollTime);
      }

      // Calculate new values BEFORE setState (pure computation)
      // Exclude suppressed case numbers (draft-to-case transitions) from badge count
      const completedDraftCaseNumbers = new Set(
        (processedState.completedDrafts || []).filter((d) => d.caseNumber).map((d) => d.caseNumber)
      );
      const previousCaseSet = new Set(currentState.caseNumbers);
      const newUniqueCases = mergedCaseList.filter(
        (caseNum) =>
          !previousCaseSet.has(caseNum) &&
          !suppressedCaseNumbersRef.current.has(caseNum) &&
          !completedDraftCaseNumbers.has(caseNum)
      );
      const newUniqueCaseCount = newUniqueCases.length;
      const newTotalCount = currentState.totalCount + newUniqueCaseCount;

      // Persist to localStorage BEFORE setState (side effects)
      NotificationsService.setTotalCount(newTotalCount);
      NotificationsService.setLatestPollCaseNumbers(processedState.latestPollCaseNumbers);

      // Pure state update (no side effects)
      setState((prev) => ({
        ...prev,
        caseNumbers: mergedCaseList,
        latestPollCaseNumbers: processedState.latestPollCaseNumbers,
        latestCaseModifiedAt: processedState.latestCaseModifiedAt,
        submittingDraftIds: processedState.submittingDraftIds,
        completedDrafts: processedState.completedDrafts,
        failedDrafts: processedState.failedDrafts,
        totalCount: newTotalCount,
        hasMore: processedState.hasMore || mergedCaseList.length >= MAX_CASE_NUMBERS,
        lastPollTime: processedState.lastPollTime,
      }));

      // Broadcast computed values (not read from localStorage)
      leaderElectionService.broadcast({
        type: "CASE_LIST_UPDATED",
        caseNumbers: mergedCaseList,
        totalCount: newTotalCount,
        latestPollCaseNumbers: processedState.latestPollCaseNumbers,
      });
    } catch (error) {
      if (error.message?.includes("within the last 15 days")) {
        setState((prev) => ({ ...prev, lastPollTime: null }));
      }
    } finally {
      isPollingRef.current = false;
    }
  };

  const startPolling = (userId) => {
    if (intervalRef.current) {
      return;
    }

    const offset = NotificationsService.calculatePollOffset(userId, POLL_INTERVAL_MS);
    timeoutRef.current = setTimeout(() => {
      executePoll();
      intervalRef.current = setInterval(() => {
        executePoll();
      }, POLL_INTERVAL_MS);
    }, offset);
  };

  const stopPolling = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const initialize = async (userId) => {
    if (!userId) {
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null, userId }));

    try {
      // If all previous tabs were closed, setupCleanup() flagged a new browser session.
      // Clear stale notification data before initializing fresh state.
      const isNewBrowserSessionFlag = localStorage.getItem("sep_new_browser_session") === "true";
      if (isNewBrowserSessionFlag) {
        localStorage.removeItem("sep_new_browser_session");
        NotificationsService.clearBrowserSessionData();
      }

      // Wall-clock open time for this browser session (not notification last-seen).
      // Set once after clear / first visit; keep across refresh and extra tabs.
      if (!NotificationsService.getAppOpenedAt()) {
        NotificationsService.setAppOpenedAt(new Date().toISOString());
      }

      // Initialize leader election service (only for session management)
      const isLeader = await leaderElectionService.initialize();

      // Set up cross-tab message handler for filter changes
      leaderElectionService.onMessage("FILTER_CHANGED", (data) => {
        // Trigger the same filter change logic in this tab
        if (NotificationsService.getNotificationFilter() !== data.filter) {
          changeFilter(data.filter);
        }
      });

      // Set up cross-tab message handler for bell click (dismiss all)
      leaderElectionService.onMessage("BELL_CLICKED", () => {
        // Clear totalCount in localStorage
        NotificationsService.setTotalCount(0);
        // Clear latestPollCaseNumbers in localStorage
        NotificationsService.clearLatestPollCaseNumbers();
        // Clear lastSeenCaseNumbers in localStorage
        NotificationsService.clearLastSeenCaseNumbers();
        // Clear notifications in this tab too
        setState((prev) => ({
          ...prev,
          caseNumbers: [],
          latestPollCaseNumbers: [],
          totalCount: 0,
          hasMore: false,
        }));
      });

      // Set up cross-tab message handler for badge cleared (keep case list)
      leaderElectionService.onMessage("BADGE_CLEARED", (data) => {
        const { lastSeenTime, lastSeenCaseNumbers } = data;

        // Sync lastSeenCaseNumbers from the tab that closed the popup
        if (lastSeenCaseNumbers) {
          NotificationsService.setLastSeenCaseNumbers(lastSeenCaseNumbers);
        }

        // Update lastPollTime so next poll uses this as "since"
        NotificationsService.setLastPollTime(lastSeenTime);
        // Clear totalCount in localStorage
        NotificationsService.setTotalCount(0);
        // Clear latestPollCaseNumbers in localStorage
        NotificationsService.clearLatestPollCaseNumbers();

        // Clear badge count but keep case list
        setState((prev) => ({
          ...prev,
          lastNotificationSeenTime: lastSeenTime,
          lastPollTime: lastSeenTime,
          latestPollCaseNumbers: [],
          totalCount: 0,
          hasMore: false,
        }));
      });

      // Set up cross-tab message handler for case list updates
      leaderElectionService.onMessage("CASE_LIST_UPDATED", (data) => {
        // Prioritize broadcast data over localStorage to avoid race conditions
        // Fallback to localStorage only if broadcast data is missing
        const syncedCaseNumbers = data.caseNumbers ?? NotificationsService.getStoredCaseList();
        const syncedTotalCount = data.totalCount ?? NotificationsService.getTotalCount();
        const syncedLatestPollCaseNumbers =
          data.latestPollCaseNumbers ?? NotificationsService.getLatestPollCaseNumbers();

        setState((prev) => ({
          ...prev,
          caseNumbers: syncedCaseNumbers,
          totalCount: syncedTotalCount,
          latestPollCaseNumbers: syncedLatestPollCaseNumbers,
          hasMore: syncedCaseNumbers.length >= MAX_CASE_NUMBERS,
        }));
      });

      // Get or initialize browser session start time
      let sessionStartTime = NotificationsService.getBrowserSessionStartTime();
      const isNewBrowserSession = !sessionStartTime;
      if (!sessionStartTime) {
        if (isLeader) {
          // Leader tab fetches from accounts-and-roles API
          const accountsResponse = await getAccountsAndRoles();
          sessionStartTime =
            accountsResponse.data?.notificationLastSeenAt || new Date().toISOString();
          // Store it for this browser session
          NotificationsService.setBrowserSessionStartTime(sessionStartTime);
          // Clear stale case list from previous browser session
          NotificationsService.clearCaseList();
          // Broadcast to other tabs
          leaderElectionService.broadcast({
            type: "SESSION_INITIALIZED",
            sessionStartTime,
          });
        } else {
          // Follower tab waits for leader to broadcast session time
          sessionStartTime = await waitForSessionStartTime();
        }
      } else {
        // Empty block - non-leader tab handles session differently
      }

      // Load stored case list from localStorage (only if NOT a new browser session)
      // If new browser session, start with empty list to avoid showing stale data
      const storedCaseList = isNewBrowserSession ? [] : NotificationsService.getStoredCaseList();
      // Use lastPollTime if available, otherwise use sessionStartTime
      const since = NotificationsService.getLastPollTime() || sessionStartTime;
      const storedPollTime = NotificationsService.getLastPollTime();

      // Load existing totalCount and latestPollCaseNumbers from localStorage if available
      const storedTotalCount = NotificationsService.getTotalCount();
      const storedLatestPollCaseNumbers = NotificationsService.getLatestPollCaseNumbers();

      let processedState = {
        caseNumbers: storedCaseList,
        latestPollCaseNumbers: storedLatestPollCaseNumbers,
        latestCaseModifiedAt: null,
        submittingDraftIds: [],
        completedDrafts: [],
        // Load totalCount from localStorage (preserves count across page refresh)
        totalCount: storedTotalCount,
        hasMore: storedCaseList.length >= MAX_CASE_NUMBERS,
        lastPollTime: storedPollTime,
      };

      setState({
        lastNotificationSeenTime: sessionStartTime,
        lastPollTime: processedState.lastPollTime || since,
        caseNumbers: processedState.caseNumbers,
        latestPollCaseNumbers: processedState.latestPollCaseNumbers,
        latestCaseModifiedAt: processedState.latestCaseModifiedAt,
        submittingDraftIds: [],
        completedDrafts: [],
        failedDrafts: [],
        totalCount: processedState.totalCount,
        hasMore: processedState.hasMore,
        userId,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
      // All tabs start polling (controlled by isTabVisibleRef)
      startPolling(userId);
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error.message,
      }));
    }
  };

  /**
   * Wait for leader to broadcast session start time
   * Used by follower tabs
   */
  const waitForSessionStartTime = () => {
    return new Promise((resolve) => {
      let timeoutId;
      let isResolved = false;

      const handler = (data) => {
        if (data.type === "SESSION_INITIALIZED" && !isResolved) {
          isResolved = true;
          clearTimeout(timeoutId);
          resolve(data.sessionStartTime);
        }
      };

      // Listen for session initialized message
      leaderElectionService.onMessage("SESSION_INITIALIZED", handler);

      // Timeout after 5 seconds - check storage first before fallback
      timeoutId = setTimeout(() => {
        if (!isResolved) {
          isResolved = true;
          // Re-check if leader set it while we were waiting
          const existingTime = NotificationsService.getBrowserSessionStartTime();
          if (existingTime) {
            resolve(existingTime);
          } else {
            // Only use fallback if still not set
            const fallbackTime = new Date().toISOString();
            NotificationsService.setBrowserSessionStartTime(fallbackTime);
            resolve(fallbackTime);
          }
        }
      }, 5000);
    });
  };

  /**
   * Update last seen time on server and locally, clearing only the badge count
   * Called when user closes the notification popup (after reviewing notifications)
   * Keeps case list intact but marks notifications as "seen"
   */
  const updateLastSeenTime = async () => {
    try {
      const response = await NotificationsService.updateNotificationLastSeen();
      const lastSeenTime = response.data?.lastNotificationSeenTime || new Date().toISOString();

      // Save current case list as "last seen" - used to determine "New" notifications
      NotificationsService.setLastSeenCaseNumbers(stateRef.current.caseNumbers);

      // Persist to localStorage so it survives page refresh
      NotificationsService.setLastPollTime(lastSeenTime);
      // Clear totalCount in localStorage
      NotificationsService.setTotalCount(0);
      // Clear latestPollCaseNumbers in localStorage
      NotificationsService.clearLatestPollCaseNumbers();

      // Update local state with the new last seen time
      // Clear badge count (set totalCount to 0) but keep case list intact
      // This allows user to see notification history while showing badge as 0
      setState((prev) => ({
        ...prev,
        lastNotificationSeenTime: lastSeenTime,
        lastPollTime: lastSeenTime,
        latestPollCaseNumbers: [], // Clear "new" indicators
        totalCount: 0, // Clear badge count
        hasMore: false, // Clear "+" indicator since badge is 0
      }));

      // Broadcast to other tabs to also clear their badges
      leaderElectionService.broadcast({
        type: "BADGE_CLEARED",
        lastSeenTime,
        lastSeenCaseNumbers: stateRef.current.caseNumbers,
      });
    } catch {
      // Silent error handling - not critical if this fails
    }
  };

  /**
   * Mark all notifications as read and clear the case list
   * Called when user explicitly clicks the bell to dismiss all
   */
  const markAllAsRead = async () => {
    try {
      const response = await NotificationsService.updateNotificationLastSeen();
      let lastSeenTime = response.data?.lastNotificationSeenTime;

      if (!lastSeenTime) {
        lastSeenTime = new Date().toISOString();
      }

      // Update browser session start time
      NotificationsService.setBrowserSessionStartTime(lastSeenTime);

      // Clear case list from localStorage FIRST before any merge can happen
      NotificationsService.clearCaseList();
      // Clear totalCount in localStorage
      NotificationsService.setTotalCount(0);
      // Clear latestPollCaseNumbers in localStorage
      NotificationsService.clearLatestPollCaseNumbers();
      // Clear lastSeenCaseNumbers in localStorage
      NotificationsService.clearLastSeenCaseNumbers();

      setState((prev) => ({
        ...prev,
        lastNotificationSeenTime: lastSeenTime,
        lastPollTime: lastSeenTime,
        caseNumbers: [],
        latestPollCaseNumbers: [],
        latestCaseModifiedAt: null,
        completedDrafts: [],
        failedDrafts: [],
        totalCount: 0,
        hasMore: false,
      }));

      // Broadcast to other tabs
      leaderElectionService.broadcast({
        type: "BELL_CLICKED",
      });
    } catch {
      // Silent error handling
    }
  };

  /**
   * Change notification filter
   * Clear case list and re-fetch from browser session start time
   * Each tab re-fetches independently
   *
   * @param {string} newFilter - 'all' or 'requestedByMe'
   */
  const changeFilter = async (newFilter) => {
    try {
      // Save new filter preference
      NotificationsService.setNotificationFilter(newFilter);

      // Clear case list from localStorage FIRST
      NotificationsService.clearCaseList();
      // Clear totalCount in localStorage
      NotificationsService.setTotalCount(0);
      // Clear latestPollCaseNumbers in localStorage
      NotificationsService.clearLatestPollCaseNumbers();
      // Clear lastSeenCaseNumbers in localStorage
      NotificationsService.clearLastSeenCaseNumbers();
      // Clear state immediately to prevent showing stale data
      setState((prev) => ({
        ...prev,
        caseNumbers: [],
        latestPollCaseNumbers: [],
        totalCount: 0,
        hasMore: false,
      }));

      // Broadcast filter change to other tabs (so they also re-fetch)
      leaderElectionService.broadcast({
        type: "FILTER_CHANGED",
        filter: newFilter,
      });

      // Get browser session start time
      const sessionStartTime = NotificationsService.getBrowserSessionStartTime();

      if (!sessionStartTime) {
        return;
      }

      // Each tab re-fetches (not just leader)
      const response = await NotificationsService.getNotificationsSince({
        since: sessionStartTime,
        requestedByMe: newFilter === "requestedByMe",
        includeDraftNotifications: stateRef.current.submittingDraftIds.length > 0,
      });

      const newCaseNumbers = response.data?.cases?.caseNumbers || [];
      // Don't merge - just use new data directly (we're starting fresh with new filter)
      // Limit to maxCount
      const finalCaseList = newCaseNumbers.slice(0, MAX_CASE_NUMBERS);
      // Save to localStorage
      NotificationsService.saveCaseList(finalCaseList);

      const processedState = NotificationsService.processNotificationResponse(
        response,
        finalCaseList,
        stateRef.current.submittingDraftIds,
        MAX_CASE_NUMBERS
      );

      // Update lastPollTime for continued polling
      if (processedState.lastPollTime) {
        NotificationsService.setLastPollTime(processedState.lastPollTime);
      }

      // Update state - totalCount stays 0 after filter change (user hasn't "seen" new filter results yet)
      setState((prev) => ({
        ...prev,
        caseNumbers: finalCaseList,
        latestPollCaseNumbers: [],
        totalCount: 0, // Start at 0, next poll will increment with truly new cases
        hasMore: processedState.hasMore || finalCaseList.length >= MAX_CASE_NUMBERS,
        lastPollTime: processedState.lastPollTime,
      }));
    } catch {
      // Intentionally ignore filter change errors to preserve current state
    }
  };

  const refresh = async () => {
    await executePoll();
  };

  const trackSubmittingDraft = useCallback((draftId) => {
    setState((prev) => {
      if (prev.submittingDraftIds.includes(draftId)) {
        return prev;
      }
      return {
        ...prev,
        submittingDraftIds: [...prev.submittingDraftIds, draftId],
        completedDrafts: [],
        failedDrafts: [],
      };
    });
  }, []);

  const untrackSubmittingDraft = useCallback((draftId) => {
    setState((prev) => {
      if (!prev.submittingDraftIds.includes(draftId)) {
        return prev;
      }
      return {
        ...prev,
        submittingDraftIds: prev.submittingDraftIds.filter((id) => id !== draftId),
        completedDrafts: [],
        failedDrafts: [],
      };
    });
  }, []);

  const setNotificationPopupOpen = (isOpen) => {
    isPopupOpenRef.current = isOpen;
    setIsNotificationPopupOpen(isOpen);
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === "visible";
      isTabVisibleRef.current = isVisible;
    };

    isTabVisibleRef.current = document.visibilityState === "visible";
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Setup cleanup for leader election service
    leaderElectionService.setupCleanup();

    const successTimers = successToastTimersRef.current;
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopPolling();
      clearAllToastTimeouts();
      successTimers.forEach((id) => clearTimeout(id));
      successTimers.clear();
    };
  }, [clearAllToastTimeouts]);

  // Suppress toasts while notification popup is open
  useEffect(() => {
    if (isNotificationPopupOpen) {
      clearAllToastTimeouts();
      setVisibleToasts([]);
      toastQueueRef.current = [];
    }
  }, [isNotificationPopupOpen, clearAllToastTimeouts]);

  // Activity toast effect -- filter out suppressed case numbers.
  // Consumes latestPollCaseNumbers after toasting so draft/popup state churn cannot re-fire.
  useEffect(() => {
    if (isNotificationPopupOpen) return;
    if (
      !state.latestPollCaseNumbers ||
      state.latestPollCaseNumbers.length === 0 ||
      !state.isInitialized
    ) {
      return;
    }

    const pollVersion = state.lastPollTime || state.latestCaseModifiedAt || "";
    const pollKey = `${[...state.latestPollCaseNumbers].sort().join(",")}|${pollVersion}`;

    if (!hasShownInitialToastRef.current) {
      hasShownInitialToastRef.current = true;
      toastedPollKeyRef.current = pollKey;
      return;
    }

    if (toastedPollKeyRef.current === pollKey) {
      return;
    }

    const completedDraftCaseNumbers = new Set(
      (stateRef.current.completedDrafts || []).filter((d) => d.caseNumber).map((d) => d.caseNumber)
    );
    const filteredCaseNumbers = state.latestPollCaseNumbers.filter(
      (caseNum) =>
        !suppressedCaseNumbersRef.current.has(caseNum) && !completedDraftCaseNumbers.has(caseNum)
    );

    if (filteredCaseNumbers.length === 0) return;

    toastedPollKeyRef.current = pollKey;

    const count = filteredCaseNumbers.length;
    const message =
      count === 1
        ? `New activity on Ticket #${filteredCaseNumbers[0]}`
        : `${count} new notifications`;

    addToast("info", message);
    NotificationsService.clearLatestPollCaseNumbers();
    setState((prev) => ({
      ...prev,
      latestPollCaseNumbers: [],
    }));
  }, [
    state.latestPollCaseNumbers,
    state.lastPollTime,
    state.latestCaseModifiedAt,
    state.isInitialized,
    isNotificationPopupOpen,
    addToast,
  ]);

  // Success toast from completedDrafts -- delayed to allow dashboard refresh.
  // Uses refs to track already-processed drafts so the timer survives
  // completedDrafts being cleared by untrackSubmittingDraft.
  useEffect(() => {
    if (!state.completedDrafts || state.completedDrafts.length === 0) return;

    const newDrafts = state.completedDrafts.filter(
      (d) => d.caseNumber && !processedCompletedDraftsRef.current.has(d.draftId)
    );

    if (newDrafts.length === 0) return;

    newDrafts.forEach((d) => {
      processedCompletedDraftsRef.current.add(d.draftId);
      suppressedCaseNumbersRef.current.add(d.caseNumber);
    });

    const timerId = setTimeout(() => {
      const message =
        newDrafts.length === 1
          ? "Your ticket submitted successfully"
          : `${newDrafts.length} tickets submitted successfully`;
      addToast("success", message);

      newDrafts.forEach((d) => {
        suppressedCaseNumbersRef.current.delete(d.caseNumber);
        processedCompletedDraftsRef.current.delete(d.draftId);
      });
      successToastTimersRef.current.delete(timerId);
    }, SUCCESS_TOAST_DELAY_MS);

    successToastTimersRef.current.set(timerId, timerId);
  }, [state.completedDrafts, addToast]);

  // Failed draft toast
  useEffect(() => {
    if (state.failedDrafts && state.failedDrafts.length > 0) {
      addToast("error", FAILED_DRAFT_TOAST_MESSAGE);
      setState((prev) => ({ ...prev, failedDrafts: [] }));
    }
  }, [state.failedDrafts, addToast]);

  const value = {
    state,
    isInitialized: state.isInitialized,
    isLoading: state.isLoading,
    error: state.error,

    initialize,
    updateLastSeenTime,
    markAllAsRead,
    changeFilter,
    refresh,
    trackSubmittingDraft,
    untrackSubmittingDraft,
    setNotificationPopupOpen,
    addToast,

    getBadgeCount: () => state.totalCount,

    getBadgeText: () => NotificationsService.formatBadgeText(state.totalCount, state.hasMore),

    getPopupData: () => NotificationsService.getPopupData(state.caseNumbers),

    getCaseNumbers: () => [...state.caseNumbers],

    getCompletedDrafts: () => [...state.completedDrafts],

    // Expose leader status for debugging/UI
    getIsLeader: () => leaderElectionService.getIsLeader(),
    getTabId: () => leaderElectionService.getTabId(),
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {visibleToasts.length > 0 && (
        <div className="notification-toast-container">
          {visibleToasts.map((toast) => (
            <div key={toast.id} className="notification-toast-item">
              <MiniAlert type={toast.type} message={toast.message} />
            </div>
          ))}
        </div>
      )}
    </NotificationContext.Provider>
  );
};
