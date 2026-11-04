import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import Banner from "./Banner";

vi.mock(
  "../../../assets/documents/[Release Notes] Trimble Intelligent Support (TIS) - October 2026.pdf",
  () => ({
    default: "/mocked-learn-more.pdf",
  })
);

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcIcon: ({ name, size, decorative, customClass, ...props }) => (
    <span
      data-testid={`modus-icon-${name}`}
      data-size={size}
      data-decorative={decorative}
      className={customClass}
      {...props}
    >
      {name}
    </span>
  ),
  ModusWcTypography: ({ children, size, weight, customClass }) => (
    <span
      data-testid="modus-typography"
      data-size={size}
      data-weight={weight}
      className={customClass}
    >
      {children}
    </span>
  ),
  ModusWcLink: ({ children, href, color, underline, target, customClass, onClick, ...props }) => (
    <a
      data-testid="modus-link"
      href={href}
      data-color={color}
      data-underline={underline}
      target={target}
      className={customClass}
      onClick={onClick}
      {...props}
    >
      {children}
    </a>
  ),
  ModusWcButton: ({ children, onButtonClick, ...props }) => (
    <button
      data-testid="modus-button"
      aria-label={props["aria-label"]}
      onClick={onButtonClick}
      className={props.customClass}
    >
      {children}
    </button>
  ),
}));

describe("Banner", () => {
  const defaultProps = {
    description: "Scheduled Maintenance: The system will be offline on Saturday.",
  };

  it("renders the banner with description", () => {
    render(<Banner {...defaultProps} />);

    expect(screen.getByTestId("banner")).toBeInTheDocument();
    expect(screen.getByText(defaultProps.description)).toBeInTheDocument();
  });

  it("applies the warning variant by default", () => {
    render(<Banner {...defaultProps} />);

    expect(screen.getByTestId("banner")).toHaveClass("banner--warning");
    expect(screen.getByTestId("modus-icon-warning")).toBeInTheDocument();
  });

  it("applies the selected variant and matching icon", () => {
    render(<Banner {...defaultProps} variant="success" />);

    expect(screen.getByTestId("banner")).toHaveClass("banner--success");
    expect(screen.getByTestId("modus-icon-check_circle")).toBeInTheDocument();
  });

  it("uses a custom icon when provided", () => {
    render(<Banner {...defaultProps} icon="megaphone" />);

    expect(screen.getByTestId("modus-icon-megaphone")).toBeInTheDocument();
  });

  it("renders Learn More when linkHref is provided", () => {
    render(<Banner {...defaultProps} linkHref="https://status.trimble.com/incidents/1234" />);

    const link = screen.getByTestId("modus-link");
    expect(link).toHaveTextContent("Learn More");
    expect(link).toHaveAttribute("href", "#");
    expect(link).toHaveAttribute("aria-label", "Download Learn More document");
  });

  it("does not render the link when linkHref is missing", () => {
    render(<Banner {...defaultProps} />);

    expect(screen.queryByTestId("modus-link")).not.toBeInTheDocument();
  });

  it("downloads the release notes PDF when Learn More is clicked", async () => {
    const mockBlob = new Blob(["pdf-content"], { type: "application/pdf" });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      blob: () => Promise.resolve(mockBlob),
    });
    globalThis.URL.createObjectURL = globalThis.URL.createObjectURL || (() => {});
    globalThis.URL.revokeObjectURL = globalThis.URL.revokeObjectURL || (() => {});
    const createObjectURLSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
    const revokeObjectURLSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<Banner {...defaultProps} linkHref="https://status.trimble.com/incidents/1234" />);

    fireEvent.click(screen.getByTestId("modus-link"));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/mocked-learn-more.pdf");
      expect(createObjectURLSpy).toHaveBeenCalledWith(mockBlob);
      expect(clickSpy).toHaveBeenCalled();
      expect(revokeObjectURLSpy).toHaveBeenCalledWith("blob:mock-url");
    });

    fetchSpy.mockRestore();
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it("calls onDismiss when dismiss button is clicked", () => {
    const handleDismiss = vi.fn();
    render(<Banner {...defaultProps} onDismiss={handleDismiss} />);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss banner" }));

    expect(handleDismiss).toHaveBeenCalledTimes(1);
  });

  it("does not throw when dismissed without onDismiss prop", () => {
    render(<Banner {...defaultProps} />);

    expect(() => {
      fireEvent.click(screen.getByRole("button", { name: "Dismiss banner" }));
    }).not.toThrow();
  });

  it("does not render dismiss button when not dismissible", () => {
    render(<Banner {...defaultProps} dismissible={false} />);

    expect(screen.queryByRole("button", { name: "Dismiss banner" })).not.toBeInTheDocument();
  });

  it("does not render without a description", () => {
    render(<Banner />);

    expect(screen.queryByTestId("banner")).not.toBeInTheDocument();
  });

  it("applies custom className", () => {
    render(<Banner {...defaultProps} className="homepage-banner" />);

    expect(screen.getByTestId("banner")).toHaveClass("homepage-banner");
  });
});
