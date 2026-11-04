/**
 * Shared attachment state utilities used by both ProblemDescription and ServiceProblem.
 */

/**
 * Checks if an item is an attachment metadata object (from draft/API restore).
 * @param {*} item
 * @returns {boolean}
 */
export const isAttachmentMetadata = (item) =>
  item && typeof item === "object" && "attachmentId" in item && "fileName" in item;

/**
 * Creates a file change handler that tracks deleted attachment IDs.
 * Used with FormSectionDropzone's onFileSelect callback.
 *
 * @param {Function} setFormValues - React state setter for form values
 * @returns {Function} event handler for file changes
 */
export const createAttachmentChangeHandler = (setFormValues) => {
  return (event) => {
    const { name, value } = event.target;
    const newFiles = Array.isArray(value) ? value : [];
    setFormValues((prev) => {
      const previousFiles = prev[name] || prev.files || [];
      const removedAttachments = previousFiles
        .filter((item) => isAttachmentMetadata(item))
        .filter((item) => !newFiles.some((f) => f.attachmentId === item.attachmentId));
      const deletedAttachmentIds = [
        ...(prev.deletedAttachmentIds || []),
        ...removedAttachments.map((a) => a.attachmentId),
      ];
      return { ...prev, [name]: newFiles, deletedAttachmentIds };
    });
  };
};
