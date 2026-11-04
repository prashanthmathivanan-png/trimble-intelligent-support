/**
 * Menu row values are unique. `inputValue` is the serial or part written into the field.
 * @param {object|string|undefined} detail
 * @returns {string}
 */
export const resolveAutocompleteInputValue = (detail) => {
  if (detail && typeof detail === "object") {
    return detail.inputValue || detail.value || "";
  }
  return detail || "";
};
