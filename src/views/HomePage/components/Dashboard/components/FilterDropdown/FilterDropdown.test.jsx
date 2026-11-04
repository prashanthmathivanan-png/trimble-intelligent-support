import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import FilterDropdown from "./FilterDropdown";

const { mockFilterConfig, mockInitialFilters } = vi.hoisted(() => ({
  mockFilterConfig: {
    requestType: {
      title: "Request Type",
      options: [
        { key: "supportTicket", label: "Support Ticket" },
        { key: "draft", label: "Draft" },
      ],
    },
    requested: {
      title: "Requested",
      options: [
        { key: "byOther", label: "By other" },
        { key: "byMe", label: "By me" },
      ],
    },
    status: {
      title: "Status",
      options: [{ key: "new", label: "New" }],
    },
  },
  mockInitialFilters: {
    requestType: {
      supportTicket: true,
      draft: true,
    },
    requested: {
      byOther: true,
      byMe: true,
    },
    status: {
      new: true,
    },
  },
}));

vi.mock("../../data/filterConfig", () => ({
  filterConfig: mockFilterConfig,
  initialFilters: mockInitialFilters,
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div>{children}</div>,
  ModusWcCheckbox: ({ label, value, onInputChange, "input-id": inputId }) => (
    <label htmlFor={inputId}>
      <input
        id={inputId}
        type="checkbox"
        checked={value}
        onChange={onInputChange}
        aria-label={label}
      />
      {label}
    </label>
  ),
}));

describe("FilterDropdown", () => {
  const onClose = vi.fn();
  const onApplyFilters = vi.fn();

  const defaultProps = {
    isOpen: true,
    onClose,
    onApplyFilters,
    currentFilters: mockInitialFilters,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when closed", () => {
    const { container } = render(<FilterDropdown {...defaultProps} isOpen={false} />);

    expect(container.firstChild).toBeNull();
  });

  it("renders filter sections and options when open", () => {
    render(<FilterDropdown {...defaultProps} />);

    expect(screen.getByText("Request Type")).toBeInTheDocument();
    expect(screen.getByText("Requested")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByLabelText("Support Ticket")).toBeInTheDocument();
    expect(screen.getByLabelText("Draft")).toBeInTheDocument();
    expect(screen.getByLabelText("By other")).toBeInTheDocument();
    expect(screen.getByLabelText("By me")).toBeInTheDocument();
    expect(screen.getByLabelText("New")).toBeInTheDocument();
  });

  it("calls onClose when the overlay is clicked", () => {
    const { container } = render(<FilterDropdown {...defaultProps} />);

    fireEvent.click(container.querySelector(".filter-dropdown-overlay"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onApplyFilters on initial mount", () => {
    render(<FilterDropdown {...defaultProps} />);

    expect(onApplyFilters).not.toHaveBeenCalled();
  });

  it("calls onApplyFilters when a filter checkbox is toggled", async () => {
    render(<FilterDropdown {...defaultProps} />);

    await act(async () => {
      fireEvent.click(screen.getByLabelText("New"));
    });

    await waitFor(() => {
      expect(onApplyFilters).toHaveBeenCalledTimes(1);
    });
    expect(onApplyFilters).toHaveBeenCalledWith({
      ...mockInitialFilters,
      status: {
        ...mockInitialFilters.status,
        new: false,
      },
    });
  });

  it("preserves scroll position when toggling a filter checkbox", async () => {
    const { container } = render(<FilterDropdown {...defaultProps} />);
    const scrollContainer = container.querySelector(".filter-dropdown-content");

    Object.defineProperty(scrollContainer, "scrollHeight", {
      configurable: true,
      value: 1000,
    });
    Object.defineProperty(scrollContainer, "clientHeight", {
      configurable: true,
      value: 200,
    });
    scrollContainer.scrollTop = 200;

    const openCheckbox = screen.getByLabelText("New");
    const checkboxNodeBeforeToggle = openCheckbox;

    await act(async () => {
      fireEvent.click(openCheckbox);
    });

    expect(scrollContainer.scrollTop).toBe(200);
    expect(screen.getByLabelText("New")).toBe(checkboxNodeBeforeToggle);
  });

  it("reflects currentFilters prop values in checkbox state", () => {
    const currentFilters = {
      ...mockInitialFilters,
      status: {
        ...mockInitialFilters.status,
        new: false,
      },
    };

    render(<FilterDropdown {...defaultProps} currentFilters={currentFilters} />);

    expect(screen.getByLabelText("New")).not.toBeChecked();
  });

  it("syncs internal state when currentFilters prop changes", async () => {
    const updatedFilters = {
      ...mockInitialFilters,
      requested: {
        byOther: false,
        byMe: true,
      },
    };

    const { rerender } = render(<FilterDropdown {...defaultProps} />);

    rerender(<FilterDropdown {...defaultProps} currentFilters={updatedFilters} />);

    expect(screen.getByLabelText("By other")).not.toBeChecked();
    expect(onApplyFilters).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByLabelText("By other"));
    });

    await waitFor(() => {
      expect(onApplyFilters).toHaveBeenCalledWith({
        ...updatedFilters,
        requested: {
          byOther: true,
          byMe: true,
        },
      });
    });
  });
});
