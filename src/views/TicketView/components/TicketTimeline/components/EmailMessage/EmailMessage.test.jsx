import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import EmailMessage from "./EmailMessage";

const mockReply = {
  emailId: "email-123",
  fromName: "John Doe",
  fromAddress: "john.doe@example.com",
  to: "support@example.com",
  cc: "manager@example.com",
  subject: "Test Email Subject",
  createdAt: "2025-12-05T13:22:00Z",
  body: "<p>This is the email body content.</p>",
  bodyType: "html",
  attachmentInfo: [
    { Id: "at1", FileName: "document.pdf" },
    { Id: "at2", FileName: "image.jpg" },
  ],
};

const mockGetInitials = (name) => "JD";
const mockFormatFullDate = (date) => "12/05/2025, 01:22 PM";
const mockFormatFileSize = (size) => (size / 1024).toFixed(1) + " KB";

describe("EmailMessage", () => {
  it("renders message with correct content", () => {
    render(
      <EmailMessage
        reply={mockReply}
        getInitials={mockGetInitials}
        formatFullDate={mockFormatFullDate}
        formatFileSize={mockFormatFileSize}
        isExpanded={true}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText(/john\.doe@example\.com/)).toBeInTheDocument();
    expect(screen.getByText("12/05/2025, 01:22 PM")).toBeInTheDocument();
  });

  it("displays email details correctly", () => {
    render(
      <EmailMessage
        reply={mockReply}
        getInitials={mockGetInitials}
        formatFullDate={mockFormatFullDate}
        formatFileSize={mockFormatFileSize}
        isExpanded={true}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByText("support@example.com")).toBeInTheDocument();
    expect(screen.getByText("manager@example.com")).toBeInTheDocument();
    expect(screen.getByText(/john\.doe@example\.com/)).toBeInTheDocument();
  });

  it("renders email body with HTML", () => {
    const { container } = render(
      <EmailMessage
        reply={mockReply}
        getInitials={mockGetInitials}
        formatFullDate={mockFormatFullDate}
        formatFileSize={mockFormatFileSize}
        isExpanded={true}
        onToggle={vi.fn()}
      />,
    );

    const bodyElement = container.querySelector(".email-message-body");
    expect(bodyElement).toBeInTheDocument();
    expect(bodyElement.innerHTML).toContain("This is the email body content");
  });

  it("displays attachments when present", () => {
    render(
      <EmailMessage
        reply={mockReply}
        getInitials={mockGetInitials}
        formatFullDate={mockFormatFullDate}
        formatFileSize={mockFormatFileSize}
        isExpanded={true}
        onToggle={vi.fn()}
      />,
    );

    const attachmentChips = document.querySelectorAll(
      ".email-message-attachments modus-wc-chip",
    );
    expect(attachmentChips).toHaveLength(2);
  });

  it("does not display cc field when cc is empty", () => {
    const replyWithoutCc = { ...mockReply, cc: "" };
    render(
      <EmailMessage
        reply={replyWithoutCc}
        getInitials={mockGetInitials}
        formatFullDate={mockFormatFullDate}
        formatFileSize={mockFormatFileSize}
        isExpanded={true}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.queryByText(/bcc:/i)).not.toBeInTheDocument();
  });

  it("does not display attachments section when no attachments", () => {
    const replyWithoutAttachments = { ...mockReply, attachmentInfo: null };
    render(
      <EmailMessage
        reply={replyWithoutAttachments}
        getInitials={mockGetInitials}
        formatFullDate={mockFormatFullDate}
        formatFileSize={mockFormatFileSize}
        isExpanded={true}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.queryByText("document.pdf")).not.toBeInTheDocument();
  });

  it("displays initials in avatar", () => {
    render(
      <EmailMessage
        reply={mockReply}
        getInitials={mockGetInitials}
        formatFullDate={mockFormatFullDate}
        formatFileSize={mockFormatFileSize}
        isExpanded={true}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByText("JD")).toBeInTheDocument();
  });
});
