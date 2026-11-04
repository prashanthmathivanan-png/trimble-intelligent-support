import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NotificationPopup from "./NotificationPopup";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../../../../../services/NotificationsService/notificationsService", () => ({
  default: {
    getNotificationFilter: vi.fn(() => "requestedByMe"),
    setNotificationFilter: vi.fn(),
  },
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, size, weight }) => (
    <div data-testid="modus-wc-typography" data-size={size} data-weight={weight}>
      {children}
    </div>
  ),
  ModusWcIcon: ({ name, size, color }) => (
    <div data-testid="modus-wc-icon" data-name={name} data-size={size} data-color={color}>
      Icon
    </div>
  ),
  ModusWcButton: ({ children, onClick }) => (
    <button data-testid="modus-wc-button" onClick={onClick}>
      {children}
    </button>
  ),
}));

describe("NotificationPopup", () => {
  const mockPopupData = [
    { caseNumber: "CASE-001", isNew: true },
    { caseNumber: "CASE-002", isNew: false },
    { caseNumber: "CASE-003", isNew: true },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);
    expect(screen.getByText("Notifications")).toBeInTheDocument();
  });

  it("renders notification header", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);
    expect(screen.getByText("Notifications")).toBeInTheDocument();
  });

  it("renders notification header", () => {
    const mockOnClose = vi.fn();
    const { container } = render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);
    expect(container.querySelector(".notification-popup-header")).toBeInTheDocument();
  });

  it("calls onClose when overlay is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const { container } = render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);

    const overlay = container.querySelector(".notification-popup-overlay");
    await user.click(overlay);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when overlay is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const { container } = render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);

    const overlay = container.querySelector(".notification-popup-overlay");
    await user.click(overlay);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onClose when container is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const { container } = render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);

    const popupContainer = container.querySelector(".notification-popup-container");
    await user.click(popupContainer);
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it("renders empty state when no notifications", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);
    expect(screen.getByText("No new notifications")).toBeInTheDocument();
  });

  it("renders notification items when data is provided", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={mockPopupData} onClose={mockOnClose} />);
    expect(screen.getByText(/New activity on Ticket #CASE-001/)).toBeInTheDocument();
    expect(screen.getByText(/Activity on Ticket #CASE-002/)).toBeInTheDocument();
    expect(screen.getByText(/New activity on Ticket #CASE-003/)).toBeInTheDocument();
  });

  it("renders New section header for new notifications", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={mockPopupData} onClose={mockOnClose} />);
    expect(screen.getByText("New")).toBeInTheDocument();
  });

  it("does not render New section when only old notifications", () => {
    const mockOnClose = vi.fn();
    const oldNotifications = [{ caseNumber: "CASE-001", isNew: false }];
    render(<NotificationPopup popupData={oldNotifications} onClose={mockOnClose} />);
    expect(screen.queryByText("New")).not.toBeInTheDocument();
    expect(screen.getByText("Older Notifications")).toBeInTheDocument();
  });

  it("navigates to ticket view when notification is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const { container } = render(
      <NotificationPopup popupData={mockPopupData} onClose={mockOnClose} />
    );

    const notification = container.querySelector(".notification-item");
    await user.click(notification);

    expect(mockNavigate).toHaveBeenCalledWith("/ticket-view/CASE-001");
  });

  it("navigates to an encoded ticket view path for special characters in case number", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const caseNumber = "CASE/001 A";
    const { container } = render(
      <NotificationPopup popupData={[{ caseNumber, isNew: true }]} onClose={mockOnClose} />
    );

    const notification = container.querySelector(".notification-item");
    await user.click(notification);

    expect(mockNavigate).toHaveBeenCalledWith(`/ticket-view/${encodeURIComponent(caseNumber)}`);
  });

  it("calls onClose after navigation", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const { container } = render(
      <NotificationPopup popupData={mockPopupData} onClose={mockOnClose} />
    );

    const notification = container.querySelector(".notification-item");
    await user.click(notification);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("renders icon for each notification", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={mockPopupData} onClose={mockOnClose} />);
    const icons = screen.getAllByTestId("modus-wc-icon");
    expect(icons.length).toBeGreaterThanOrEqual(3);
  });

  it("separates new and older notifications", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={mockPopupData} onClose={mockOnClose} />);
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getByText("Older Notifications")).toBeInTheDocument();
  });

  it("renders empty state when no notifications", () => {
    const mockOnClose = vi.fn();
    render(<NotificationPopup popupData={[]} onClose={mockOnClose} />);
    expect(screen.getByText("No new notifications")).toBeInTheDocument();
  });

  it("renders all notification items in list", () => {
    const mockOnClose = vi.fn();
    const { container } = render(
      <NotificationPopup popupData={mockPopupData} onClose={mockOnClose} />
    );
    const items = container.querySelectorAll(".notification-item");
    expect(items).toHaveLength(3);
  });
});
