import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import EmailExpandedView from "./EmailExpandedView";

const mockThreadReplies = [
  {
    emailId: "email-1",
    fromName: "John Doe",
    fromAddress: "john@example.com",
    to: "support@example.com",
    cc: "",
    subject: "First Reply",
    createdAt: "2025-12-05T13:22:00Z",
    body: "<p>First reply body</p>",
    bodyType: "html",
    attachmentInfo: null,
  },
  {
    emailId: "email-2",
    fromName: "Support Team",
    fromAddress: "support@example.com",
    to: "john@example.com",
    cc: "",
    subject: "Re: First Reply",
    createdAt: "2025-12-05T14:30:00Z",
    body: "<p>Second reply body</p>",
    bodyType: "html",
    attachmentInfo: null,
  },
];

const mockGetInitials = (name) => name.substring(0, 2).toUpperCase();
const mockFormatFullDate = () => "12/05/2025, 01:22 PM";
const mockFormatFileSize = (size) => (size / 1024).toFixed(1) + " KB";
const mockOnBackToList = vi.fn();

describe("EmailExpandedView", () => {
  beforeEach(() => {
    mockOnBackToList.mockClear();
  });

  it("renders loading state", () => {
    render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={true}
          threadReplies={[]}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
        />
      </MemoryRouter>
    );

    expect(screen.getByLabelText("Loading email")).toBeInTheDocument();
  });

  it("renders error state when no replies with back button", () => {
    const { container } = render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={false}
          threadReplies={[]}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          error={null}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/No email details found in this case/i)).toBeInTheDocument();

    // Verify the close button is present even in empty state
    const closeButtons = container.querySelectorAll("modus-wc-button");
    expect(closeButtons.length).toBeGreaterThan(0);
  });

  it("renders custom error message when provided", () => {
    render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={false}
          threadReplies={[]}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          error="Failed to load email thread"
        />
      </MemoryRouter>
    );

    expect(screen.getByText("Failed to load email thread")).toBeInTheDocument();
  });

  it("calls onBackToList when close button is clicked in empty state", () => {
    const { container } = render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={false}
          threadReplies={[]}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          error={null}
        />
      </MemoryRouter>
    );

    const closeButton = container.querySelector("modus-wc-button");
    if (closeButton) {
      fireEvent.click(closeButton);
      expect(mockOnBackToList).toHaveBeenCalledTimes(1);
    }
  });

  it("renders email messages when replies are available", () => {
    render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={false}
          threadReplies={mockThreadReplies}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          error={null}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Support Team")).toBeInTheDocument();
  });

  it("renders close button", () => {
    const { container } = render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={false}
          threadReplies={mockThreadReplies}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          error={null}
        />
      </MemoryRouter>
    );

    const closeButton = container.querySelector("modus-wc-button");
    expect(closeButton).toBeInTheDocument();
  });

  it("calls onBackToList when close button is clicked", () => {
    const { container } = render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={false}
          threadReplies={mockThreadReplies}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          error={null}
        />
      </MemoryRouter>
    );

    const closeButton = container.querySelector("modus-wc-button");
    fireEvent.click(closeButton);

    expect(mockOnBackToList).toHaveBeenCalledTimes(1);
  });

  it("renders correct number of email messages", () => {
    const { container } = render(
      <MemoryRouter>
        <EmailExpandedView
          isLoadingReplies={false}
          threadReplies={mockThreadReplies}
          onBackToList={mockOnBackToList}
          getInitials={mockGetInitials}
          formatFullDate={mockFormatFullDate}
          formatFileSize={mockFormatFileSize}
          error={null}
        />
      </MemoryRouter>
    );

    const messages = container.querySelectorAll(".email-message");
    expect(messages).toHaveLength(2);
  });
});
