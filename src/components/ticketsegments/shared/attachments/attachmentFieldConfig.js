/**
 * Shared attachment field configuration.
 * Both ProblemDescription and ServiceProblem compose this into their field arrays.
 *
 * @param {Object} [overrides] - optional property overrides (any extra keys are spread onto the field)
 * @returns {Object} Field definition object
 */
export const attachmentFieldConfig = (overrides = {}) => {
  const {
    section = "attachments",
    maxFiles = 10,
    maxTotalFileSizeBytes = 50 * 1024 * 1024,
    ...rest
  } = overrides;

  return {
    id: "files",
    label: "Attachments",
    type: "fileupload",
    includeStateIcon: false,
    multiple: true,
    maxTotalFileSizeBytes,
    maxFiles,
    invalidFileTypeMessage: "File type not supported!",
    successMessage: "",
    fullWidth: true,
    section,
    subText: `(You can upload up to ${maxFiles} files of 50MB each)`,
    ...rest,
  };
};
