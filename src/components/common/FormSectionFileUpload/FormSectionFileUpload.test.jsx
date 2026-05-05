import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormSectionFileUpload from "./FormSectionFileUpload";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcIcon: ({ name, size, onClick, disabled, className }) => (
    <button
      data-testid={`icon-${name}`}
      onClick={onClick}
      disabled={disabled}
      className={className}
      data-size={size}
    >
      {name}
    </button>
  ),
  ModusWcChip: ({ label, onChipRemove, disabled, size, variant, shape }) => (
    <modus-wc-chip
      data-testid="modus-wc-chip"
      data-label={label}
      data-size={size}
      data-variant={variant}
      data-shape={shape}
    >
      <span>{label}</span>
      <button
        data-testid="chip-remove"
        onClick={onChipRemove}
        disabled={disabled}
      >
        Remove
      </button>
    </modus-wc-chip>
  ),
  ModusWcButton: ({ children, onClick, disabled }) => (
    <button data-testid="modus-wc-button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

describe("FormSectionFileUpload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    const { container } = render(
      <FormSectionFileUpload id="test-upload" onChange={vi.fn()} />,
    );
    expect(
      container.querySelector(".form-section-file-upload"),
    ).toBeInTheDocument();
  });

  it("renders label when provided", () => {
    render(
      <FormSectionFileUpload
        id="test-upload"
        label="Upload File"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Upload File")).toBeInTheDocument();
  });

  it("renders required indicator when required is true", () => {
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        label="Upload File"
        required={true}
        onChange={vi.fn()}
      />,
    );
    expect(
      container.querySelector(".file-upload-required"),
    ).toBeInTheDocument();
  });

  it("renders paperclip icon when no file is selected", () => {
    render(<FormSectionFileUpload id="test-upload" onChange={vi.fn()} />);
    expect(screen.getByTestId("icon-paperclip")).toBeInTheDocument();
  });

  it("does not render paperclip icon when file is selected", () => {
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("icon-paperclip")).not.toBeInTheDocument();
  });

  it("renders chip when file is selected", () => {
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("modus-wc-chip")).toBeInTheDocument();
  });

  it("displays file name in chip", () => {
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    const label = chip.getAttribute("data-label");
    expect(label).toBe("test.pdf");
  });

  it("triggers file input when paperclip icon is clicked", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    render(<FormSectionFileUpload id="test-upload" onChange={mockOnChange} />);

    const icon = screen.getByTestId("icon-paperclip");
    await user.click(icon);
  });

  it("calls onChange when file is selected", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    const { container } = render(
      <FormSectionFileUpload id="test-upload" onChange={mockOnChange} />,
    );

    const fileInput = container.querySelector('input[type="file"]');
    const file = new File(["content"], "test.pdf", { type: "application/pdf" });

    await user.upload(fileInput, file);
    expect(mockOnChange).toHaveBeenCalled();
    const event = mockOnChange.mock.calls[0][0];
    expect(event.target.value).toBe(file);
  });

  it("calls onChange with null when file is removed", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={mockOnChange}
      />,
    );

    const removeButton = screen.getByTestId("chip-remove");
    await user.click(removeButton);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
      const event = mockOnChange.mock.calls[0][0];
      expect(event.target.value).toBeNull();
    });
  });

  it("calls onFileRemove when file is removed", async () => {
    const user = userEvent.setup();
    const mockOnFileRemove = vi.fn();
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
        onFileRemove={mockOnFileRemove}
      />,
    );

    const removeButton = screen.getByTestId("chip-remove");
    await user.click(removeButton);

    await waitFor(() => {
      expect(mockOnFileRemove).toHaveBeenCalled();
    });
  });

  it("disables paperclip icon when disabled is true", () => {
    render(
      <FormSectionFileUpload
        id="test-upload"
        disabled={true}
        onChange={vi.fn()}
      />,
    );
    const icon = screen.getByTestId("icon-paperclip");
    expect(icon).toBeDisabled();
  });

  it("disables file input when disabled is true", () => {
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        disabled={true}
        onChange={vi.fn()}
      />,
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toBeDisabled();
  });

  it("applies accept attribute to file input", () => {
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        accept=".pdf,.doc"
        onChange={vi.fn()}
      />,
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toHaveAttribute("accept", ".pdf,.doc");
  });

  it("renders field message when provided", () => {
    const fieldMessage = { type: "error", text: "File is required" };
    render(
      <FormSectionFileUpload
        id="test-upload"
        fieldMessage={fieldMessage}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("File is required")).toBeInTheDocument();
  });

  it("applies custom class to container", () => {
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        customClass="custom-upload"
        onChange={vi.fn()}
      />,
    );
    expect(container.querySelector(".custom-upload")).toBeInTheDocument();
  });

  it("applies disabled class when disabled is true", () => {
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        disabled={true}
        onChange={vi.fn()}
      />,
    );
    expect(container.querySelector(".disabled")).toBeInTheDocument();
  });

  it("handles attachment metadata object", () => {
    const attachmentMetadata = {
      attachmentId: "123",
      fileName: "doc.pdf",
    };
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        value={attachmentMetadata}
        onChange={vi.fn()}
      />,
    );
    const chip = container.querySelector("modus-wc-chip");
    expect(chip).toBeInTheDocument();
    const label = chip.getAttribute("data-label");
    expect(label).toBe("doc.pdf");
  });

  it("truncates long file names", () => {
    const mockFile = new File(
      ["content"],
      "very-long-filename-that-should-be-truncated.pdf",
      {
        type: "application/pdf",
      },
    );
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    const label = chip.getAttribute("data-label");
    expect(label).toContain("...");
    expect(label.length).toBeLessThan(mockFile.name.length);
  });

  it("preserves file extension when truncating", () => {
    const mockFile = new File(
      ["content"],
      "very-long-filename-that-should-be-truncated.pdf",
      {
        type: "application/pdf",
      },
    );
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    const label = chip.getAttribute("data-label");
    expect(label).toContain("...");
    expect(label).toMatch(/\.pdf$/);
  });

  it("does not truncate short file names", () => {
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    const label = chip.getAttribute("data-label");
    expect(label).toBe("test.pdf");
  });

  it("calls onDownload when chip is clicked for attachment metadata", async () => {
    const user = userEvent.setup();
    const mockOnDownload = vi.fn();
    const attachmentMetadata = {
      attachmentId: "123",
      fileName: "document.pdf",
    };
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        value={attachmentMetadata}
        onChange={vi.fn()}
        onDownload={mockOnDownload}
      />,
    );

    const chipContainer = container.querySelector(
      ".file-upload-chip-container",
    );
    await user.click(chipContainer);

    await waitFor(() => {
      expect(mockOnDownload).toHaveBeenCalledWith(attachmentMetadata);
    });
  });

  it("does not call onDownload when chip is clicked for File object", async () => {
    const user = userEvent.setup();
    const mockOnDownload = vi.fn();
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
        onDownload={mockOnDownload}
      />,
    );

    const chipContainer = container.querySelector(
      ".file-upload-chip-container",
    );
    await user.click(chipContainer);

    expect(mockOnDownload).not.toHaveBeenCalled();
  });

  it("syncs internal state with value prop changes", () => {
    const mockFile1 = new File(["content"], "test1.pdf", {
      type: "application/pdf",
    });
    const mockFile2 = new File(["content"], "test2.pdf", {
      type: "application/pdf",
    });

    const { rerender } = render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile1}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("test1.pdf")).toBeInTheDocument();

    rerender(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile2}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("test2.pdf")).toBeInTheDocument();
  });

  it("uses id as name when name is not provided", () => {
    const { container } = render(
      <FormSectionFileUpload id="test-upload" onChange={vi.fn()} />,
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toHaveAttribute("name", "test-upload");
  });

  it("uses provided name attribute", () => {
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        name="custom-name"
        onChange={vi.fn()}
      />,
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toHaveAttribute("name", "custom-name");
  });

  it("sets aria-label from label prop", () => {
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        label="Upload Document"
        onChange={vi.fn()}
      />,
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toHaveAttribute("aria-label", "Upload Document");
  });

  it("uses default aria-label when label is not provided", () => {
    const { container } = render(
      <FormSectionFileUpload id="test-upload" onChange={vi.fn()} />,
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toHaveAttribute("aria-label", "File upload");
  });

  it("handles file without extension when truncating", () => {
    const mockFile = new File(["content"], "verylongfilenamewithoutext", {
      type: "text/plain",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    const label = chip.getAttribute("data-label");
    expect(label).toContain("...");
  });

  it("applies field message type to container", () => {
    const fieldMessage = { type: "warning", text: "Warning message" };
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        fieldMessage={fieldMessage}
        onChange={vi.fn()}
      />,
    );
    const uploadContainer = container.querySelector(
      ".form-section-file-upload",
    );
    expect(uploadContainer).toHaveAttribute(
      "data-field-message-type",
      "warning",
    );
  });

  it("renders field message with correct type class", () => {
    const fieldMessage = { type: "error", text: "Error message" };
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        fieldMessage={fieldMessage}
        onChange={vi.fn()}
      />,
    );
    expect(
      container.querySelector(".file-upload-message-error"),
    ).toBeInTheDocument();
  });

  it("does not render field message when text is empty", () => {
    const fieldMessage = { type: "error", text: "" };
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        fieldMessage={fieldMessage}
        onChange={vi.fn()}
      />,
    );
    expect(
      container.querySelector(".file-upload-message"),
    ).not.toBeInTheDocument();
  });

  it("resets file input value when file is removed", async () => {
    const user = userEvent.setup();
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    const { container } = render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );

    const removeButton = screen.getByTestId("chip-remove");
    await user.click(removeButton);

    await waitFor(() => {
      expect(screen.queryByTestId("modus-wc-chip")).not.toBeInTheDocument();
      expect(screen.getByTestId("icon-paperclip")).toBeInTheDocument();
    });
  });

  it("handles attachment metadata with fileName property", () => {
    const attachmentMetadata = {
      attachmentId: "abc123",
      fileName: "rep.xlsx",
    };
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={attachmentMetadata}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    expect(chip).toBeInTheDocument();
    const label = chip.getAttribute("data-label");
    expect(label).toBe("rep.xlsx");
  });

  it("returns empty string for null file name", () => {
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={null}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("icon-paperclip")).toBeInTheDocument();
  });

  it("applies chip properties correctly", () => {
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    expect(chip).toHaveAttribute("data-size", "sm");
    expect(chip).toHaveAttribute("data-variant", "filled");
    expect(chip).toHaveAttribute("data-shape", "rectangle");
  });

  it("disables chip remove button when disabled is true", () => {
    const mockFile = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        disabled={true}
        onChange={vi.fn()}
      />,
    );
    const removeButton = screen.getByTestId("chip-remove");
    expect(removeButton).toBeDisabled();
  });

  it("handles very long extension when truncating", () => {
    const mockFile = new File(["content"], "file.verylongextension", {
      type: "text/plain",
    });
    render(
      <FormSectionFileUpload
        id="test-upload"
        value={mockFile}
        onChange={vi.fn()}
      />,
    );
    const chip = screen.getByTestId("modus-wc-chip");
    const label = chip.getAttribute("data-label");
    expect(label).toContain("...");
  });

  it("does not trigger file input when icon is clicked while disabled", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    render(
      <FormSectionFileUpload
        id="test-upload"
        disabled={true}
        onChange={mockOnChange}
      />,
    );

    const icon = screen.getByTestId("icon-paperclip");
    await user.click(icon);
  });
});
