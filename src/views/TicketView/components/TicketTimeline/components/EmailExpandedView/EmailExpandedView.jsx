import React, { useState } from "react";
import {
  ModusWcTypography,
  ModusWcLoader,
  ModusWcIcon,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import EmailMessage from "../EmailMessage/EmailMessage";
import "./EmailExpandedView.css";

const EmailExpandedView = ({
  isLoadingReplies,
  threadReplies,
  onBackToList,
  getInitials,
  formatFullDate,
  formatFileSize,
  error,
  hasMoreReplies,
  onLoadMore,
  isLoadingMore,
  loadMoreError,
}) => {
  const [expandedEmailIndex, setExpandedEmailIndex] = useState(0);

  if (isLoadingReplies) {
    return (
      <div className="email-expanded-loading" role="status" aria-live="polite">
        <ModusWcLoader
          size="xs"
          color="accent"
          variant="spinner"
          slot="icon"
          aria-label="Loading email"
        />
      </div>
    );
  }

  if (threadReplies.length === 0) {
    return (
      <div className="email-expanded">
        <div className="email-expanded-header">
          <ModusWcTypography size="3xl" weight="semibold">
            Email Details
          </ModusWcTypography>
          <ModusWcButton size="md" variant="borderless" onClick={onBackToList}>
            <ModusWcIcon name="close" customClass="email-close-icon" />
          </ModusWcButton>
        </div>
        <div className="email-expanded-error" role="alert" aria-live="polite">
          <ModusWcTypography size="sm" weight="light">
            {error || "No email details found in this case"}
          </ModusWcTypography>
        </div>
      </div>
    );
  }

  const firstEmail = threadReplies[0];

  return (
    <div className="email-expanded">
      <div className="email-expanded-header">
        <ModusWcTypography size="3xl" weight="semibold">
          {firstEmail?.subject}
        </ModusWcTypography>
        <ModusWcButton size="md" variant="borderless" onClick={onBackToList}>
          <ModusWcIcon name="close" customClass="email-close-icon" />
        </ModusWcButton>
      </div>

      <div className="email-messages">
        {threadReplies.map((reply, index) => (
          <EmailMessage
            key={reply.emailId}
            reply={reply}
            getInitials={getInitials}
            formatFullDate={formatFullDate}
            formatFileSize={formatFileSize}
            isExpanded={expandedEmailIndex === index}
            onToggle={() =>
              setExpandedEmailIndex((currentIndex) =>
                currentIndex === index ? null : index,
              )
            }
          />
        ))}

        {hasMoreReplies && (
          <div className="email-expanded-load-more-replies">
            {isLoadingMore ? (
              <ModusWcLoader
                size="xs"
                color="accent"
                variant="spinner"
                aria-label="Loading more replies"
              />
            ) : (
              <ModusWcButton
                variant="outlined"
                color="tertiary"
                size="xs"
                onClick={onLoadMore}
              >
                Load More Replies
              </ModusWcButton>
            )}
            {loadMoreError && (
              <div
                className="email-expanded-load-more-error"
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
    </div>
  );
};

export default EmailExpandedView;
