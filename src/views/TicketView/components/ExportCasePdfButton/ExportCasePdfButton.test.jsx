import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ExportCasePdfButton from "./ExportCasePdfButton";

const mockAddToast = vi.fn();
const mockRunCasePdfExport = vi.fn();

vi.mock("../../../../providers/useNotifications", () => ({
  useNotifications: () => ({
    addToast: mockAddToast,
  }),
}));

vi.mock("../../../../utils/reporting/case/runCasePdfExport", () => ({
  runCasePdfExport: (...args) => mockRunCasePdfExport(...args),
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcButton: ({
    children,
    onClick,
    onButtonClick,
    onKeyDown,
    disabled,
    ariaLabel,
    "aria-label": ariaLabelAttr,
    "aria-expanded": ariaExpanded,
    "aria-haspopup": ariaHaspopup,
  }) => (
    <button
      type="button"
      aria-label={ariaLabel || ariaLabelAttr}
      aria-expanded={ariaExpanded}
      aria-haspopup={ariaHaspopup}
      disabled={disabled}
      onClick={onButtonClick || onClick}
      onKeyDown={onKeyDown}
    >
      {children}
    </button>
  ),
  ModusWcIcon: ({ name }) => <span data-testid={`icon-${name}`} />,
  ModusWcTypography: ({ children }) => <span>{children}</span>,
  ModusWcCheckbox: ({ label, value, onInputChange, "aria-label": ariaLabel, disabled }) => (
    <label>
      <input
        type="checkbox"
        aria-label={ariaLabel || label}
        checked={Boolean(value)}
        disabled={disabled}
        onChange={onInputChange}
      />
      {label}
    </label>
  ),
}));

describe("ExportCasePdfButton", () => {
  const ticketData = {
    caseNumber: "CASE-7",
    productInformation: { serialNumber: "SN" },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockRunCasePdfExport.mockResolvedValue("Case-CASE-7.pdf");
  });

  it("renders an Export dropdown trigger in the closed state", () => {
    render(
      <ExportCasePdfButton
        ticketData={ticketData}
        caseType="Dealer Warranty Claim"
        caseId="CASE-7"
      />
    );

    const trigger = screen.getByRole("button", { name: "Export" });
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("icon-download")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Export options" })).not.toBeInTheDocument();
  });

  it("opens the dropdown with export options and exports selected sections", async () => {
    const user = userEvent.setup();
    render(
      <ExportCasePdfButton
        ticketData={ticketData}
        caseType="Dealer Warranty Claim"
        caseId="CASE-7"
      />
    );

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Export" }));
    });

    expect(screen.getByRole("dialog", { name: "Export options" })).toBeInTheDocument();
    expect(screen.getByLabelText("Include ticket details")).toBeChecked();
    expect(screen.getByLabelText("Include comments")).not.toBeChecked();
    expect(screen.getByLabelText("Include email")).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeEnabled();

    await act(async () => {
      await user.click(screen.getByLabelText("Include comments"));
      await user.click(screen.getByLabelText("Include email"));
      await user.click(screen.getByRole("button", { name: "Download PDF" }));
    });

    await waitFor(() => {
      expect(mockRunCasePdfExport).toHaveBeenCalledWith({
        ticketData,
        caseType: "Dealer Warranty Claim",
        caseId: "CASE-7",
        include: { caseData: true, comments: true, emails: true },
      });
    });
  });

  it("disables Download PDF when no options are selected", async () => {
    const user = userEvent.setup();
    render(
      <ExportCasePdfButton
        ticketData={ticketData}
        caseType="Dealer Warranty Claim"
        caseId="CASE-7"
      />
    );

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Export" }));
    });

    await act(async () => {
      await user.click(screen.getByLabelText("Include ticket details"));
    });

    expect(screen.getByRole("button", { name: "Download PDF" })).toBeDisabled();
    expect(mockRunCasePdfExport).not.toHaveBeenCalled();
  });

  it("shows a downloading spinner state while export runs", async () => {
    const user = userEvent.setup();
    let resolveExport;
    mockRunCasePdfExport.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveExport = resolve;
        })
    );

    render(
      <ExportCasePdfButton
        ticketData={ticketData}
        caseType="Dealer Warranty Claim"
        caseId="CASE-7"
      />
    );

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Export" }));
    });
    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Download PDF" }));
    });

    const downloadingButton = screen.getByRole("button", { name: "Downloading PDF" });
    expect(downloadingButton).toBeDisabled();
    expect(downloadingButton).toHaveAttribute("aria-busy", "true");
    expect(downloadingButton).toHaveClass("is-downloading");
    expect(
      downloadingButton.querySelector(".export-case-pdf-download-spinner")
    ).toBeInTheDocument();
    expect(screen.getByText("Downloading")).toBeInTheDocument();

    await act(async () => {
      resolveExport("Case-CASE-7.pdf");
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Export options" })).not.toBeInTheDocument();
    });
  });

  it("shows an error toast when export fails", async () => {
    const user = userEvent.setup();
    mockRunCasePdfExport.mockRejectedValue(new Error("boom"));

    render(
      <ExportCasePdfButton
        ticketData={ticketData}
        caseType="Dealer Warranty Claim"
        caseId="CASE-7"
      />
    );

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Export" }));
    });
    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Download PDF" }));
    });

    await waitFor(() => {
      expect(mockAddToast).toHaveBeenCalledWith("error", "boom");
    });
  });
});
