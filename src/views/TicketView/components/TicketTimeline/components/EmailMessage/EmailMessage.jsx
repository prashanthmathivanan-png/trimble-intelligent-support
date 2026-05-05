import React, { useMemo, useCallback } from "react";
import {
  ModusWcTypography,
  ModusWcIcon,
  ModusWcChip,
} from "@trimble-oss/moduswebcomponents-react";
import {
  sanitizeHtml,
  getFirstLinePreview,
} from "../../utils/emailSecurityUtils";
import "./EmailMessage.css";
import { getTruncatedFileName } from "../../utils/emailUtils";

/**
 * EmailMessage Component
 * Displays an individual email message with expand/collapse functionality
 *
 * Security: Sanitizes HTML content before rendering to prevent XSS
 * Performance: Uses React.memo and useMemo for optimization
 */
const EmailMessage = ({
  reply,
  getInitials,
  formatFullDate,
  formatFileSize,
  isExpanded,
  onToggle,
}) => {
  if (!reply || !reply.emailId) {
    return null;
  }

  const isHtmlContent = useMemo(
    () => reply?.bodyType === "html",
    [reply?.bodyType],
  );

  const recipientLines = useMemo(() => {
    if (!reply?.to || typeof reply.to !== "string") return [];
    return reply.to
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);
  }, [reply?.to]);

  const sanitizedBody = useMemo(() => {
    if (!reply?.body) return "";
    return isHtmlContent ? sanitizeHtml(reply.body) : reply.body;
  }, [isHtmlContent, reply?.body]);

  const previewText = useMemo(
    () => getFirstLinePreview(reply?.body, isHtmlContent),
    [reply?.body, isHtmlContent],
  );

  const initials = useMemo(() => {
    if (!getInitials || typeof getInitials !== "function") return "??";
    if (!reply?.fromName) return "??";
    return getInitials(reply.fromName, true);
  }, [getInitials, reply?.fromName]);

  const formattedDate = useMemo(() => {
    if (!formatFullDate || typeof formatFullDate !== "function") return "";
    if (!reply?.createdAt) return "";
    return formatFullDate(reply.createdAt);
  }, [formatFullDate, reply?.createdAt]);

  const handleToggleExpand = useCallback(() => {
    if (onToggle && typeof onToggle === "function") {
      onToggle();
    }
  }, [onToggle]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleToggleExpand();
      }
    },
    [handleToggleExpand],
  );

  return (
    <div className={`email-message ${isExpanded ? "expanded" : "collapsed"}`}>
      <div className="email-avatar-large">
        <ModusWcTypography size="lg" weight="semibold">
          {initials}
        </ModusWcTypography>
      </div>

      <div
        className="email-message-main"
        onClick={handleToggleExpand}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-label={`Email from ${reply.fromName || "Unknown"}, ${isExpanded ? "collapse" : "expand"}`}
      >
        <div className="email-message-header-section">
          <div className="email-message-sender-row">
            <div className="email-message-sender-info">
              <div className="email-message-sender-info-first-row-container">
                <div className="email-message-sender-info-row">
                  <ModusWcTypography size="lg" weight="semibold">
                    {reply.fromName || "Unknown Sender"}
                  </ModusWcTypography>
                  <ModusWcTypography
                    size="md"
                    weight="light"
                    customClass="email-message-sender-address"
                  >
                    &lt;{reply.fromAddress || "no-reply@unknown.com"}&gt;
                  </ModusWcTypography>
                </div>
                <ModusWcTypography
                  size="sm"
                  weight="light"
                  customClass="email-message-time"
                >
                  {formattedDate}
                </ModusWcTypography>
              </div>
              <div className="email-message-recipients-large">
                <ModusWcTypography size="md" weight="light">
                  to:{" "}
                </ModusWcTypography>
                <div className="email-recipients-list">
                  {recipientLines.length > 0 ? (
                    recipientLines.map((recipient, idx) => (
                      <ModusWcTypography
                        key={`recipient-${reply.emailId}-${idx}`}
                        size="md"
                        weight="light"
                      >
                        {recipient}
                        {idx < recipientLines.length - 1 ? "," : ""}
                      </ModusWcTypography>
                    ))
                  ) : (
                    <ModusWcTypography size="md" weight="light">
                      (no recipients)
                    </ModusWcTypography>
                  )}
                </div>
                {reply.cc && (
                  <div className="email-recipients-list">
                    <ModusWcTypography size="md" weight="light">
                      , cc:{" "}
                    </ModusWcTypography>
                    <ModusWcTypography size="md" weight="light">
                      {reply.cc}
                    </ModusWcTypography>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className={`email-message-content ${isExpanded ? "" : "preview"}`}>
          {!isExpanded && (
            <>
              <div className="email-message-preview">
                <ModusWcTypography size="md" weight="light">
                  {previewText}
                </ModusWcTypography>
              </div>
              <div className="email-message-overlay" />
            </>
          )}

          {isExpanded && (
            <>
              {isHtmlContent ? (
                <div
                  className="email-message-body"
                  dangerouslySetInnerHTML={{ __html: sanitizedBody }}
                />
              ) : (
                <div className="email-message-body email-message-body-text">
                  {sanitizedBody}
                </div>
              )}

              {reply.attachmentInfo &&
                Array.isArray(reply.attachmentInfo) &&
                reply.attachmentInfo.length > 0 && (
                  <div
                    className="email-message-attachments"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {reply.attachmentInfo.map((attachment, fileIndex) => {
                      if (!attachment || !attachment.FileName) return null;
                      return (
                        <div
                          key={`attachment-${reply.emailId}-${fileIndex}`}
                          className="email-attachment-item"
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                            }
                          }}
                          aria-label={`Attachment: ${attachment.FileName}`}
                        >
                          <ModusWcChip
                            label={getTruncatedFileName(attachment.FileName)}
                            size="md"
                            variant="filled"
                            shape="rectangle"
                          >
                            <ModusWcIcon name="file" size="xs" />
                          </ModusWcChip>
                        </div>
                      );
                    })}
                  </div>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(EmailMessage);
