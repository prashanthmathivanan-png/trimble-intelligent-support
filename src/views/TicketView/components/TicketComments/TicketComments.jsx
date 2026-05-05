import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from "react";
import {
  ModusWcButton,
  ModusWcIcon,
  ModusWcLoader,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import {
  fetchComments,
  addComment,
  formatComment,
  debounce,
  getInitials,
} from "./utils/TicketCommentsUtils";
import { getItemFromLocalStorage } from "../../../../utils/LocalstorageUtil/localstorage-utils";
import { jwtDecode } from "jwt-decode";
import "./TicketComments.css";

const TicketComments = ({ caseNumber, isDisabled }) => {
  const [displayedComments, setDisplayedComments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadingDirection, setLoadingDirection] = useState(null);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    nextCursor: null,
    prevCursor: null,
    hasNext: false,
    hasPrevious: false,
  });
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [droppedNewerComments, setDroppedNewerComments] = useState([]);
  const [droppedOlderComments, setDroppedOlderComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingComments, setPendingComments] = useState([]);
  const scrollRestoreRef = useRef({
    shouldRestore: false,
    previousHeight: 0,
    previousTop: 0,
  });
  const commentsListRef = useRef(null);
  const requestSeqRef = useRef(0);
  const COMMENTS_PER_PAGE = 50;
  const MAX_WINDOW = 100;
  const SCROLL_THRESHOLD = 10;

  useEffect(() => {
    if (!caseNumber) {
      setDisplayedComments([]);
      setDroppedNewerComments([]);
      setDroppedOlderComments([]);
      setPendingComments([]);
      setCommentText("");
      setIsSubmitting(false);
      return;
    }

    setPendingComments([]);
    setCommentText("");
    setIsSubmitting(false);

    const loadInitialComments = async () => {
      requestSeqRef.current += 1;
      const currentRequestId = requestSeqRef.current;

      setIsLoading(true);
      setError(null);
      setDroppedNewerComments([]);
      setDroppedOlderComments([]);
      setHasScrolledToBottom(false);

      const result = await fetchComments(caseNumber, {
        limit: COMMENTS_PER_PAGE,
        sortCreatedAtDesc: true,
      });

      if (currentRequestId !== requestSeqRef.current) {
        return;
      }

      if (result.success) {
        const formattedComments = result.comments.map(formatComment);
        setDisplayedComments(formattedComments.reverse());
        setPagination(result.pagination);
      } else {
        setError(result.error);
      }

      setIsLoading(false);
    };

    loadInitialComments();
  }, [caseNumber]);

  useLayoutEffect(() => {
    if (
      commentsListRef.current &&
      !hasScrolledToBottom &&
      displayedComments.length > 0 &&
      !isLoading
    ) {
      commentsListRef.current.scrollTop = commentsListRef.current.scrollHeight;
      setHasScrolledToBottom(true);
    }
  }, [displayedComments.length, hasScrolledToBottom, isLoading]);

  useLayoutEffect(() => {
    if (scrollRestoreRef.current.shouldRestore && commentsListRef.current) {
      const newScrollHeight = commentsListRef.current.scrollHeight;
      const heightDiff =
        newScrollHeight - scrollRestoreRef.current.previousHeight;
      commentsListRef.current.scrollTop =
        scrollRestoreRef.current.previousTop + heightDiff;
      scrollRestoreRef.current.shouldRestore = false;
    }
  }, [displayedComments]);

  const loadOlderComments = async () => {
    if (droppedOlderComments.length > 0) {
      setIsLoadingMore(true);
      setLoadingDirection("up");

      const scrollContainer = commentsListRef.current;
      if (scrollContainer) {
        scrollRestoreRef.current = {
          shouldRestore: true,
          previousHeight: scrollContainer.scrollHeight,
          previousTop: scrollContainer.scrollTop,
        };
      }

      const toRestore = droppedOlderComments.slice(-COMMENTS_PER_PAGE);
      setDroppedOlderComments(
        droppedOlderComments.slice(0, -COMMENTS_PER_PAGE),
      );

      setDisplayedComments((prev) => {
        const combined = [...toRestore, ...prev];

        if (combined.length > MAX_WINDOW) {
          const toKeep = combined.slice(0, MAX_WINDOW);
          const dropped = combined.slice(MAX_WINDOW);
          setDroppedNewerComments((existing) => [...dropped, ...existing]);
          return toKeep;
        }

        return combined;
      });

      setTimeout(() => {
        setIsLoadingMore(false);
        setLoadingDirection(null);
      }, 100);
      return;
    }

    if (!pagination.hasNext || isLoadingMore) {
      return;
    }

    const scrollContainer = commentsListRef.current;
    if (scrollContainer) {
      scrollRestoreRef.current = {
        shouldRestore: true,
        previousHeight: scrollContainer.scrollHeight,
        previousTop: scrollContainer.scrollTop,
      };
    }

    setIsLoadingMore(true);
    setLoadingDirection("up");

    const result = await fetchComments(caseNumber, {
      cursor: pagination.nextCursor,
      direction: "next",
      limit: COMMENTS_PER_PAGE,
      sortCreatedAtDesc: true,
    });

    if (result.success) {
      const formattedComments = result.comments.map(formatComment).reverse();

      setDisplayedComments((prev) => {
        const combined = [...formattedComments, ...prev];

        if (combined.length > MAX_WINDOW) {
          const toKeep = combined.slice(0, MAX_WINDOW);
          const dropped = combined.slice(MAX_WINDOW);
          setDroppedNewerComments((existing) => [...dropped, ...existing]);
          return toKeep;
        }

        return combined;
      });

      setPagination(result.pagination);
    } else {
      setError(result.error);
      scrollRestoreRef.current.shouldRestore = false;
    }

    setIsLoadingMore(false);
    setLoadingDirection(null);
  };

  const loadNewerComments = () => {
    if (droppedNewerComments.length === 0 || isLoadingMore) {
      return;
    }

    setIsLoadingMore(true);
    setLoadingDirection("down");

    const toRestore = droppedNewerComments.slice(0, COMMENTS_PER_PAGE);
    setDroppedNewerComments(droppedNewerComments.slice(COMMENTS_PER_PAGE));

    setDisplayedComments((prev) => {
      const combined = [...prev, ...toRestore];

      if (combined.length > MAX_WINDOW) {
        const dropped = combined.slice(0, combined.length - MAX_WINDOW);
        const toKeep = combined.slice(-MAX_WINDOW);
        setDroppedOlderComments((existing) => [...existing, ...dropped]);
        return toKeep;
      }

      return combined;
    });

    setTimeout(() => {
      setIsLoadingMore(false);
      setLoadingDirection(null);
    }, 100);
  };

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    const atTop = scrollTop <= SCROLL_THRESHOLD;
    const atBottom =
      scrollTop + clientHeight >= scrollHeight - SCROLL_THRESHOLD;
    const canLoadOlder =
      (droppedOlderComments.length > 0 || pagination.hasNext) && !isLoadingMore;
    const canLoadNewer = droppedNewerComments.length > 0 && !isLoadingMore;

    if (atTop && canLoadOlder) {
      loadOlderComments();
    }

    if (atBottom && canLoadNewer) {
      loadNewerComments();
    }
  };

  const handleScrollRef = useRef(handleScroll);
  useEffect(() => {
    handleScrollRef.current = handleScroll;
  }, [handleScroll]);

  const handleScrollDebouncedRef = useRef();
  if (!handleScrollDebouncedRef.current) {
    handleScrollDebouncedRef.current = debounce((...args) => {
      if (handleScrollRef.current) {
        handleScrollRef.current(...args);
      }
    }, 100);
  }
  const handleScrollDebounced = handleScrollDebouncedRef.current;

  useEffect(() => {
    return () => {
      if (
        handleScrollDebouncedRef.current &&
        handleScrollDebouncedRef.current.cancel
      ) {
        handleScrollDebouncedRef.current.cancel();
      }
    };
  }, []);

  const handleSubmitComment = async () => {
    if (!commentText.trim() || isSubmitting || isDisabled) {
      return;
    }

    const idToken = getItemFromLocalStorage("idToken");

    if (!idToken) {
      return;
    }

    let tidName = "You";
    let tidAvatar = "YO";

    try {
      const tidIdTokenDecoded = jwtDecode(idToken);
      const givenName = tidIdTokenDecoded?.given_name || "";
      const familyName = tidIdTokenDecoded?.family_name || "";

      if (givenName && familyName) {
        tidName = `${givenName} ${familyName}`;
        tidAvatar = getInitials(tidName);
      }
    } catch (error) {
      console.error("Error decoding token:", error);
    }

    const tempId = `temp-${Date.now()}`;
    const tempComment = {
      id: tempId,
      author: tidName,
      avatar: tidAvatar,
      text: commentText.trim(),
      timestamp: "Sending...",
      isPending: true,
      status: "sending",
    };
    setPendingComments((prev) => [...prev, tempComment]);
    setCommentText("");
    setIsSubmitting(true);

    setTimeout(() => {
      if (commentsListRef.current) {
        commentsListRef.current.scrollTop =
          commentsListRef.current.scrollHeight;
      }
    }, 50);

    const result = await addComment(caseNumber, tempComment.text);

    if (result.success) {
      const refreshResult = await fetchComments(caseNumber, {
        limit: COMMENTS_PER_PAGE,
        sortCreatedAtDesc: true,
      });

      if (refreshResult.success) {
        const formattedComments = refreshResult.comments.map(formatComment);
        setDisplayedComments(formattedComments.reverse());
        setPagination(refreshResult.pagination);
        setPendingComments((prev) => prev.filter((c) => c.id !== tempId));

        setTimeout(() => {
          if (commentsListRef.current) {
            commentsListRef.current.scrollTop =
              commentsListRef.current.scrollHeight;
          }
        }, 50);
      } else {
        setPendingComments((prev) =>
          prev.map((c) =>
            c.id === tempId
              ? {
                  ...c,
                  status: "success",
                  timestamp: formatComment({
                    createdAt: new Date().toISOString(),
                  }).timestamp,
                  error: "Comment sent, but failed to refresh list",
                }
              : c,
          ),
        );
      }
    } else {
      setPendingComments((prev) =>
        prev.map((c) =>
          c.id === tempId
            ? {
                ...c,
                status: "failed",
                error: result.error,
                timestamp: "",
              }
            : c,
        ),
      );
    }

    setIsSubmitting(false);
  };

  const handleRetryComment = async (commentId) => {
    const pendingComment = pendingComments.find((c) => c.id === commentId);
    if (!pendingComment) return;

    setPendingComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? { ...c, status: "sending", timestamp: "Sending..." }
          : c,
      ),
    );

    const result = await addComment(caseNumber, pendingComment.text);

    if (result.success) {
      const refreshResult = await fetchComments(caseNumber, {
        limit: COMMENTS_PER_PAGE,
        sortCreatedAtDesc: true,
      });

      if (refreshResult.success) {
        const formattedComments = refreshResult.comments.map(formatComment);
        setDisplayedComments(formattedComments.reverse());
        setPagination(refreshResult.pagination);
        setPendingComments((prev) => prev.filter((c) => c.id !== commentId));

        setTimeout(() => {
          if (commentsListRef.current) {
            commentsListRef.current.scrollTop =
              commentsListRef.current.scrollHeight;
          }
        }, 50);
      } else {
        setPendingComments((prev) =>
          prev.map((c) =>
            c.id === commentId
              ? {
                  ...c,
                  status: "success",
                  timestamp: formatComment({
                    createdAt: new Date().toISOString(),
                  }).timestamp,
                  error: "Comment sent, but failed to refresh list",
                }
              : c,
          ),
        );
      }
    } else {
      setPendingComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? {
                ...c,
                status: "failed",
                error: result.error,
                timestamp: "",
              }
            : c,
        ),
      );
    }
  };

  const handleRetryCommentMemoized = useCallback(
    (commentId) => {
      handleRetryComment(commentId);
    },
    [caseNumber, pendingComments],
  );

  const renderComment = (comment) => {
    const isFailed = comment.status === "failed";

    return (
      <div key={comment.id} className="comment-card">
        <div className="comment-body">
          <div className="user-avatar">
            <ModusWcTypography size="md" weight="semibold">
              {comment.avatar}
            </ModusWcTypography>
          </div>
          <div className="comment-meta">
            <ModusWcTypography size="sm" weight="semibold">
              {comment.author}
            </ModusWcTypography>
            {comment.text && (
              <ModusWcTypography
                size="md"
                weight="normal"
                customClass="comment-text"
              >
                {comment.text}
              </ModusWcTypography>
            )}
          </div>
        </div>
        <div className="comment-footer">
          {!isFailed && (
            <ModusWcTypography
              size="xs"
              weight="light"
              key={`comment-timestamp-${comment.id}`}
              customClass={
                comment.timestamp === "Sending..."
                  ? "comment-timestamp comment-timestamp-sending"
                  : "comment-timestamp"
              }
            >
              {comment.timestamp || ""}
            </ModusWcTypography>
          )}
          {isFailed && (
            <div className="comment-failed-actions">
              <ModusWcTypography
                size="xs"
                weight="light"
                customClass="comment-error"
              >
                Sending Failed
              </ModusWcTypography>
              <ModusWcButton
                size="xs"
                variant="borderless"
                color="danger"
                disabled={isDisabled}
                onClick={() => handleRetryCommentMemoized(comment.id)}
              >
                <ModusWcIcon name="refresh" customClass="comment-retry-icon" />
                Retry
              </ModusWcButton>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderCommentsList = () => {
    return (
      <div
        className={`comments-list ${isLoadingMore ? "loading" : ""}`}
        ref={commentsListRef}
        onScroll={handleScrollDebounced}
        role="feed"
        aria-label="Comments feed"
        aria-busy={isLoading || isLoadingMore}
      >
        {isLoadingMore && loadingDirection === "up" && (
          <div className="load-more-indicator">
            <ModusWcLoader
              size="xs"
              color="accent"
              variant="spinner"
              slot="icon"
              aria-label="Loading older comments"
            />
          </div>
        )}

        {error ? (
          <div className="comments-error">
            <ModusWcTypography size="sm" weight="light">
              Apologies, could not load the comments
            </ModusWcTypography>
          </div>
        ) : isLoading &&
          displayedComments.length === 0 &&
          pendingComments.length === 0 ? (
          <div
            className="loading-more-comments"
            role="status"
            aria-live="polite"
          >
            <ModusWcLoader
              size="xs"
              color="accent"
              variant="spinner"
              slot="icon"
              aria-label="Loading comments"
            />
          </div>
        ) : displayedComments.length === 0 && pendingComments.length === 0 ? (
          <div className="no-comments">
            <ModusWcTypography size="md" weight="light">
              No comments yet
            </ModusWcTypography>
          </div>
        ) : (
          <>
            {displayedComments.map(renderComment)}
            {pendingComments.map(renderComment)}
          </>
        )}

        {isLoadingMore && loadingDirection === "down" && (
          <div className="load-more-indicator">
            <ModusWcLoader
              size="xs"
              color="accent"
              variant="spinner"
              slot="icon"
              aria-label="Loading newer comments"
            />
          </div>
        )}
      </div>
    );
  };

  const renderAddCommentSection = () => {
    return (
      <div className="add-comment-section">
        <div className="comment-input-wrapper">
          <textarea
            className="comment-input"
            placeholder="Add Comments"
            rows="3"
            key="comment-input"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            disabled={isDisabled || isSubmitting}
            maxLength={3480}
          ></textarea>
          <div className="comment-input-footer">
            <ModusWcButton
              size="sm"
              variant="primary"
              customClass="comment-submit-button"
              key="comment-submit-button"
              disabled={isDisabled || isSubmitting || !commentText.trim()}
              onClick={handleSubmitComment}
            >
              Submit
            </ModusWcButton>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="ticket-comments-container">
      <ModusWcTypography size="2xl" weight="light">
        Comments
      </ModusWcTypography>
      <div className="ticket-comments">
        {renderCommentsList()}
        {renderAddCommentSection()}
      </div>
    </div>
  );
};

export default TicketComments;
