import React from "react";
import {
  ModusWcTypography,
  ModusWcLoader,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import EmailThreadListItem from "../EmailThreadListItem/EmailThreadListItem";
import { EMAIL_ERROR_MESSAGES } from "../../constants";
import "./EmailThreadList.css";

const EmailThreadList = ({
  isLoading,
  error,
  emailThreads,
  onThreadClick,
  formatDate,
  getInitials,
  hasMore,
  onLoadMore,
  isLoadingMore,
  loadMoreError,
}) => {
  if (isLoading) {
    return (
      <div className="email-thread-loading" role="status" aria-live="polite">
        <ModusWcLoader
          size="xs"
          color="accent"
          variant="spinner"
          aria-label="Loading emails"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="email-thread-error" role="alert" aria-live="polite">
        <ModusWcTypography size="md" weight="light">
          {error}
        </ModusWcTypography>
      </div>
    );
  }

  if (emailThreads.length === 0) {
    return (
      <div className="email-thread-empty">
        <ModusWcTypography size="md" weight="light">
          {EMAIL_ERROR_MESSAGES.NO_THREADS}
        </ModusWcTypography>
      </div>
    );
  }

  return (
    <div className="email-list">
      {emailThreads.map((thread) => (
        <EmailThreadListItem
          key={thread.emailId}
          thread={thread}
          onThreadClick={onThreadClick}
          formatDate={formatDate}
          getInitials={getInitials}
        />
      ))}

      {hasMore && (
        <div className="email-thread-list-load-more">
          {isLoadingMore ? (
            <ModusWcLoader
              size="xs"
              color="accent"
              variant="spinner"
              aria-label="Loading more emails"
            />
          ) : (
            <ModusWcButton
              variant="outlined"
              color="tertiary"
              size="xs"
              onClick={onLoadMore}
            >
              Load More Emails
            </ModusWcButton>
          )}
          {loadMoreError && (
            <div
              className="email-thread-list-load-more-error"
              role="alert"
              aria-live="polite"
            >
              <ModusWcTypography size="sm" weight="light">
                {loadMoreError}
              </ModusWcTypography>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmailThreadList;
