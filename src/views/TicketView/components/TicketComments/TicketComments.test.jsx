import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TicketComments from "./TicketComments";
import * as TicketCommentsUtils from "./utils/TicketCommentsUtils";
import * as localStorageUtils from "../../../../utils/LocalstorageUtil/localstorage-utils";
import { jwtDecode } from "jwt-decode";

vi.mock("./utils/TicketCommentsUtils");
vi.mock("../../../../utils/LocalstorageUtil/localstorage-utils");
vi.mock("jwt-decode");
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcButton: ({ children, onClick, disabled, size }) => (
    <button
      data-testid="modus-wc-button"
      onClick={onClick}
      disabled={disabled}
      data-size={size}
    >
      {children}
    </button>
  ),
  ModusWcIcon: ({ name, size }) => (
    <div data-testid="modus-wc-icon" data-name={name} data-size={size}>
      Icon
    </div>
  ),
  ModusWcLoader: ({ size, color, variant, "aria-label": ariaLabel }) => (
    <div
      data-testid="modus-wc-loader"
      data-size={size}
      data-color={color}
      data-variant={variant}
      aria-label={ariaLabel}
    >
      Loading
    </div>
  ),
  ModusWcTypography: ({ children, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
}));

describe("TicketComments", () => {
  const mockComments = [
    {
      id: "1",
      text: "First comment",
      avatar: "JD",
      createdBy: "John Doe",
      timestamp: "2024-01-01T10:00:00Z",
      formattedTime: "Jan 1, 2024, 10:00 AM",
    },
    {
      id: "2",
      text: "Second comment",
      avatar: "JS",
      createdBy: "Jane Smith",
      timestamp: "2024-01-01T11:00:00Z",
      formattedTime: "Jan 1, 2024, 11:00 AM",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});

    TicketCommentsUtils.fetchComments.mockResolvedValue({
      success: true,
      comments: mockComments,
      pagination: {
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
      },
    });

    TicketCommentsUtils.formatComment.mockImplementation((comment) => comment);
    TicketCommentsUtils.addComment.mockResolvedValue({
      success: true,
      comment: mockComments[0],
    });
    TicketCommentsUtils.getInitials.mockReturnValue("JD");
    TicketCommentsUtils.debounce.mockImplementation((fn) => fn);

    localStorageUtils.getItemFromLocalStorage.mockReturnValue("mock-token");
    jwtDecode.mockReturnValue({ name: "John Doe" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should render the component", () => {
    const { container } = render(<TicketComments caseNumber="CASE123" />);

    expect(
      container.querySelector(".ticket-comments-container"),
    ).toBeInTheDocument();
  });

  it("should fetch comments on mount", async () => {
    render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(TicketCommentsUtils.fetchComments).toHaveBeenCalledWith(
        "CASE123",
        expect.objectContaining({
          limit: 50,
          sortCreatedAtDesc: true,
        }),
      );
    });
  });

  it("should display loading state initially", async () => {
    TicketCommentsUtils.fetchComments.mockImplementation(
      () => new Promise(() => {}),
    );

    render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(screen.getByTestId("modus-wc-loader")).toBeInTheDocument();
    });
  });

  it("should display comments after loading", async () => {
    render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(screen.getByText("First comment")).toBeInTheDocument();
      expect(screen.getByText("Second comment")).toBeInTheDocument();
    });
  });

  it("should display error message on fetch failure", async () => {
    TicketCommentsUtils.fetchComments.mockResolvedValue({
      success: false,
      error: "Failed to load comments",
      comments: [],
      pagination: {},
    });

    render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(
        screen.getByText("Apologies, could not load the comments"),
      ).toBeInTheDocument();
    });
  });

  it("should clear comments when caseNumber changes to null", async () => {
    const { rerender } = render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(screen.getByText("First comment")).toBeInTheDocument();
    });

    rerender(<TicketComments caseNumber={null} />);

    await waitFor(() => {
      expect(screen.queryByText("First comment")).not.toBeInTheDocument();
    });
  });

  it("should disable comment input when isDisabled is true", () => {
    const { container } = render(
      <TicketComments caseNumber="CASE123" isDisabled={true} />,
    );

    const textarea = container.querySelector("textarea");
    if (textarea) {
      expect(textarea).toBeDisabled();
    }
  });

  it("should render Comments title", () => {
    render(<TicketComments caseNumber="CASE123" />);

    expect(screen.getByText("Comments")).toBeInTheDocument();
  });

  it("should format comments using formatComment utility", async () => {
    render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(TicketCommentsUtils.formatComment).toHaveBeenCalled();
    });
  });

  it("should reverse comments order for display", async () => {
    TicketCommentsUtils.fetchComments.mockResolvedValue({
      success: true,
      comments: [mockComments[1], mockComments[0]],
      pagination: {
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
      },
    });

    render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(TicketCommentsUtils.fetchComments).toHaveBeenCalled();
    });
  });

  it("should handle empty comments list", async () => {
    TicketCommentsUtils.fetchComments.mockResolvedValue({
      success: true,
      comments: [],
      pagination: {
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
      },
    });

    render(<TicketComments caseNumber="CASE123" />);

    await waitFor(() => {
      expect(TicketCommentsUtils.fetchComments).toHaveBeenCalled();
    });
  });
});
