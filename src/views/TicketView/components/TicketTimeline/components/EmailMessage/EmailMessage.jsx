import React, { useMemo, useCallback } from "react";
import {
  ModusWcTypography,
  ModusWcIcon,
  ModusWcChip,
  ModusWcTooltip,
} from "@trimble-oss/moduswebcomponents-react";
import { sanitizeHtml, getFirstLinePreview } from "../../utils/emailSecurityUtils";
import "./EmailMessage.css";
import { getTruncatedFileName, handleCaseDownloadAttachment } from "../../utils/emailUtils";

/**
 * Check if an attachment is an image file
 * @param {Object} attachment - Attachment object
 * @returns {boolean} True if the attachment is an image
 */
const isImageAttachment = (attachment) => {
  if (!attachment?.contentType && !attachment?.fileName) return false;

  const imageTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
  if (attachment.contentType && imageTypes.includes(attachment.contentType.toLowerCase())) {
    return true;
  }

  const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
  const fileName = attachment.fileName?.toLowerCase() || "";
  return imageExtensions.some((ext) => fileName.endsWith(ext));
};

/**
 * EmailMessage Component
 * Displays an individual email message with expand/collapse functionality
 *
 * Security: Sanitizes HTML content before rendering to prevent XSS
 * Performance: Uses React.memo and useMemo for optimization
 */
const EmailMessage = ({
  reply,
  caseNumber,
  getInitials,
  formatFullDate,
  formatFileSize,
  isExpanded,
  onToggle,
}) => {
  const isHtmlContent = useMemo(() => reply?.bodyType === "html", [reply?.bodyType]);

  const recipientLines = useMemo(() => {
    if (!reply?.to || typeof reply.to !== "string") return [];
    return reply.to
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);
  }, [reply?.to]);

  const ccLine = useMemo(() => {
    if (!reply?.cc || typeof reply.cc !== "string") return "";
    return reply.cc
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean)
      .join(", ");
  }, [reply?.cc]);

  const bccLine = useMemo(() => {
    if (!reply?.bcc || typeof reply.bcc !== "string") return "";
    return reply.bcc
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean)
      .join(", ");
  }, [reply?.bcc]);

  const sanitizedBody = useMemo(() => {
    if (!reply?.body) return "";
    return isHtmlContent ? sanitizeHtml(reply.body) : reply.body;
  }, [isHtmlContent, reply?.body]);

  const previewText = useMemo(
    () => getFirstLinePreview(reply?.body, isHtmlContent),
    [reply?.body, isHtmlContent]
  );

  const initials = useMemo(() => {
    if (!getInitials || typeof getInitials !== "function") return "??";
    if (!reply?.fromName) return "??";
    return getInitials(reply.fromName);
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
    [handleToggleExpand]
  );

  if (!reply || !reply.emailId) {
    return null;
  }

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
                <ModusWcTypography size="sm" weight="light" customClass="email-message-time">
                  {formattedDate}
                </ModusWcTypography>
              </div>
              <div className="email-message-recipients-large">
                <ModusWcTypography size="md" weight="light" customClass="email-recipient-line">
                  to: {recipientLines.length > 0 ? recipientLines.join(", ") : "(no recipients)"}
                </ModusWcTypography>
                {ccLine && (
                  <ModusWcTypography size="md" weight="light" customClass="email-recipient-line">
                    cc: {ccLine}
                  </ModusWcTypography>
                )}
                {bccLine && (
                  <ModusWcTypography size="md" weight="light" customClass="email-recipient-line">
                    bcc: {bccLine}
                  </ModusWcTypography>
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
                <div className="email-message-body email-message-body-text">{sanitizedBody}</div>
              )}

              {reply.attachmentInfo &&
                Array.isArray(reply.attachmentInfo) &&
                reply.attachmentInfo.length > 0 && (
                  <div className="email-message-attachments" onClick={(e) => e.stopPropagation()}>
                    {reply.attachmentInfo.map((attachment, fileIndex) => {
                      if (!attachment || !attachment.fileName) return null;

                      const fileSize = attachment.fileSize ?? attachment.size;
                      const tooltipContent = `${attachment.fileName}${fileSize > 0 ? ` (${formatFileSize ? formatFileSize(fileSize) : fileSize + " B"})` : ""}`;

                      return (
                        <div
                          key={`attachment-${reply.emailId}-${fileIndex}`}
                          className="email-attachment-item"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCaseDownloadAttachment(attachment, caseNumber, reply.emailId);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                            }
                          }}
                          aria-label={`Attachment: ${attachment.fileName}`}
                        >
                          <ModusWcTooltip content={tooltipContent} position="top">
                            <ModusWcChip
                              label={getTruncatedFileName(attachment.fileName)}
                              size="md"
                              variant="filled"
                              shape="rectangle"
                            >
                              <ModusWcIcon
                                name={isImageAttachment(attachment) ? "image" : "file"}
                                size="xs"
                              />
                            </ModusWcChip>
                          </ModusWcTooltip>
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
