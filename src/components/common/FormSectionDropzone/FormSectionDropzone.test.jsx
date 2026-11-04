import { render, screen, fireEvent, act } from "@testing-library/react";
import { ModusWcFileDropzone, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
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
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("renders dropzone component correctly", () => {
    render(<FormSectionDropzone label="Upload Files" />);

    const dropzoneElement = screen.getByTestId("modus-wc-file-dropzone");
    expect(dropzoneElement).toBeInTheDocument();
    expect(dropzoneElement).toHaveAttribute("label", "Upload Files");
  });

  test("forwards acceptFileTypes to dropzone as picker guidance", () => {
    render(<FormSectionDropzone label="Upload Files" acceptFileTypes=".pdf,.jpg" />);

    expect(ModusWcFileDropzone).toHaveBeenCalledWith(
      expect.objectContaining({
        acceptFileTypes: ".pdf,.jpg",
      }),
      undefined
    );
  });

  test("does not forward maxTotalFileSizeBytes to dropzone internal validation", () => {
    render(<FormSectionDropzone label="Upload Files" maxTotalFileSizeBytes={50 * 1024 * 1024} />);

    expect(ModusWcFileDropzone).toHaveBeenCalledWith(
      expect.not.objectContaining({
        maxTotalFileSizeBytes: expect.any(Number),
      }),
      undefined
    );
  });

  test("handles file selection and displays uploaded files as chips outside dropzone", () => {
    const handleFileSelect = vi.fn();
    render(
      <FormSectionDropzone name="testFiles" label="Upload Files" onFileSelect={handleFileSelect} />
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
      })
    );

    // Check that file is displayed as a chip outside the dropzone
    expect(screen.getByText("test1.pdf")).toBeInTheDocument();
    expect(screen.getByText("Drag and drop files or")).toBeInTheDocument();
  });

  test("appends new files instead of replacing existing ones", () => {
    const handleFileSelect = vi.fn();
    render(
      <FormSectionDropzone name="testFiles" label="Upload Files" onFileSelect={handleFileSelect} />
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
      })
    );
  });

  test("deletes a file when delete button is clicked", () => {
    const handleFileSelect = vi.fn();
    render(
      <FormSectionDropzone name="testFiles" label="Upload Files" onFileSelect={handleFileSelect} />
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
      })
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
    render(<FormSectionDropzone name="testFiles" label="Upload Files" disabled={true} />);

    const mockFileSelectHandler = window.mockHandlers.onFileSelect;
    act(() => {
      mockFileSelectHandler({ detail: [mockFile1] });
    });

    const deleteButton = screen.getByLabelText(/Delete/);
    expect(deleteButton).toBeDisabled();
  });

  test("calls onInput handler when files are selected", () => {
    const handleInput = vi.fn();
    render(<FormSectionDropzone name="testFiles" label="Upload Files" onInput={handleInput} />);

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
      })
    );
  });

  test("initializes with existing files from value prop", () => {
    render(<FormSectionDropzone name="testFiles" label="Upload Files" value={[mockFile1]} />);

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

  test("rejects denylisted files and does not add them to the dropzone", () => {
    const handleFileSelect = vi.fn();
    const blockedFile = new File(["content"], "setup.exe", { type: "application/octet-stream" });

    render(
      <FormSectionDropzone name="testFiles" label="Upload Files" onFileSelect={handleFileSelect} />
    );

    act(() => {
      window.mockHandlers.onFileSelect({ detail: [blockedFile] });
    });

    expect(handleFileSelect).not.toHaveBeenCalled();
    expect(screen.getByText("This file format is not supported")).toBeInTheDocument();
  });

  test("shows size-only message when only size validation fails", () => {
    const tooLargeFile = new File(["content"], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(tooLargeFile, "size", { value: 60 * 1024 * 1024 });

    render(<FormSectionDropzone name="testFiles" label="Upload Files" />);

    act(() => {
      window.mockHandlers.onFileSelect({ detail: [tooLargeFile] });
    });

    expect(
      screen.getByText("This file is too large. Please keep it under 50MB")
    ).toBeInTheDocument();
  });

  test("shows type and size messages together when both fail", () => {
    const blockedFile = new File(["content"], "setup.exe", { type: "application/octet-stream" });
    const tooLargeFile = new File(["content"], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(tooLargeFile, "size", { value: 60 * 1024 * 1024 });

    render(<FormSectionDropzone name="testFiles" label="Upload Files" />);

    act(() => {
      window.mockHandlers.onFileSelect({ detail: [blockedFile, tooLargeFile] });
    });

    expect(
      screen.getByText(
        "Upload failed. One or more files exceed the 50MB limit or use an unsupported format"
      )
    ).toBeInTheDocument();
  });

  test("returns from error state to default upload instructions after 7 seconds", () => {
    vi.useFakeTimers();
    const blockedFile = new File(["content"], "setup.exe", { type: "application/octet-stream" });

    render(<FormSectionDropzone name="testFiles" label="Upload Files" />);

    act(() => {
      window.mockHandlers.onFileSelect({ detail: [blockedFile] });
    });

    expect(screen.getByText("This file format is not supported")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1750);
    });

    expect(screen.queryByText("This file format is not supported")).not.toBeInTheDocument();
    expect(screen.getByText("Drag and drop files or")).toBeInTheDocument();
  });

  test("accepts allowed files through denylist validation", () => {
    const handleFileSelect = vi.fn();
    const allowedFile = new File(["content"], "report.pdf", { type: "application/pdf" });

    render(
      <FormSectionDropzone name="testFiles" label="Upload Files" onFileSelect={handleFileSelect} />
    );

    act(() => {
      window.mockHandlers.onFileSelect({ detail: [allowedFile] });
    });

    expect(handleFileSelect).toHaveBeenCalled();
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
  });

  test("applies max file count after denylist filtering and keeps valid files that fit", () => {
    const handleFileSelect = vi.fn();
    const existingFile = new File(["existing"], "existing.pdf", { type: "application/pdf" });
    const blockedFile = new File(["blocked"], "setup.exe", { type: "application/octet-stream" });
    const allowedFile1 = new File(["ok1"], "report.pdf", { type: "application/pdf" });
    const allowedFile2 = new File(["ok2"], "image.jpg", { type: "image/jpeg" });

    render(
      <FormSectionDropzone
        name="testFiles"
        label="Upload Files"
        maxFiles={2}
        value={[existingFile]}
        onFileSelect={handleFileSelect}
      />
    );

    act(() => {
      window.mockHandlers.onFileSelect({ detail: [blockedFile, allowedFile1, allowedFile2] });
    });

    expect(handleFileSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          value: [existingFile, allowedFile1],
        }),
      })
    );
    expect(screen.getByText(/Only 1 additional file\(s\) can be added/)).toBeInTheDocument();
    expect(screen.getByText(/This file format is not supported/)).toBeInTheDocument();
  });

  test("renders no footer text container when footerText is absent", () => {
    render(<FormSectionDropzone name="testFiles" label="Upload Files" />);

    expect(document.querySelector(".dropzone-footer-text-container")).not.toBeInTheDocument();
  });

  test("remounts the footer typography when footerText changes so styling props reapply", () => {
    const findFooterElement = () =>
      screen
        .getAllByTestId("modus-wc-typography")
        .find((node) => node.getAttribute("customClass") === "dropzone-footer-text");

    const footerProps = () =>
      ModusWcTypography.mock.calls
        .map(([props]) => props)
        .filter((props) => props.customClass === "dropzone-footer-text");

    const { rerender } = render(
      <FormSectionDropzone name="testFiles" label="Upload Files" footerText="First message" />
    );

    const initialFooter = findFooterElement();
    expect(initialFooter).toHaveTextContent("First message");

    rerender(
      <FormSectionDropzone name="testFiles" label="Upload Files" footerText="Second message" />
    );

    const updatedFooter = findFooterElement();
    expect(updatedFooter).toHaveTextContent("Second message");
    // A new element instance proves React remounted instead of mutating slotted text in place.
    expect(updatedFooter).not.toBe(initialFooter);

    // Sizing props must be reapplied on the remounted instance.
    footerProps().forEach((props) => {
      expect(props.size).toBe("xs");
      expect(props.hierarchy).toBe("p");
    });
    expect(footerProps().at(-1).children).toBe("Second message");
  });
});
