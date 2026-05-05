import { createContext, useContext, useState, useEffect, useRef } from "react";
import NotificationsService from "../services/NotificationsService/notificationsService";
import MiniAlert from "../components/common/MiniAlert/MiniAlert";
import "../components/common/MiniAlert/MiniAlert.css";
import "./styles/ToastPosition.css";

const NotificationContext = createContext(null);

const POLL_INTERVAL_MS = 15000;
const MAX_CASE_NUMBERS = 50;
const TOAST_DURATION_MS = 3000;
const LAST_POLL_TIME_FRESHNESS_MS = 30000;
const FAILED_DRAFT_TOAST_MESSAGE =
  "Something went wrong, please try submitting your claim again.";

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

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [showFailedToast, setShowFailedToast] = useState(false);
  const [isNotificationPopupOpen, setIsNotificationPopupOpen] = useState(false);
  const toastTimeoutRef = useRef(null);
  const failedToastTimeoutRef = useRef(null);
  const hasShownInitialToastRef = useRef(false);

  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);
  const isPollingRef = useRef(false);
  const isTabVisibleRef = useRef(true);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const executePoll = async () => {
    if (isPollingRef.current || !isTabVisibleRef.current) {
      return;
    }

    isPollingRef.current = true;

    try {
      const currentState = stateRef.current;
      const since =
        currentState.lastPollTime || currentState.lastNotificationSeenTime;

      if (!since) {
        return;
      }

      const includeDraftNotifications =
        currentState.submittingDraftIds.length > 0;

      const requestedByMe = NotificationsService.shouldFilterByRequestedByMe();

      const response = await NotificationsService.getNotificationsSince({
        since,
        requestedByMe,
        includeDraftNotifications,
      });

      const processedState = NotificationsService.processNotificationResponse(
        response,
        currentState.caseNumbers,
        currentState.submittingDraftIds,
        MAX_CASE_NUMBERS,
      );

      if (processedState.lastPollTime) {
        NotificationsService.setLastPollTime(processedState.lastPollTime);
      }

      setState((prev) => ({
        ...prev,
        caseNumbers: processedState.caseNumbers,
        latestPollCaseNumbers: processedState.latestPollCaseNumbers,
        latestCaseModifiedAt: processedState.latestCaseModifiedAt,
        submittingDraftIds: processedState.submittingDraftIds,
        completedDrafts: processedState.completedDrafts,
        failedDrafts: processedState.failedDrafts,
        totalCount: processedState.totalCount,
        hasMore: processedState.hasMore,
        lastPollTime: processedState.lastPollTime,
      }));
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

    const offset = NotificationsService.calculatePollOffset(
      userId,
      POLL_INTERVAL_MS,
    );

    timeoutRef.current = setTimeout(() => {
      executePoll();
      intervalRef.current = setInterval(executePoll, POLL_INTERVAL_MS);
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
      let lastSeenTime = NotificationsService.getNotificationLastSeenAt();

      if (!lastSeenTime) {
        lastSeenTime = new Date().toISOString();
      }

      // Check if we have a recent lastPollTime to avoid redundant fetches
      const storedPollTime = NotificationsService.getLastPollTime();
      let since = lastSeenTime;

      if (storedPollTime) {
        try {
          const pollDate = new Date(storedPollTime);
          const now = new Date();
          const timeSinceLastPoll = now - pollDate;

          // If lastPollTime is fresh (within 30 seconds), use it to avoid redundant fetch
          if (
            !isNaN(pollDate.getTime()) &&
            timeSinceLastPoll < LAST_POLL_TIME_FRESHNESS_MS
          ) {
            since = storedPollTime;
          }
        } catch (error) {
          // Invalid stored poll time, fall back to lastSeenTime
        }
      }

      let processedState = {
        caseNumbers: [],
        latestPollCaseNumbers: [],
        latestCaseModifiedAt: null,
        submittingDraftIds: [],
        completedDrafts: [],
        totalCount: 0,
        hasMore: false,
        lastPollTime: null,
      };

      try {
        const requestedByMe =
          NotificationsService.shouldFilterByRequestedByMe();

        const response = await NotificationsService.getNotificationsSince({
          since,
          requestedByMe,
        });

        processedState = NotificationsService.processNotificationResponse(
          response,
          [],
          [],
          MAX_CASE_NUMBERS,
        );

        if (processedState.lastPollTime) {
          NotificationsService.setLastPollTime(processedState.lastPollTime);
        }
      } catch (fetchError) {
        // Continue with empty state, polling will retry
      }

      setState({
        lastNotificationSeenTime: lastSeenTime,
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

      startPolling(userId);
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error.message,
      }));
    }
  };

  const markAllAsRead = async () => {
    try {
      const response = await NotificationsService.updateNotificationLastSeen();
      let lastSeenTime = response.data?.lastNotificationSeenTime;

      if (!lastSeenTime) {
        lastSeenTime = new Date().toISOString();
      }

      NotificationsService.setNotificationLastSeenAt(lastSeenTime);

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
    } catch (error) {
      // Silent error handling
    }
  };

  const refresh = async () => {
    await executePoll();
  };

  const trackSubmittingDraft = (draftId) => {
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
  };

  const untrackSubmittingDraft = (draftId) => {
    setState((prev) => ({
      ...prev,
      submittingDraftIds: prev.submittingDraftIds.filter(
        (id) => id !== draftId,
      ),
      completedDrafts: [],
      failedDrafts: [],
    }));
  };

  const setNotificationPopupOpen = (isOpen) => {
    setIsNotificationPopupOpen(isOpen);

    if (isOpen) {
      setState((prev) => ({
        ...prev,
        latestPollCaseNumbers: [],
      }));
    }
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === "visible";
      isTabVisibleRef.current = isVisible;
    };

    isTabVisibleRef.current = document.visibilityState === "visible";
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopPolling();
    };
  }, []);

  useEffect(() => {
    if (isNotificationPopupOpen) {
      setShowToast(false);
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = null;
      }
      return;
    }
    if (
      state.latestPollCaseNumbers &&
      state.latestPollCaseNumbers.length > 0 &&
      state.isInitialized &&
      !isNotificationPopupOpen
    ) {
      if (!hasShownInitialToastRef.current) {
        hasShownInitialToastRef.current = true;
        return;
      }

      const count = state.latestPollCaseNumbers.length;
      const message =
        count === 1
          ? `New activity on Ticket #${state.latestPollCaseNumbers[0]}`
          : `${count} new notifications`;

      setToastMessage(message);
      setShowToast(true);

      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }

      toastTimeoutRef.current = setTimeout(() => {
        setShowToast(false);
      }, TOAST_DURATION_MS);
    }

    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, [
    state.latestPollCaseNumbers,
    state.isInitialized,
    isNotificationPopupOpen,
  ]);

  useEffect(() => {
    if (state.failedDrafts && state.failedDrafts.length > 0) {
      setShowFailedToast(true);
      setState((prev) => ({ ...prev, failedDrafts: [] }));
    }
  }, [state.failedDrafts]);

  useEffect(() => {
    if (!showFailedToast) {
      return;
    }

    if (failedToastTimeoutRef.current) {
      clearTimeout(failedToastTimeoutRef.current);
    }

    failedToastTimeoutRef.current = setTimeout(() => {
      setShowFailedToast(false);
    }, TOAST_DURATION_MS);

    return () => {
      if (failedToastTimeoutRef.current) {
        clearTimeout(failedToastTimeoutRef.current);
      }
    };
  }, [showFailedToast]);

  const value = {
    state,
    isInitialized: state.isInitialized,
    isLoading: state.isLoading,
    error: state.error,

    initialize,
    markAllAsRead,
    refresh,
    trackSubmittingDraft,
    untrackSubmittingDraft,
    setNotificationPopupOpen,

    getBadgeCount: () => state.totalCount,

    getBadgeText: () =>
      NotificationsService.formatBadgeText(state.totalCount, state.hasMore),

    getPopupData: () =>
      NotificationsService.getPopupData(
        state.caseNumbers,
        state.latestPollCaseNumbers,
      ),

    getCaseNumbers: () => [...state.caseNumbers],

    getCompletedDrafts: () => [...state.completedDrafts],
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {showToast && (
        <div className="notification-toast-global">
          <MiniAlert type="info" message={toastMessage} />
        </div>
      )}
      {showFailedToast && (
        <div className="notification-toast-global">
          <MiniAlert type="error" message={FAILED_DRAFT_TOAST_MESSAGE} />
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationProvider",
    );
  }
  return context;
};
