import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import EmailThreadList from "./EmailThreadList";

const mockThreads = [
  {
    emailId: "email-1",
    fromName: "John Doe",
    fromAddress: "john@example.com",
    subject: "First Email",
    createdAt: "2025-12-05T13:22:00Z",
    hasAttachments: true,
    replies: 2,
  },
  {
    emailId: "email-2",
    fromName: "Jane Smith",
    fromAddress: "jane@example.com",
    subject: "Second Email",
    createdAt: "2025-12-06T10:00:00Z",
    hasAttachments: false,
    replies: 0,
  },
];

const mockFormatDate = (date) => "2 hours ago";
const mockGetInitials = (name) => name.substring(0, 2).toUpperCase();
const mockOnThreadClick = vi.fn();

describe("EmailThreadList", () => {
  it("renders loading state", () => {
    render(
      <EmailThreadList
        isLoading={true}
        error={null}
        emailThreads={[]}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    expect(screen.getByLabelText("Loading emails")).toBeInTheDocument();
  });

  it("renders error state", () => {
    const errorMessage = "Failed to load emails";
    render(
      <EmailThreadList
        isLoading={false}
        error={errorMessage}
        emailThreads={[]}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it("renders empty state when no emails", () => {
    render(
      <EmailThreadList
        isLoading={false}
        error={null}
        emailThreads={[]}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    expect(screen.getByText("No emails yet")).toBeInTheDocument();
  });

  it("renders list of email threads", () => {
    render(
      <EmailThreadList
        isLoading={false}
        error={null}
        emailThreads={mockThreads}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    expect(screen.getByText("First Email")).toBeInTheDocument();
    expect(screen.getByText("Second Email")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Jane Smith")).toBeInTheDocument();
  });

  it("renders correct number of thread items", () => {
    const { container } = render(
      <EmailThreadList
        isLoading={false}
        error={null}
        emailThreads={mockThreads}
        onThreadClick={mockOnThreadClick}
        formatDate={mockFormatDate}
        getInitials={mockGetInitials}
      />,
    );

    const threadItems = container.querySelectorAll(".email-thread-item");
    expect(threadItems).toHaveLength(2);
  });
});
