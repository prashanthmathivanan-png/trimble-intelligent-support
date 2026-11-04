import { render, screen, fireEvent } from "@testing-library/react";
import FormSectionInfoWithActions from "./FormSectionInfoWithActions";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcIcon: ({ name }) => <span data-testid={`icon-${name}`}>{name}</span>,
  ModusWcTypography: ({ children }) => <div>{children}</div>,
  ModusWcTooltip: ({ children }) => <div data-testid="modus-tooltip">{children}</div>,
  ModusWcButton: ({ children, ariaLabel, onClick, onKeyDown, disabled }) => (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {children}
    </button>
  ),
}));

describe("FormSectionInfoWithActions", () => {
  const value = "123 Main St\nDenver, CO\n80202\nUSA";

  it("renders multiline value", () => {
    render(<FormSectionInfoWithActions value={value} />);
    expect(screen.getByTestId("form-section-info-with-actions")).toBeInTheDocument();
    expect(screen.getByText("123 Main St")).toBeInTheDocument();
    expect(screen.getByText("Denver, CO")).toBeInTheDocument();
    expect(screen.getByText("80202")).toBeInTheDocument();
    expect(screen.getByText("USA")).toBeInTheDocument();
  });

  it("renders action buttons and handles click", () => {
    const handleEdit = vi.fn();
    const handleDelete = vi.fn();

    render(
      <FormSectionInfoWithActions
        value={value}
        actions={[
          { id: "edit", icon: "pencil", ariaLabel: "Edit return address", onClick: handleEdit },
          {
            id: "delete",
            icon: "close",
            ariaLabel: "Delete return address",
            onClick: handleDelete,
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit return address" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete return address" }));

    expect(handleEdit).toHaveBeenCalled();
    expect(handleDelete).toHaveBeenCalled();
  });

  it("handles keyboard activation for action buttons", () => {
    const handleEdit = vi.fn();

    render(
      <FormSectionInfoWithActions
        value={value}
        actions={[
          { id: "edit", icon: "pencil", ariaLabel: "Edit return address", onClick: handleEdit },
        ]}
      />
    );

    const editButton = screen.getByRole("button", { name: "Edit return address" });
    fireEvent.keyDown(editButton, { key: "Enter" });
    expect(handleEdit).toHaveBeenCalled();
  });
});
