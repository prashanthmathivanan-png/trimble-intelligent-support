import React from "react";
import {
  ModusWcTypography,
  ModusWcIcon,
} from "@trimble-oss/moduswebcomponents-react";
import "./EmailThreadListItem.css";

const EmailThreadListItem = ({
  thread,
  onThreadClick,
  formatDate,
  getInitials,
}) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onThreadClick(thread);
    }
  };

  return (
    <div
      className="email-thread-item"
      onClick={() => onThreadClick(thread)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Email from ${thread.fromName}, subject: ${thread.subject}`}
    >
      <div className="email-avatar">
        <ModusWcTypography size="lg" weight="semibold">
          {getInitials(thread.fromName, true)}
        </ModusWcTypography>
      </div>
      <div className="email-thread-content">
        <div className="email-thread-subject-row">
          <ModusWcTypography
            size="lg"
            weight="semibold"
            customClass="email-thread-from-name"
          >
            {thread.fromName}
          </ModusWcTypography>
          <div className="email-thread-meta-icons">
            {thread.hasAttachments && (
              <>
                <ModusWcIcon
                  name="paperclip"
                  customClass="email-attachment-icon"
                />
              </>
            )}
            <ModusWcTypography
              size="sm"
              weight="light"
              customClass="email-thread-time"
            >
              {formatDate(thread.createdAt)}
            </ModusWcTypography>
          </div>
        </div>
        <div className="email-thread-email-info">
          <ModusWcTypography
            size="lg"
            weight="light"
            customClass="email-thread-email"
          >
            {thread.fromAddress}
          </ModusWcTypography>
        </div>
        <div className="email-thread-subject-row">
          <ModusWcTypography
            size="md"
            weight="normal"
            customClass="email-thread-subject"
          >
            {thread.subject}
          </ModusWcTypography>
        </div>
      </div>
    </div>
  );
};

export default EmailThreadListItem;
