import {
  ModusWcFileDropzone,
  ModusWcIcon,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import { useState, useEffect, useRef } from "react";
import { validateAttachmentFile } from "../../../policies/attachmentPolicy";
import { buildAttachmentValidationErrorMessage } from "../../../utils/AttachmentUtils/attachmentValidationUtils";
import "./FormSectionDropzone.css";

const ERROR_RESET_DELAY_MS = 1750;

const FormSectionDropzone = (props) => {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [maxFilesReached, setMaxFilesReached] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const errorResetTimeoutRef = useRef(null);
  const { chipsAboveDropzone = false, showDeleteButton = true } = props;

  const clearErrorResetTimeout = () => {
    if (errorResetTimeoutRef.current) {
      clearTimeout(errorResetTimeoutRef.current);
      errorResetTimeoutRef.current = null;
    }
  };

  const setTransientErrorMessage = (message) => {
    clearErrorResetTimeout();
    setErrorMessage(message);

    if (!message) {
      return;
    }

    errorResetTimeoutRef.current = setTimeout(() => {
      setErrorMessage("");
      errorResetTimeoutRef.current = null;
    }, ERROR_RESET_DELAY_MS);
  };

  // Initialize uploadedFiles from props.value if it exists
  useEffect(() => {
    if (props.value && Array.isArray(props.value)) {
      setUploadedFiles(props.value);
    }
  }, [props.value]);

  useEffect(() => {
    if (props.maxFiles && props.maxFiles > 0 && uploadedFiles.length >= props.maxFiles) {
      setMaxFilesReached(true);
    } else {
      setMaxFilesReached(false);
    }
  }, [props.maxFiles, uploadedFiles.length]);

  useEffect(() => {
    return () => {
      clearErrorResetTimeout();
    };
  }, []);

  const handleFileSelect = (event) => {
    const raw = event?.detail || event?.target?.files || event?.target?.value;
    const newFiles = Array.from(raw || []);

    let acceptedFiles = [];
    let maxFilesErrorMessage = "";
    const validationFailures = [];

    for (const file of newFiles) {
      const result = validateAttachmentFile(file);
      if (result.valid) {
        acceptedFiles.push(file);
      } else {
        validationFailures.push({ file, error: result.error });
      }
    }

    if (props.maxFiles && props.maxFiles > 0) {
      const availableSlots = Math.max(0, props.maxFiles - uploadedFiles.length);

      if (availableSlots === 0) {
        maxFilesErrorMessage = `Maximum of ${props.maxFiles} files allowed. You already have ${uploadedFiles.length} file(s) uploaded.`;
        acceptedFiles = [];
      } else if (acceptedFiles.length > availableSlots) {
        acceptedFiles = acceptedFiles.slice(0, availableSlots);
        maxFilesErrorMessage = `Only ${availableSlots} additional file(s) can be added (maximum ${props.maxFiles} files).`;
      }
    }

    const validationErrorMessage = buildAttachmentValidationErrorMessage(validationFailures);
    const aggregatedMessage = [validationErrorMessage, maxFilesErrorMessage]
      .filter(Boolean)
      .join(" ");
    setTransientErrorMessage(aggregatedMessage);

    if (acceptedFiles.length === 0) return;

    const isControlled = props.value !== undefined;
    const updatedFiles = [...uploadedFiles, ...acceptedFiles];

    if (!isControlled) {
      setUploadedFiles(updatedFiles);
    }

    if (props.onFilesAdded && acceptedFiles.length > 0) {
      const syntheticEvent = {
        target: {
          name: props.name || props.id,
          value: acceptedFiles,
          files: acceptedFiles,
        },
        detail: acceptedFiles,
      };
      props.onFilesAdded(syntheticEvent);
    }

    if (props.onFileSelect) {
      const syntheticEvent = {
        target: {
          name: props.name || props.id,
          value: updatedFiles,
          files: updatedFiles,
        },
        detail: updatedFiles,
      };
      props.onFileSelect(syntheticEvent);
    }

    if (props.onInput) {
      const syntheticEvent = {
        target: {
          name: props.name || props.id,
          value: updatedFiles,
          files: updatedFiles,
        },
      };
      props.onInput(syntheticEvent);
    }
  };

  const handleDeleteFile = (indexToDelete) => {
    const updatedFiles = uploadedFiles.filter((_, index) => index !== indexToDelete);

    const isControlled = props.value !== undefined;

    if (!isControlled) {
      setUploadedFiles(updatedFiles);
    }
    setTransientErrorMessage("");

    if (props.onDelete) {
      props.onDelete(uploadedFiles[indexToDelete], indexToDelete);
    }

    if (props.onFileSelect) {
      const syntheticEvent = {
        target: {
          name: props.name || props.id,
          value: updatedFiles,
          files: updatedFiles,
        },
        detail: updatedFiles,
      };
      props.onFileSelect(syntheticEvent);
    }

    if (props.onInput) {
      const syntheticEvent = {
        target: {
          name: props.name || props.id,
          value: updatedFiles,
          files: updatedFiles,
        },
      };
      props.onInput(syntheticEvent);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const getFileIconName = (fileType) => {
    switch (fileType) {
      case "image/png":
      case "image/jpeg":
        return "image";
      case "application/pdf":
        return "file_type_pdf";
      case "application/msword":
        return "file_type_doc";
      default:
        return "file";
    }
  };

  const isAttachmentMetadata = (item) => {
    return item && typeof item === "object" && "attachmentId" in item && "fileName" in item;
  };

  const getFileName = (item) => {
    if (!item) return "";
    if (item instanceof File) return item.name;
    if (isAttachmentMetadata(item)) return item.fileName;
    return "";
  };

  const getFileSize = (item) => {
    if (!item) return 0;
    if (item instanceof File) return item.size;
    return 0;
  };

  const getFileType = (item) => {
    if (!item) return "";
    if (item instanceof File) return item.type;
    if (isAttachmentMetadata(item)) return item.contentType;
    return "";
  };

  const handleFileClick = async (item, index) => {
    if (isAttachmentMetadata(item) && props.onDownload) {
      await props.onDownload(item, index);
    }
  };

  const renderDropzoneContent = () => {
    if (maxFilesReached) {
      return (
        <div className="dropzone-max-files-reached-container">
          <ModusWcIcon name="alert" size="lg" customClass="dropzone-max-files-reached-icon" />
          <ModusWcTypography weight="normal" hierarchy="p">
            Maximum file upload limit reached
          </ModusWcTypography>
        </div>
      );
    }

    if (errorMessage) {
      return (
        <div className="dropzone-invalid-file-error-container">
          <ModusWcIcon name="alert" size="lg" />
          <ModusWcTypography
            key={`dropzone-invalid-file-error-${errorMessage}`}
            weight="normal"
            hierarchy="p"
            customClass="dropzone-invalid-file-error-message"
          >
            {errorMessage}
          </ModusWcTypography>
        </div>
      );
    }

    return (
      <div className="dropzone-upload-instructions-container">
        <ModusWcIcon customClass="dropzone-upload-instructions-icon" name="upload" size="lg" />
        <div className="dropzone-upload-instructions-text-container">
          <ModusWcTypography
            size="md"
            weight="semibold"
            hierarchy="p"
            customClass="dropzone-upload-instructions-text-container-main-text"
          >
            Drag and drop files or
          </ModusWcTypography>
          <ModusWcTypography
            size="md"
            weight="semibold"
            hierarchy="p"
            customClass="dropzone-upload-instructions"
          >
            Choose file(s)
          </ModusWcTypography>
          <ModusWcTypography size="md" weight="semibold" hierarchy="p">
            to upload
          </ModusWcTypography>
        </div>
        {props.subText && (
          <div className="dropzone-subtext-container">
            <ModusWcTypography size="sm" weight="light" hierarchy="p">
              {props.subText}
            </ModusWcTypography>
          </div>
        )}
      </div>
    );
  };

  const renderFileChips = () => {
    if (uploadedFiles.length === 0) return null;

    return (
      <div className="uploaded-files-chips">
        {uploadedFiles.map((file, index) => {
          const fileName = getFileName(file);
          const fileSize = getFileSize(file);
          const fileType = getFileType(file);
          const isAttachment = isAttachmentMetadata(file);

          return (
            <div
              key={isAttachment ? `${file.attachmentId}-${index}` : `${fileName}-${index}`}
              className={`file-chip ${isAttachment && props.onDownload ? "file-chip-clickable" : ""}`}
              title={fileSize > 0 ? `${fileName} (${formatFileSize(fileSize)})` : fileName}
              onClick={() => handleFileClick(file, index)}
              style={{
                cursor: isAttachment && props.onDownload ? "pointer" : "default",
              }}
            >
              <ModusWcIcon name={getFileIconName(fileType)} size="xs" />
              <span className="file-chip-name">{fileName}</span>
              {showDeleteButton && (
                <button
                  type="button"
                  className="file-chip-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteFile(index);
                  }}
                  aria-label={`Delete ${fileName}`}
                  disabled={props.disabled}
                >
                  <ModusWcIcon name="close" size="xs" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const {
    chipsAboveDropzone: _chipsAboveDropzone,
    showDeleteButton: _showDeleteButton,
    fieldMessage: _fieldMessage,
    subText: _subText,
    footerText: _footerText,
    maxFiles: _maxFiles,
    maxTotalFileSizeBytes: _maxTotalFileSizeBytes,
    onFilesAdded: _onFilesAdded,
    onDownload: _onDownload,
    onDelete: _onDelete,
    ...dropzoneProps
  } = props;

  return (
    <div
      className="form-section-dropzone-wrapper"
      data-field-message-type={props.fieldMessage?.type}
    >
      <div className="dropzone-label">
        <ModusWcTypography>{props.label}</ModusWcTypography>
        {props.required && <span className="dropzone-file-upload-required">*</span>}
      </div>

      {chipsAboveDropzone && renderFileChips()}

      <ModusWcFileDropzone
        {...dropzoneProps}
        disabled={props.disabled || maxFilesReached}
        onFileSelect={handleFileSelect}
      >
        <div slot="dropzone">{renderDropzoneContent()}</div>
      </ModusWcFileDropzone>

      {!chipsAboveDropzone && renderFileChips()}

      {props.footerText && (
        <div className="dropzone-footer-text-container">
          <ModusWcTypography
            key={`dropzone-footer-text-${props.footerText}`}
            size="xs"
            hierarchy="p"
            customClass="dropzone-footer-text"
          >
            {props.footerText}
          </ModusWcTypography>
        </div>
      )}
    </div>
  );
};

export default FormSectionDropzone;
