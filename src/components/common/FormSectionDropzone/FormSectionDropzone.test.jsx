import {
  render,
  screen,
  fireEvent,
  act,
  waitFor,
} from "@testing-library/react";
import FormSectionDropzone from "./FormSectionDropzone";
import { vi } from "vitest";

// Mock the Modus web components
vi.mock("@trimble-oss/moduswebcomponents-react", () => {
  return {
    ModusWcFileDropzone: vi.fn((props) => {
      const { onFileSelect, children, ...otherProps } = props;

      // Store the handler for testing
      window.mockHandlers = window.mockHandlers || {};
      window.mockHandlers.onFileSelect = onFileSelect;

      return (
        <div data-testid="modus-wc-file-dropzone" {...otherProps}>
          {children}
        </div>
      );
    }),
    ModusWcIcon: vi.fn((props) => (
      <div data-testid={`modus-wc-icon-${props.name}`} {...props}>
        {props.name}
      </div>
    )),
    ModusWcTypography: vi.fn((props) => (
      <div data-testid="modus-wc-typography" {...props}>
        {props.children}
      </div>
    )),
  };
});

describe("FormSectionDropzone", () => {
  const mockFile1 = new File(["content1"], "test1.pdf", {
    type: "application/pdf",
  });
  const mockFile2 = new File(["content2"], "test2.jpg", { type: "image/jpeg" });

  beforeEach(() => {
    window.mockHandlers = {};
  });

  test("renders dropzone component correctly", () => {
    render(<FormSectionDropzone label="Upload Files" />);

    const dropzoneElement = screen.getByTestId("modus-wc-file-dropzone");
    expect(dropzoneElement).toBeInTheDocument();
    expect(dropzoneElement).toHaveAttribute("label", "Upload Files");
  });

  test("handles file selection and displays uploaded files as chips outside dropzone", () => {
    const handleFileSelect = vi.fn();
    render(
      <FormSectionDropzone
        name="testFiles"
        label="Upload Files"
        onFileSelect={handleFileSelect}
      />,
    );

    // Simulate file selection
    const mockFileSelectHandler = window.mockHandlers.onFileSelect;
    act(() => {
      mockFileSelectHandler({ detail: [mockFile1] });
    });

    // Check that handler was called
    expect(handleFileSelect).toHaveBeenCalled();
    expect(handleFileSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          name: "testFiles",
          value: [mockFile1],
        }),
      }),
    );

    // Check that file is displayed as a chip outside the dropzone
    expect(screen.getByText("test1.pdf")).toBeInTheDocument();
    expect(screen.getByText("Drag and drop files or")).toBeInTheDocument();
  });

  test("appends new files instead of replacing existing ones", () => {
    const handleFileSelect = vi.fn();
    render(
      <FormSectionDropzone
        name="testFiles"
        label="Upload Files"
        onFileSelect={handleFileSelect}
      />,
    );

    const mockFileSelectHandler = window.mockHandlers.onFileSelect;

    // Upload both files at once (simulating how the actual dropzone works)
    act(() => {
      mockFileSelectHandler({ detail: [mockFile1, mockFile2] });
    });

    // Check that both files are present as chips
    expect(screen.getByText("test1.pdf")).toBeInTheDocument();
    expect(screen.getByText("test2.jpg")).toBeInTheDocument();

    // Check that the handler was called with both files
    expect(handleFileSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          value: [mockFile1, mockFile2],
        }),
      }),
    );
  });

  test("deletes a file when delete button is clicked", () => {
    const handleFileSelect = vi.fn();
    render(
      <FormSectionDropzone
        name="testFiles"
        label="Upload Files"
        onFileSelect={handleFileSelect}
      />,
    );

    const mockFileSelectHandler = window.mockHandlers.onFileSelect;

    // Upload two files
    act(() => {
      mockFileSelectHandler({ detail: [mockFile1, mockFile2] });
    });

    // Find and click the first delete button
    const deleteButtons = screen.getAllByLabelText(/Delete/);
    act(() => {
      fireEvent.click(deleteButtons[0]);
    });

    // Check that only one file remains as a chip
    expect(screen.queryByText("test1.pdf")).not.toBeInTheDocument();
    expect(screen.getByText("test2.jpg")).toBeInTheDocument();

    // Check that handler was called with updated file list
    expect(handleFileSelect).toHaveBeenLastCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          value: [mockFile2],
        }),
      }),
    );
  });

  test("displays file name in chip with tooltip showing size", () => {
    render(<FormSectionDropzone name="testFiles" label="Upload Files" />);

    const mockFileSelectHandler = window.mockHandlers.onFileSelect;
    const largeFile = new File(["x".repeat(1024 * 1024)], "large.pdf", {
      type: "application/pdf",
    });

    act(() => {
      mockFileSelectHandler({ detail: [largeFile] });
    });

    // Check that file name is displayed
    expect(screen.getByText("large.pdf")).toBeInTheDocument();

    // Check that tooltip with file size exists
    const fileChip = screen.getByText("large.pdf").closest(".file-chip");
    expect(fileChip).toHaveAttribute("title");
    expect(fileChip.getAttribute("title")).toContain("MB");
  });

  test("disables delete buttons when component is disabled", () => {
    render(
      <FormSectionDropzone
        name="testFiles"
        label="Upload Files"
        disabled={true}
      />,
    );

    const mockFileSelectHandler = window.mockHandlers.onFileSelect;
    act(() => {
      mockFileSelectHandler({ detail: [mockFile1] });
    });

    const deleteButton = screen.getByLabelText(/Delete/);
    expect(deleteButton).toBeDisabled();
  });

  test("calls onInput handler when files are selected", () => {
    const handleInput = vi.fn();
    render(
      <FormSectionDropzone
        name="testFiles"
        label="Upload Files"
        onInput={handleInput}
      />,
    );

    const mockFileSelectHandler = window.mockHandlers.onFileSelect;
    act(() => {
      mockFileSelectHandler({ detail: [mockFile1] });
    });

    expect(handleInput).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          name: "testFiles",
          value: [mockFile1],
        }),
      }),
    );
  });

  test("initializes with existing files from value prop", () => {
    render(
      <FormSectionDropzone
        name="testFiles"
        label="Upload Files"
        value={[mockFile1]}
      />,
    );

    expect(screen.getByText("test1.pdf")).toBeInTheDocument();
    expect(screen.getByText("Drag and drop files or")).toBeInTheDocument();
  });

  test("displays default instructions when no files are uploaded", () => {
    render(<FormSectionDropzone name="testFiles" label="Upload Files" />);

    expect(screen.getByText("Drag and drop files or")).toBeInTheDocument();
    // File chips container should not be visible when no files
    const chipsContainer = document.querySelector(".uploaded-files-chips");
    expect(chipsContainer).not.toBeInTheDocument();
  });
});
