const trimCaseType = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Strict resolved type for explicit-clear flows. A string on
 * `rmaCaseType.resolvedCaseType` — including `""` — is authoritative and does
 * not fall back to product information.
 * @param {Object} [formData]
 * @returns {string}
 */
export const getResolvedRmaCaseType = (formData = {}) => {
  const fromCaseType = formData?.rmaCaseType?.resolvedCaseType;
  if (typeof fromCaseType === "string") {
    return fromCaseType;
  }
  return formData?.rmaProductInformation?.resolvedCaseType || "";
};

/**
 * Non-empty resolved type for rendering and condition rules. When
 * `rmaCaseType.resolvedCaseType` is blank after trim (draft hydration, DOA
 * mid-write), falls back to `rmaProductInformation.resolvedCaseType`.
 * @param {Object} [formData]
 * @returns {string}
 */
export const getEffectiveRmaCaseType = (formData = {}) => {
  const fromCaseType = trimCaseType(formData?.rmaCaseType?.resolvedCaseType);
  if (fromCaseType) return fromCaseType;
  return trimCaseType(formData?.rmaProductInformation?.resolvedCaseType);
};
