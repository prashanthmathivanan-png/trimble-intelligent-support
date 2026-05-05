import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import EmailThreadListItem from "./EmailThreadListItem";

const mockThread = {
  emailId: "email-123",
  fromName: "John Doe",
  fromAddress: "john.doe@example.com",
  subject: "Test Email Subject",
  createdAt: "2025-12-05T13:22:00Z",
  hasAttachments: true,
  replies: 2,
};

const mockFormatDate = (date) => "2 hours ago";
const mockGetInitials = (name) => "JD";
const mockOnThreadClick = vi.fn();

describe("EmailThreadListItem", () => {
  beforeEach(() => {
    mockOnThreadClick.mockClear();
  });

  it("renders thread item with correct content", () => {
    render(
      <EmailThreadListItem
        thread={mockThread}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    expect(screen.getByText("Test Email Subject")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("john.doe@example.com")).toBeInTheDocument();
    expect(screen.getByText("2 hours ago")).toBeInTheDocument();
  });

  it("displays initials in avatar", () => {
    render(
      <EmailThreadListItem
        thread={mockThread}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("shows attachment icon when hasAttachments is true", () => {
    const { container } = render(
      <EmailThreadListItem
        thread={mockThread}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    const attachIcon = container.querySelector("modus-wc-icon");
    expect(attachIcon).toBeInTheDocument();
  });

  it("does not show attachment icon when hasAttachments is false", () => {
    const threadWithoutAttachments = { ...mockThread, hasAttachments: false };
    const { container } = render(
      <EmailThreadListItem
        thread={threadWithoutAttachments}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    const attachIcon = container.querySelector("modus-wc-icon");
    expect(attachIcon).not.toBeInTheDocument();
  });

  it("calls onThreadClick when clicked", () => {
    render(
      <EmailThreadListItem
        thread={mockThread}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    const threadItem = screen
      .getByText("Test Email Subject")
      .closest(".email-thread-item");
    fireEvent.click(threadItem);

    expect(mockOnThreadClick).toHaveBeenCalledWith(mockThread);
    expect(mockOnThreadClick).toHaveBeenCalledTimes(1);
  });
});
