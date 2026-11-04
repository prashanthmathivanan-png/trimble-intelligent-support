import { ATTACHMENT_VALIDATION_MESSAGES } from "../../policies/attachmentPolicy";

/**
 * Builds the consolidated validation message for an upload attempt based on
 * file-level validation failures.
 *
 * @param {Array<{error: string}>} validationFailures
 * @returns {string}
 */
export const buildAttachmentValidationErrorMessage = (validationFailures = []) => {
  if (validationFailures.length === 0) {
    return "";
  }

  let hasUnsupportedTypeFailure = false;
  let hasFileSizeFailure = false;

  validationFailures.forEach(({ error }) => {
    if (error === ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE) {
      hasFileSizeFailure = true;
      return;
    }
    hasUnsupportedTypeFailure = true;
  });

  if (hasUnsupportedTypeFailure && hasFileSizeFailure) {
    return ATTACHMENT_VALIDATION_MESSAGES.CONSTRAINTS_FAILED;
  }
  if (hasUnsupportedTypeFailure) {
    return ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT;
  }
  if (hasFileSizeFailure) {
    return ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE;
  }
  return ATTACHMENT_VALIDATION_MESSAGES.CONSTRAINTS_FAILED;
};
