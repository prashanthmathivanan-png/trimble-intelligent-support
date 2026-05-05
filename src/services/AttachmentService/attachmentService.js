import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";

const CONSTRAINTS = {
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB in bytes
  MAX_FILES_PER_REQUEST: 100,
  ALLOWED_TYPES: [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ALLOWED_EXTENSIONS: [
    ".pdf",
    ".jpg",
    ".jpeg",
    ".png",
    ".txt",
    ".doc",
    ".docx",
  ],
};

export const AttachmentService = {
  /**
   * Upload files for a specific section with validation and progress tracking
   * This is a high-level method that combines validation, URL request, and upload
   *
   * @param {Object} params - Upload parameters
   * @param {string} params.draftId - Draft ID
   * @param {string} params.sectionName - Section name (e.g., "problemDescription", "expenses")
   * @param {string} params.sectionLabel - Display label for logging
   * @param {Array<File>} params.files - Array of File objects
   * @returns {Promise<number>} Number of successfully uploaded files
   */
  uploadSectionFiles: async function ({
    draftId,
    sectionName,
    sectionLabel,
    files,
  }) {
    if (!files || files.length === 0) return 0;

    const validationErrors = files
      .map((file, index) => {
        const validation = this.validateFile(file);
        return validation.valid
          ? null
          : `[${sectionLabel}] File ${index + 1} (${file.name}): ${validation.error}`;
      })
      .filter(Boolean);

    if (validationErrors.length > 0) {
      console.warn("File validation errors:", validationErrors);
      throw new Error("File validation failed: " + validationErrors.join(", "));
    }

    const uploadResponse = await this.requestUploadUrls({
      draftId,
      section: sectionName,
      files: files.map((file) => ({
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
        section: sectionName,
      })),
    });

    const uploadItems = uploadResponse.data?.uploadUrls?.map(
      (urlData, index) => ({
        uploadUrl: urlData.uploadUrl,
        file: files[index],
      }),
    );

    const uploadResults = await this.uploadFiles({
      uploadItems,
      onProgress: (fileIndex, progress) => {},
      onFileComplete: (fileIndex, result) => {
        if (!result.success) {
          throw new Error(`Failed to upload file ${files[fileIndex].name}`);
        }
      },
    });

    const failedUploads = uploadResults.filter((r) => !r.success);
    if (failedUploads.length > 0) {
      console.warn(
        `${failedUploads.length} ${sectionLabel} file(s) failed to upload:`,
        failedUploads,
      );
    }

    return uploadResults.filter((r) => r.success).length;
  },

  /**
   * Request pre-signed S3 upload URLs for draft attachments
   *
   * @param {Object} params - Upload URL request parameters
   * @param {string} params.draftId - Draft ID to attach files to
   * @param {string} params.section - Section where files are attached (e.g., "problemDescription")
   * @param {Array} params.files - Array of file metadata objects
   * @param {string} params.files[].fileName - Name of the file
   * @param {string} params.files[].contentType - MIME type of the file
   * @param {number} params.files[].fileSize - Size of the file in bytes
   * @returns {Promise<Object>} Response with pre-signed upload URLs
   */
  requestUploadUrls: async ({ draftId, section, files }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!draftId) {
        throw new Error("draftId is required");
      }

      if (!files || !Array.isArray(files) || files.length === 0) {
        throw new Error("files array is required and must not be empty");
      }

      validateUploadConstraints(files);

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts/${draftId}/attachments/upload-urls`;

      const requestBody = {
        files: files.map((file, index) => ({
          name: file.fileName,
          type: file.contentType,
          size: file.fileSize,
          meta: {
            section: section || "",
            index: index,
          },
        })),
      };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          404: () => new Error(`Draft not found: ${draftId}`),
          403: () => new Error("Forbidden: File upload not allowed"),
          400: async () => {
            const errorData = await response.json();
            return {
              status: 400,
              message: errorData.error?.message || "Bad request",
              code: errorData.error?.code,
              details: errorData.error?.details,
            };
          },
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw await handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.warn("Error requesting upload URLs:", error);
      throw error;
    }
  },

  /**
   * Upload file to pre-signed S3 URL
   *
   * @param {Object} params - Upload parameters
   * @param {string} params.uploadUrl - Pre-signed S3 URL
   * @param {File} params.file - File object to upload
   * @param {Function} params.onProgress - Progress callback (optional)
   * @returns {Promise<Object>} Upload response
   */
  uploadFile: async ({ uploadUrl, file, onProgress }) => {
    try {
      if (!uploadUrl) {
        throw new Error("uploadUrl is required");
      }

      if (!file) {
        throw new Error("file is required");
      }

      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        if (onProgress) {
          xhr.upload.addEventListener("progress", (event) => {
            if (event.lengthComputable) {
              const percentComplete = (event.loaded / event.total) * 100;
              onProgress({
                loaded: event.loaded,
                total: event.total,
                percentage: percentComplete,
              });
            }
          });
        }

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve({
              success: true,
              status: xhr.status,
              statusText: xhr.statusText,
            });
          } else {
            reject(
              new Error(
                `Upload failed with status: ${xhr.status} ${xhr.statusText}`,
              ),
            );
          }
        });

        xhr.addEventListener("error", () => {
          reject(new Error("Upload failed due to network error"));
        });

        xhr.addEventListener("abort", () => {
          reject(new Error("Upload was aborted"));
        });

        xhr.open("PUT", uploadUrl);
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.setRequestHeader("x-amz-acl", "bucket-owner-full-control");
        xhr.send(file);
      });
    } catch (error) {
      console.warn("Error uploading file:", error);
      throw error;
    }
  },

  /**
   * Upload multiple files to S3
   *
   * @param {Object} params - Batch upload parameters
   * @param {Array} params.uploadItems - Array of {uploadUrl, file} objects
   * @param {Function} params.onProgress - Progress callback for each file (optional)
   * @param {Function} params.onFileComplete - Callback when each file completes (optional)
   * @returns {Promise<Array>} Array of upload results
   */
  uploadFiles: async ({ uploadItems, onProgress, onFileComplete }) => {
    const results = [];

    for (let i = 0; i < uploadItems.length; i++) {
      const item = uploadItems[i];

      try {
        const result = await AttachmentService.uploadFile({
          uploadUrl: item.uploadUrl,
          file: item.file,
          onProgress: onProgress
            ? (progress) => onProgress(i, progress)
            : undefined,
        });

        results.push({
          fileName: item.file.name,
          success: true,
          result,
        });

        if (onFileComplete) {
          onFileComplete(i, {
            fileName: item.file.name,
            success: true,
          });
        }
      } catch (error) {
        results.push({
          fileName: item.file.name,
          success: false,
          error: error.message,
        });

        if (onFileComplete) {
          onFileComplete(i, {
            fileName: item.file.name,
            success: false,
            error: error.message,
          });
        }
      }
    }

    return results;
  },

  /**
   * Validate file against constraints
   *
   * @param {File} file - File to validate
   * @returns {Object} Validation result {valid: boolean, error?: string}
   */
  validateFile: (file) => {
    if (file.size > CONSTRAINTS.MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${CONSTRAINTS.MAX_FILE_SIZE / 1024 / 1024}MB`,
      };
    }

    if (!CONSTRAINTS.ALLOWED_TYPES.includes(file.type)) {
      const extension = `.${file.name.split(".").pop().toLowerCase()}`;
      if (!CONSTRAINTS.ALLOWED_EXTENSIONS.includes(extension)) {
        return {
          valid: false,
          error: `File type not allowed. Allowed types: ${CONSTRAINTS.ALLOWED_EXTENSIONS.join(", ")}`,
        };
      }
    }

    return { valid: true };
  },

  /**
   * Request download URL for an attachment
   *
   * @param {Object} params - Download parameters
   * @param {string} params.draftId - Draft ID
   * @param {string} params.attachmentId - Attachment ID to download
   * @returns {Promise<Object>} Response with download URL
   */
  requestDownloadUrl: async ({ draftId, attachmentId }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!draftId) {
        throw new Error("draftId is required");
      }

      if (!attachmentId) {
        throw new Error("attachmentId is required");
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts/${draftId}/attachments/${attachmentId}/download-url`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          404: () => new Error(`Attachment not found: ${attachmentId}`),
          403: () => new Error("Forbidden: File download not allowed"),
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.warn("Error requesting download URL:", error);
      throw error;
    }
  },

  /**
   * Request download URL for a case attachment
   *
   * @param {Object} params - Download parameters
   * @param {string} params.caseNumber - Salesforce case number
   * @param {string} params.attachmentId - Attachment ID to download
   * @param {string} params.accountId - Account ID for authorization validation (optional)
   * @param {string} params.apiVersion - API version (optional)
   * @returns {Promise<Object>} Response with download URL
   */
  requestCaseDownloadURL: async ({
    caseNumber,
    attachmentId,
    accountId,
    apiVersion,
  }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!caseNumber) {
        throw new Error("caseNumber is required");
      }

      if (!attachmentId) {
        throw new Error("attachmentId is required");
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const queryParams = new URLSearchParams();

      if (accountId) {
        queryParams.append("accountId", accountId);
      }

      if (apiVersion) {
        queryParams.append("api-version", apiVersion);
      }

      const queryString = queryParams.toString();
      const url = `${baseApiUrl}/cases/${caseNumber}/attachments/${attachmentId}/download-url${queryString ? `?${queryString}` : ""}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          404: () => new Error(`Attachment not found: ${attachmentId}`),
          403: () => new Error("Forbidden: File download not allowed"),
          400: async () => {
            const errorData = await response.json();
            return {
              status: 400,
              message: errorData.error?.message || "Bad request",
              code: errorData.error?.code,
              details: errorData.error?.details,
            };
          },
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw await handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.warn("Error requesting case download URL:", error);
      throw error;
    }
  },

  /**
   * Download an attachment by opening it in a new window
   *
   * @param {Object} params - Download parameters
   * @param {string} params.draftId - Draft ID
   * @param {string} params.attachmentId - Attachment ID to download
   * @param {string} params.fileName - File name for download
   * @returns {Promise<void>}
   */
  downloadAttachment: async ({ draftId, attachmentId, fileName }) => {
    try {
      const response = await AttachmentService.requestDownloadUrl({
        draftId,
        attachmentId,
      });

      if (!response.data?.downloadUrl) {
        throw new Error("Download URL not found in response");
      }

      const fileResponse = await fetch(response.data.downloadUrl);
      if (!fileResponse.ok) {
        throw new Error(`Failed to download file: ${fileResponse.status}`);
      }

      const blob = await fileResponse.blob();

      const link = document.createElement("a");
      const url = window.URL.createObjectURL(blob);
      link.href = url;
      link.download = fileName || "download";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading attachment:", error);
      throw error;
    }
  },

  /**
   * Request pre-signed S3 upload URLs for case attachments
   *
   * @param {Object} params - Upload URL request parameters
   * @param {string} params.caseNumber - Salesforce case number
   * @param {Array} params.files - Array of file metadata objects
   * @param {string} params.files[].fileName - Name of the file
   * @param {string} params.files[].contentType - MIME type of the file
   * @param {number} params.files[].fileSize - Size of the file in bytes
   * @param {string} params.apiVersion - API version (optional)
   * @returns {Promise<Object>} Response with pre-signed upload URLs and attachment IDs
   */
  requestCaseUploadUrls: async ({ caseNumber, files, apiVersion }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!caseNumber) {
        throw new Error("caseNumber is required");
      }

      if (!files || !Array.isArray(files) || files.length === 0) {
        throw new Error("files array is required and must not be empty");
      }

      validateUploadConstraints(files);

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const queryParams = new URLSearchParams();

      if (apiVersion) {
        queryParams.append("api-version", apiVersion);
      }

      const queryString = queryParams.toString();
      const url = `${baseApiUrl}/cases/${caseNumber}/attachments/upload-urls${queryString ? `?${queryString}` : ""}`;

      const requestBody = {
        files: files.map((file) => ({
          name: file.fileName,
          type: file.contentType,
          size: file.fileSize,
        })),
      };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          404: () => new Error(`Case not found: ${caseNumber}`),
          403: () => new Error("Forbidden: File upload not allowed"),
          400: async () => {
            const errorData = await response.json();
            return {
              status: 400,
              message: errorData.error?.message || "Bad request",
              code: errorData.error?.code,
              details: errorData.error?.details,
            };
          },
          500: () =>
            new Error(
              "Internal server error occurred while requesting upload URLs",
            ),
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw await handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.warn("Error requesting case upload URLs:", error);
      throw error;
    }
  },

  /**
   * Sync uploaded case attachments to Salesforce
   *
   * @param {Object} params - Sync parameters
   * @param {string} params.caseNumber - Salesforce case number
   * @param {Array<string>} params.attachmentIds - Array of attachment IDs to sync
   * @param {string} params.apiVersion - API version (optional)
   * @returns {Promise<void>}
   */
  syncCaseAttachments: async ({ caseNumber, attachmentIds, apiVersion }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!caseNumber) {
        throw new Error("caseNumber is required");
      }

      if (
        !attachmentIds ||
        !Array.isArray(attachmentIds) ||
        attachmentIds.length === 0
      ) {
        throw new Error(
          "attachmentIds array is required and must not be empty",
        );
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const queryParams = new URLSearchParams();

      if (apiVersion) {
        queryParams.append("api-version", apiVersion);
      }

      const queryString = queryParams.toString();
      const url = `${baseApiUrl}/cases/${caseNumber}/attachments/sync${queryString ? `?${queryString}` : ""}`;

      const requestBody = {
        attachmentIds: attachmentIds,
      };

      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          404: () => new Error(`Case not found: ${caseNumber}`),
          403: () => new Error("Forbidden: Attachment sync not allowed"),
          400: async () => {
            const errorData = await response.json();
            return new Error(errorData.error?.message || "Bad request");
          },
          500: async () => {
            const errorData = await response.json().catch(() => ({}));
            const errorMsg =
              errorData.error?.message ||
              "Server error occurred while syncing attachments";
            return new Error(errorMsg);
          },
          502: () =>
            new Error(
              "Salesforce unavailable after retries. Please try again later.",
            ),
          503: () => new Error("Service unavailable. Please try again later."),
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw await handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }
    } catch (error) {
      console.warn("Error syncing case attachments:", error);
      throw error;
    }
  },

  /**
   * Upload files for a case with full orchestration:
   * 1. Request upload URLs
   * 2. Upload files to S3
   * 3. Sync attachments to Salesforce
   *
   * @param {Object} params - Upload parameters
   * @param {string} params.caseNumber - Salesforce case number
   * @param {Array<File>} params.files - Array of File objects to upload
   * @param {Function} params.onProgress - Progress callback for each file (optional)
   * @param {Function} params.onFileComplete - Callback when each file upload completes (optional)
   * @param {string} params.apiVersion - API version (optional)
   * @returns {Promise<Object>} Result object with success status and attachment metadata
   */
  uploadCaseFiles: async ({
    caseNumber,
    files,
    onProgress,
    onFileComplete,
    apiVersion,
  }) => {
    if (!files || files.length === 0) {
      throw new Error("No files to upload");
    }

    const validationErrors = files
      .map((file, index) => {
        const validation = AttachmentService.validateFile(file);
        return validation.valid
          ? null
          : `File ${index + 1} (${file.name}): ${validation.error}`;
      })
      .filter(Boolean);

    if (validationErrors.length > 0) {
      console.warn("File validation errors:", validationErrors);
      throw new Error("File validation failed: " + validationErrors.join(", "));
    }

    const uploadUrlsResponse = await AttachmentService.requestCaseUploadUrls({
      caseNumber,
      files: files.map((file) => ({
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
      })),
      apiVersion,
    });

    const uploadUrls = uploadUrlsResponse.data?.uploadUrls;
    if (!uploadUrls || uploadUrls.length === 0) {
      throw new Error("No upload URLs received from server");
    }

    const uploadItems = uploadUrls.map((urlData, index) => ({
      uploadUrl: urlData.uploadUrl,
      attachmentId: urlData.attachmentId,
      file: files[index],
    }));

    const uploadResults = await AttachmentService.uploadFiles({
      uploadItems,
      onProgress,
      onFileComplete,
    });

    const failedUploads = uploadResults.filter((r) => !r.success);
    if (failedUploads.length > 0) {
      console.warn(
        `${failedUploads.length} file(s) failed to upload:`,
        failedUploads,
      );
      throw new Error(
        `Failed to upload ${failedUploads.length} file(s): ${failedUploads.map((f) => f.fileName).join(", ")}`,
      );
    }

    const attachmentIds = uploadItems.map((item) => item.attachmentId);
    const uploadedCount = uploadResults.filter((r) => r.success).length;
    const attachments = uploadItems.map((item, index) => ({
      attachmentId: item.attachmentId,
      fileName: item.file.name,
      contentType: item.file.type,
      fileSize: item.file.size,
      uploadResult: uploadResults[index],
    }));

    try {
      await AttachmentService.syncCaseAttachments({
        caseNumber,
        attachmentIds,
        apiVersion,
      });

      return {
        success: true,
        uploadedCount,
        attachments,
        syncStatus: "completed",
      };
    } catch (error) {
      console.warn("Failed to sync case attachments", {
        caseNumber,
        attachmentIds,
        error,
      });

      const enrichedError =
        error instanceof Error
          ? error
          : new Error("Failed to sync case attachments");
      enrichedError.attachments = attachments;
      enrichedError.uploadedCount = uploadedCount;
      enrichedError.syncStatus = "failed";
      throw enrichedError;
    }
  },

  /**
   * Delete an attachment from a draft
   *
   * @param {Object} params - Delete parameters
   * @param {string} params.draftId - Draft ID
   * @param {string} params.attachmentId - Attachment ID to delete
   * @returns {Promise<void>}
   */
  deleteAttachment: async ({ draftId, attachmentId }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!draftId) {
        throw new Error("draftId is required");
      }

      if (!attachmentId) {
        throw new Error("attachmentId is required");
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts/${draftId}/attachments/${attachmentId}`;

      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          404: () => new Error(`Attachment not found: ${attachmentId}`),
          403: () => new Error("Forbidden: Attachment deletion not allowed"),
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }
    } catch (error) {
      console.warn("Error deleting attachment:", error);
      throw error;
    }
  },
};

/**
 * Validate upload constraints
 * @param {Array} files - Array of file metadata
 */
const validateUploadConstraints = (files) => {
  if (files.length > CONSTRAINTS.MAX_FILES_PER_REQUEST) {
    throw {
      status: 400,
      message: `Maximum ${CONSTRAINTS.MAX_FILES_PER_REQUEST} files allowed per request`,
      code: "MAX_FILES_EXCEEDED",
    };
  }

  files.forEach((file, index) => {
    if (!file.fileName || !file.contentType || file.fileSize === undefined) {
      throw {
        status: 400,
        message: `File at index ${index}: fileName, contentType, and fileSize are required`,
        code: "INVALID_FILE_METADATA",
      };
    }

    if (file.fileSize > CONSTRAINTS.MAX_FILE_SIZE) {
      throw {
        status: 400,
        message: `File "${file.fileName}" exceeds maximum size of ${CONSTRAINTS.MAX_FILE_SIZE / 1024 / 1024}MB`,
        code: "FILE_SIZE_EXCEEDED",
      };
    }

    if (!CONSTRAINTS.ALLOWED_TYPES.includes(file.contentType)) {
      const extension = `.${file.fileName.split(".").pop().toLowerCase()}`;
      if (!CONSTRAINTS.ALLOWED_EXTENSIONS.includes(extension)) {
        throw {
          status: 400,
          message: `File type "${file.contentType}" not allowed. Allowed types: ${CONSTRAINTS.ALLOWED_EXTENSIONS.join(", ")}`,
          code: "INVALID_FILE_TYPE",
        };
      }
    }
  });
};

export default AttachmentService;
