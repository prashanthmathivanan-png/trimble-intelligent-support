import React, { useState, useEffect, useCallback } from "react";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { EmailsService } from "../../../../services/CaseManagementServices/emailsService";
import EmailThreadList from "./components/EmailThreadList/EmailThreadList";
import EmailExpandedView from "./components/EmailExpandedView/EmailExpandedView";
import {
  getInitials,
  formatDate,
  formatFullDate,
  formatFileSize,
} from "./utils/emailUtils";
import { EMAIL_PAGINATION_LIMITS } from "./constants";
import "./TicketTimeline.css";

const TicketTimeline = ({ caseNumber, onExpandChange }) => {
  const [emailThreads, setEmailThreads] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedThread, setSelectedThread] = useState(null);
  const [threadReplies, setThreadReplies] = useState([]);
  const [isLoadingReplies, setIsLoadingReplies] = useState(false);

  const [threadsPagination, setThreadsPagination] = useState({
    nextCursor: null,
    hasNext: false,
  });
  const [isLoadingMoreThreads, setIsLoadingMoreThreads] = useState(false);
  const [loadMoreThreadsError, setLoadMoreThreadsError] = useState(null);

  const [repliesPagination, setRepliesPagination] = useState({
    nextCursor: null,
    hasNext: false,
  });
  const [isLoadingMoreReplies, setIsLoadingMoreReplies] = useState(false);
  const [loadMoreRepliesError, setLoadMoreRepliesError] = useState(null);

  const loadEmailThreads = useCallback(async () => {
    if (!caseNumber) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const result = await EmailsService.getCaseEmailThreads(caseNumber, {
        limit: EMAIL_PAGINATION_LIMITS.THREADS_DEFAULT,
      });

      setEmailThreads(result.threads || []);
      setThreadsPagination({
        nextCursor: result.pagination?.nextCursor || null,
        hasNext: result.pagination?.hasNext || false,
      });
    } catch (err) {
      console.error("Error fetching email threads:", err);
      setError(err.message || "Failed to load email threads");
    } finally {
      setIsLoading(false);
    }
  }, [caseNumber]);

  const loadMoreThreads = useCallback(async () => {
    if (!threadsPagination.hasNext || isLoadingMoreThreads) {
      return;
    }

    try {
      setIsLoadingMoreThreads(true);
      setLoadMoreThreadsError(null);

      const result = await EmailsService.getCaseEmailThreads(caseNumber, {
        cursor: threadsPagination.nextCursor,
        direction: "next",
        limit: EMAIL_PAGINATION_LIMITS.THREADS_DEFAULT,
      });

      setEmailThreads((prev) => [...prev, ...(result.threads || [])]);
      setThreadsPagination({
        nextCursor: result.pagination?.nextCursor || null,
        hasNext: result.pagination?.hasNext || false,
      });
    } catch (err) {
      console.error("Error loading more threads:", err);
      setLoadMoreThreadsError(err.message || "Failed to load more threads");
    } finally {
      setIsLoadingMoreThreads(false);
    }
  }, [caseNumber, threadsPagination, isLoadingMoreThreads]);

  useEffect(() => {
    loadEmailThreads();
  }, [loadEmailThreads]);

  const handleThreadClick = async (thread) => {
    try {
      setSelectedThread(thread);
      setIsLoadingReplies(true);
      setError(null); // Clear previous errors
      onExpandChange?.(true);

      const result = await EmailsService.getCaseEmailThreadReplies(
        caseNumber,
        thread.threadKey,
        { limit: EMAIL_PAGINATION_LIMITS.REPLIES_DEFAULT },
      );

      setThreadReplies(result.replies || []);
      setRepliesPagination({
        nextCursor: result.pagination?.nextCursor || null,
        hasNext: result.pagination?.hasNext || false,
      });
    } catch (err) {
      console.error("Error fetching thread replies:", err);
      setError(err.message || "Failed to load email thread");
      setThreadReplies([]); // Set empty array so the empty state shows with back button
      setRepliesPagination({ nextCursor: null, hasNext: false });
    } finally {
      setIsLoadingReplies(false);
    }
  };

  const loadMoreReplies = useCallback(async () => {
    if (!repliesPagination.hasNext || !selectedThread || isLoadingMoreReplies) {
      return;
    }

    try {
      setIsLoadingMoreReplies(true);
      setLoadMoreRepliesError(null);

      const result = await EmailsService.getCaseEmailThreadReplies(
        caseNumber,
        selectedThread.threadKey,
        {
          cursor: repliesPagination.nextCursor,
          direction: "next",
          limit: EMAIL_PAGINATION_LIMITS.REPLIES_DEFAULT,
        },
      );

      setThreadReplies((prev) => [...prev, ...(result.replies || [])]);
      setRepliesPagination({
        nextCursor: result.pagination?.nextCursor || null,
        hasNext: result.pagination?.hasNext || false,
      });
    } catch (err) {
      console.error("Error loading more replies:", err);
      setLoadMoreRepliesError(err.message || "Failed to load more replies");
    } finally {
      setIsLoadingMoreReplies(false);
    }
  }, [caseNumber, selectedThread, repliesPagination, isLoadingMoreReplies]);

  const handleBackToList = () => {
    setSelectedThread(null);
    setThreadReplies([]);
    setRepliesPagination({ nextCursor: null, hasNext: false });
    setError(null);
    setLoadMoreRepliesError(null);
    onExpandChange?.(false);
  };

  return (
    <div className={`ticket-timeline ${selectedThread ? "expanded" : ""}`}>
      <div className="ticket-timeline-header">
        <ModusWcTypography size="2xl" weight="light">
          E-mail
        </ModusWcTypography>
      </div>
      <div className="ticket-timeline-content">
        {selectedThread ? (
          <EmailExpandedView
            isLoadingReplies={isLoadingReplies}
            threadReplies={threadReplies}
            onBackToList={handleBackToList}
            getInitials={getInitials}
            formatFullDate={formatFullDate}
            formatFileSize={formatFileSize}
            error={error}
            hasMoreReplies={repliesPagination.hasNext}
            onLoadMore={loadMoreReplies}
            isLoadingMore={isLoadingMoreReplies}
            loadMoreError={loadMoreRepliesError}
          />
        ) : (
          <EmailThreadList
            isLoading={isLoading}
            error={error}
            emailThreads={emailThreads}
            onThreadClick={handleThreadClick}
            formatDate={formatDate}
            getInitials={getInitials}
            hasMore={threadsPagination.hasNext}
            onLoadMore={loadMoreThreads}
            isLoadingMore={isLoadingMoreThreads}
            loadMoreError={loadMoreThreadsError}
          />
        )}
      </div>
    </div>
  );
};

export default TicketTimeline;
