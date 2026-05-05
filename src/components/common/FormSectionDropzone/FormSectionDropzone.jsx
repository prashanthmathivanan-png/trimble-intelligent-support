import {
  ModusWcFileDropzone,
  ModusWcIcon,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import { useState, useEffect } from "react";
import "./FormSectionDropzone.css";

const FormSectionDropzone = (props) => {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [maxFilesReached, setMaxFilesReached] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const { chipsAboveDropzone = false, showDeleteButton = true } = props;

  // Initialize uploadedFiles from props.value if it exists
  useEffect(() => {
    if (props.value && Array.isArray(props.value)) {
      setUploadedFiles(props.value);
    }
  }, [props.value]);

  useEffect(() => {
    if (
      props.maxFiles &&
      props.maxFiles > 0 &&
      uploadedFiles.length >= props.maxFiles
    ) {
      setMaxFilesReached(true);
    } else {
      setMaxFilesReached(false);
    }
  }, [props.maxFiles, uploadedFiles.length]);

  const handleFileSelect = (event) => {
    const raw = event?.detail || event?.target?.files || event?.target?.value;
    const newFiles = Array.from(raw || []);

    if (
      props.maxFiles &&
      newFiles.length + uploadedFiles.length > props.maxFiles
    ) {
      setErrorMessage(
        `Maximum of ${props.maxFiles} files allowed. You have ${uploadedFiles.length} file(s) already uploaded.`,
      );
      return;
    }
    setErrorMessage("");

    const isControlled = props.value !== undefined;
    const updatedFiles = [...uploadedFiles, ...newFiles];

    if (!isControlled) {
      setUploadedFiles(updatedFiles);
    }

    if (props.onFilesAdded && newFiles.length > 0) {
      const syntheticEvent = {
        target: {
          name: props.name || props.id,
          value: newFiles,
          files: newFiles,
        },
        detail: newFiles,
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
    const updatedFiles = uploadedFiles.filter(
      (_, index) => index !== indexToDelete,
    );

    const isControlled = props.value !== undefined;

    if (!isControlled) {
      setUploadedFiles(updatedFiles);
    }
    setErrorMessage("");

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
    return (
      item &&
      typeof item === "object" &&
      "attachmentId" in item &&
      "fileName" in item
    );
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
              key={
                isAttachment
                  ? `${file.attachmentId}-${index}`
                  : `${fileName}-${index}`
              }
              className={`file-chip ${isAttachment && props.onDownload ? "file-chip-clickable" : ""}`}
              title={
                fileSize > 0
                  ? `${fileName} (${formatFileSize(fileSize)})`
                  : fileName
              }
              onClick={() => handleFileClick(file, index)}
              style={{
                cursor:
                  isAttachment && props.onDownload ? "pointer" : "default",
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

  return (
    <div
      className="form-section-dropzone-wrapper"
      data-field-message-type={props.fieldMessage?.type}
    >
      <div className="dropzone-label">
        <ModusWcTypography>{props.label}</ModusWcTypography>
        {props.required && (
          <span className="dropzone-file-upload-required">*</span>
        )}
      </div>

      {chipsAboveDropzone && renderFileChips()}

      <ModusWcFileDropzone
        {...props}
        disabled={props.disabled || maxFilesReached}
        onFileSelect={handleFileSelect}
      >
        <div slot="dropzone">
          {maxFilesReached ? (
            <div className="dropzone-max-files-reached-container">
              <ModusWcIcon name="alert" size="lg" />
              <ModusWcTypography>
                Maximum file upload limit reached
              </ModusWcTypography>
            </div>
          ) : errorMessage ? (
            <div className="dropzone-invalid-file-error-container">
              <ModusWcIcon name="alert" size="lg" />
              <ModusWcTypography weight="semibold">
                {errorMessage}
              </ModusWcTypography>
            </div>
          ) : (
            <div className="dropzone-upload-instructions-container">
              <ModusWcIcon
                customClass="dropzone-upload-instructions-icon"
                name="upload"
                size="lg"
              />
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
                <div>
                  <ModusWcTypography size="sm" weight="light" hierarchy="p">
                    {props.subText}
                  </ModusWcTypography>
                </div>
              )}
            </div>
          )}
        </div>
      </ModusWcFileDropzone>

      {!chipsAboveDropzone && renderFileChips()}
    </div>
  );
};

export default FormSectionDropzone;
