import { useRef, useState, useEffect } from "react";
import { ModusWcIcon, ModusWcChip } from "@trimble-oss/moduswebcomponents-react";
import { validateAttachmentFile } from "../../../policies/attachmentPolicy";
import "./FormSectionFileUpload.css";

/**
 * A single file upload component with paperclip icon button and chip display
 *
 * Features:
 * - Paperclip icon-only button to trigger file selection
 * - Displays uploaded file name in a chip (button hidden when file selected)
 * - Chip has remove button to clear the file (shows button again)
 * - Toggle behavior: shows either button OR chip, not both
 * - Supports all standard input file attributes
 * - Handles both File objects (newly uploaded) and attachment metadata objects (from API)
 * - Supports download functionality for existing attachments
 *
 * @param {Object} props Component props
 * @param {String} props.id Field identifier
 * @param {String} props.name Field name
 * @param {String} props.label Label for the field
 * @param {Boolean} props.required Whether the field is required
 * @param {Boolean} props.disabled Whether the field is disabled
 * @param {String} props.accept File types to accept (e.g., ".pdf,.doc,.docx")
 * @param {Function} props.onChange Callback when file changes
 * @param {Function} props.onFileRemove Callback when file is removed
 * @param {File|Object|null} props.value Current file value (File object or attachment metadata)
 * @param {Object} props.fieldMessage Field message object with type and text
 * @param {String} props.customClass Additional CSS classes
 * @param {Function} props.onDownload Optional callback to handle download of existing attachments
 * @returns {React.Component} FormSectionFileUpload component
 */
const FormSectionFileUpload = ({
  id,
  name,
  label,
  required = false,
  disabled = false,
  accept,
  onChange,
  onFileRemove,
  value = null,
  fieldMessage,
  customClass = "",
  onDownload,
}) => {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(value);
  const [validationError, setValidationError] = useState("");
  const isRemoving = useRef(false);

  const isAttachmentMetadata = (val) => {
    return val && typeof val === "object" && "attachmentId" in val && "fileName" in val;
  };

  const getFileName = (file) => {
    if (!file) return "";
    if (file instanceof File) return file.name;
    if (isAttachmentMetadata(file)) return file.fileName;
    return "";
  };

  // Sync selectedFile with value prop
  useEffect(() => {
    setSelectedFile(value);
  }, [value]);

  // Handle file input click
  const handleButtonClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handle file selection
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const result = validateAttachmentFile(file);
    if (!result.valid) {
      setValidationError(result.error);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setValidationError("");
    setSelectedFile(file);

    if (onChange) {
      const syntheticEvent = {
        target: {
          name: name || id,
          value: file,
          files: [file],
        },
      };
      onChange(syntheticEvent);
    }
  };

  // Handle file removal
  const handleChipRemove = () => {
    isRemoving.current = true;
    setSelectedFile(null);
    setValidationError("");

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    // Call onChange callback with null
    if (onChange) {
      const syntheticEvent = {
        target: {
          name: name || id,
          value: null,
          files: [],
        },
      };
      onChange(syntheticEvent);
    }

    // Call onFileRemove callback if provided
    if (onFileRemove) {
      onFileRemove();
    }

    // Reset removal state so future chip clicks are handled
    setTimeout(() => {
      isRemoving.current = false;
    }, 0);
  };

  // Truncate filename to show extension
  const getTruncatedFileName = (fileName, maxLength = 10) => {
    if (!fileName || fileName.length <= maxLength) {
      return fileName;
    }

    // Get file extension
    const lastDotIndex = fileName.lastIndexOf(".");
    if (lastDotIndex === -1) {
      // No extension, just truncate
      return fileName.substring(0, maxLength - 3) + "...";
    }

    const extension = fileName.substring(lastDotIndex);
    const nameWithoutExt = fileName.substring(0, lastDotIndex);

    // Calculate how much of the name we can show
    const availableLength = maxLength - extension.length - 4; // 3 for "..."

    if (availableLength <= 0) {
      // Extension is too long, just show part of it
      return fileName.substring(0, maxLength - 3) + "...";
    }

    return nameWithoutExt.substring(0, availableLength) + "..." + extension;
  };

  const handleChipClick = async () => {
    if (isRemoving.current) {
      return;
    }
    if (isAttachmentMetadata(selectedFile) && onDownload) {
      await onDownload(selectedFile);
    }
  };

  return (
    <div
      className={`form-section-file-upload ${customClass} ${disabled ? "disabled" : ""}`}
      data-field-message-type={fieldMessage?.type}
    >
      {/* Label */}
      {label && (
        <label htmlFor={id} className="file-upload-label">
          {label}
          {required && <span className="file-upload-required">*</span>}
        </label>
      )}

      {/* File upload content */}
      <div className="file-upload-content">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          id={id}
          name={name || id}
          accept={accept}
          onChange={handleFileChange}
          disabled={disabled}
          className="file-upload-input"
          aria-label={label || "File upload"}
        />

        {/* Show button only when no file is selected */}
        {!selectedFile && (
          <ModusWcIcon
            className="file-upload-icon"
            name="paperclip"
            size="sm"
            onClick={handleButtonClick}
            disabled={disabled}
          />
        )}

        {/* Show chip only when file is selected */}
        {selectedFile && (
          <div
            className="file-upload-chip-container"
            onClick={isAttachmentMetadata(selectedFile) ? handleChipClick : undefined}
          >
            <ModusWcChip
              label={getTruncatedFileName(getFileName(selectedFile))}
              show-remove={true}
              size="sm"
              variant="filled"
              shape="rectangle"
              disabled={disabled}
              onChipRemove={handleChipRemove}
              aria-label={getFileName(selectedFile)}
            />
          </div>
        )}
      </div>

      {/* Field message */}
      {(validationError || (fieldMessage && fieldMessage.text)) && (
        <div
          className={`file-upload-message file-upload-message-${validationError ? "error" : fieldMessage.type}`}
        >
          {validationError || fieldMessage.text}
        </div>
      )}
    </div>
  );
};

export default FormSectionFileUpload;
