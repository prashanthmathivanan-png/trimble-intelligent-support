import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import EmailMessage from "./EmailMessage";
import { handleCaseDownloadAttachment } from "../../utils/emailUtils";

vi.mock("../../utils/emailUtils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    handleCaseDownloadAttachment: vi.fn(),
  };
});

const mockReply = {
  emailId: "email-123",
  fromName: "John Doe",
  fromAddress: "john.doe@example.com",
  to: "support@example.com",
  cc: "manager@example.com",
  bcc: "hidden@example.com",
  subject: "Test Email Subject",
  createdAt: "2025-12-05T13:22:00Z",
  body: "<p>This is the email body content.</p>",
  bodyType: "html",
  attachmentInfo: [
    { attachmentId: "at1", fileName: "document.pdf", fileSize: 102400 },
    {
      attachmentId: "at2",
      fileName: "image.jpg",
      fileSize: 204800,
      contentType: "image/jpeg",
    },
  ],
};

const mockGetInitials = () => "JD";
const mockFormatFullDate = () => "12/05/2025, 01:22 PM";
const mockFormatFileSize = (size) => (size / 1024).toFixed(1) + " KB";

describe("EmailMessage", () => {
  it("renders message with correct content", () => {
    render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText(/john\.doe@example\.com/)).toBeInTheDocument();
    expect(screen.getByText("12/05/2025, 01:22 PM")).toBeInTheDocument();
  });

  it("displays email details correctly", () => {
    render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/support@example\.com/)).toBeInTheDocument();
    expect(screen.getByText(/manager@example\.com/)).toBeInTheDocument();
    expect(screen.getByText(/john\.doe@example\.com/)).toBeInTheDocument();
  });

  it("renders email body with HTML", () => {
    const { container } = render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    const bodyElement = container.querySelector(".email-message-body");
    expect(bodyElement).toBeInTheDocument();
    expect(bodyElement.innerHTML).toContain("This is the email body content");
  });

  it("displays attachments when present", () => {
    const { container } = render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    const attachmentItems = container.querySelectorAll(".email-attachment-item");
    expect(attachmentItems).toHaveLength(2);
  });

  it("does not display cc or bcc fields when they are empty", () => {
    const replyWithoutCcBcc = { ...mockReply, cc: "", bcc: "" };
    render(
      <MemoryRouter>
        <EmailMessage
          reply={replyWithoutCcBcc}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.queryByText(/cc:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/bcc:/)).not.toBeInTheDocument();
  });

  it("does not display attachments section when no attachments", () => {
    const replyWithoutAttachments = { ...mockReply, attachmentInfo: null };
    render(
      <MemoryRouter>
        <EmailMessage
          reply={replyWithoutAttachments}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.queryByText("document.pdf")).not.toBeInTheDocument();
  });

  it("displays initials in avatar", () => {
    render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("displays bcc field when bcc is present", () => {
    render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/bcc:/)).toBeInTheDocument();
    expect(screen.getByText(/hidden@example\.com/)).toBeInTheDocument();
  });

  it("renders without errors when recipient list is very long", () => {
    const longRecipientList = Array.from({ length: 20 }, (_, i) => `user${i}@example.com`).join(
      ", "
    );
    const replyWithManyRecipients = {
      ...mockReply,
      to: longRecipientList,
      cc: "cc1@example.com, cc2@example.com, cc3@example.com",
      bcc: "bcc1@example.com, bcc2@example.com, bcc3@example.com",
    };
    render(
      <MemoryRouter>
        <EmailMessage
          reply={replyWithManyRecipients}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/user0@example\.com/)).toBeInTheDocument();
    expect(screen.getByText(/^cc:/)).toBeInTheDocument();
    expect(screen.getByText(/^bcc:/)).toBeInTheDocument();
  });

  it("passes emailId to handleCaseDownloadAttachment on attachment click", () => {
    const caseId = "5001234567890ABCDE";
    const { container } = render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          caseNumber={caseId}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={true}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    const attachmentItems = container.querySelectorAll(".email-attachment-item");
    fireEvent.click(attachmentItems[0]);

    expect(handleCaseDownloadAttachment).toHaveBeenCalledWith(
      mockReply.attachmentInfo[0],
      caseId,
      mockReply.emailId
    );
  });

  it("does not call handleCaseDownloadAttachment when email is collapsed", () => {
    handleCaseDownloadAttachment.mockClear();
    const { container } = render(
      <MemoryRouter>
        <EmailMessage
          reply={mockReply}
          caseNumber="5001234567890ABCDE"
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          isExpanded={false}
          onToggle={vi.fn()}
        />
      </MemoryRouter>
    );

    const attachmentItems = container.querySelectorAll(".email-attachment-item");
    expect(attachmentItems).toHaveLength(0);
    expect(handleCaseDownloadAttachment).not.toHaveBeenCalled();
  });
});
