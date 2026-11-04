import { useEffect, useRef, useState } from "react";
import {
  ModusWcButton,
  ModusWcCheckbox,
  ModusWcIcon,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import { useNotifications } from "../../../../providers/useNotifications";
import "./ExportCasePdfButton.css";

const DEFAULT_EXPORT_PDF_OPTIONS = {
  caseData: true,
  comments: false,
  emails: false,
};

const EXPORT_OPTIONS = [
  { key: "caseData", label: "Ticket Details", ariaLabel: "Include ticket details" },
  { key: "comments", label: "Comments", ariaLabel: "Include comments" },
  { key: "emails", label: "Email", ariaLabel: "Include email" },
];

const ExportCasePdfButton = ({ ticketData, caseType, caseId }) => {
  const { addToast } = useNotifications();
  const containerRef = useRef(null);
  const isMountedRef = useRef(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [options, setOptions] = useState(DEFAULT_EXPORT_PDF_OPTIONS);

  const hasSelection = options.caseData || options.comments || options.emails;
  const canExport = Boolean(ticketData) && hasSelection && !isExporting;
  const isDownloadDisabled = !ticketData || !hasSelection || isExporting;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (isExporting) return;
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isExporting) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isExporting]);

  const handleToggleDropdown = () => {
    if (isExporting || !ticketData) return;
    setIsOpen((prev) => {
      if (!prev) {
        setOptions(DEFAULT_EXPORT_PDF_OPTIONS);
      }
      return !prev;
    });
  };

  const handleOptionChange = (key) => {
    if (isExporting) return;
    setOptions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleExportPdf = async () => {
    if (!canExport) return;

    try {
      setIsExporting(true);
      // Lazy-load reporting + pdfmake only when the user exports.
      const { runCasePdfExport } =
        await import("../../../../utils/reporting/case/runCasePdfExport");
      await runCasePdfExport({
        ticketData,
        caseType,
        caseId,
        include: options,
      });
      if (!isMountedRef.current) return;
      setIsOpen(false);
    } catch (error) {
      if (!isMountedRef.current) return;
      addToast("error", error?.message || "Failed to export case PDF. Please try again.");
    } finally {
      if (isMountedRef.current) {
        setIsExporting(false);
      }
    }
  };

  const downloadButtonClassName = [
    "export-case-pdf-download",
    !hasSelection ? "is-disabled-empty" : "",
    isExporting ? "is-downloading" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="export-case-pdf-dropdown" ref={containerRef}>
      <ModusWcButton
        size="sm"
        color="tertiary"
        variant="borderless"
        customClass={`export-case-pdf-trigger${isOpen ? " is-open" : ""}`}
        ariaLabel="Export"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        tabIndex={0}
        disabled={!ticketData || isExporting}
        onButtonClick={handleToggleDropdown}
      >
        <ModusWcIcon name="download" size="sm" />
        <span className="export-case-pdf-trigger-label">Export</span>
        <ModusWcIcon name={isOpen ? "expand_less" : "expand_more"} size="sm" />
      </ModusWcButton>

      {isOpen && (
        <div
          className="export-case-pdf-menu"
          role="dialog"
          aria-label="Export options"
          aria-modal="false"
        >
          <ModusWcTypography size="lg" weight="semibold" customClass="export-case-pdf-menu-title">
            Export
          </ModusWcTypography>

          <div className="export-case-pdf-options" role="group" aria-label="PDF export sections">
            {EXPORT_OPTIONS.map(({ key, label, ariaLabel }) => (
              <ModusWcCheckbox
                key={key}
                input-id={`export-pdf-${key}`}
                label={label}
                value={options[key]}
                size="sm"
                disabled={isExporting}
                onInputChange={() => handleOptionChange(key)}
                aria-label={ariaLabel}
              />
            ))}
          </div>

          {/*
            Native button: Modus/DaisyUI disabled styles force ~20% opacity neutral
            (appears white) and cannot be reliably overridden for the busy state.
          */}
          <button
            type="button"
            className={downloadButtonClassName}
            aria-label={isExporting ? "Downloading PDF" : "Download PDF"}
            aria-busy={isExporting}
            disabled={isDownloadDisabled}
            onClick={handleExportPdf}
          >
            {isExporting ? (
              <>
                <span className="export-case-pdf-download-spinner" aria-hidden="true" />
                <span>Downloading</span>
              </>
            ) : (
              "Download PDF"
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default ExportCasePdfButton;
