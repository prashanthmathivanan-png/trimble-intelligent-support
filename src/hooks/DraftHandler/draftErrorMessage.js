/**
 * Extracts a user-facing error message from a draft operation error.
 * Prefers structured `err.details[].message` entries, falls back to
 * `err.message`, a raw string, or the provided `fallbackMessage`.
 *
 * @param {unknown} err - The caught error value
 * @param {string} fallbackMessage - Message to return when no specific message can be extracted
 * @returns {string}
 */
export const getDraftErrorMessage = (err, fallbackMessage) => {
  const detailMessages = Array.isArray(err?.details)
    ? err.details.map((detail) => detail?.message).filter(Boolean)
    : [];

  if (detailMessages.length > 0) {
    return detailMessages.join(" ");
  }

  if (err?.message) {
    return err.message;
  }

  if (typeof err === "string") {
    return err;
  }

  return fallbackMessage;
};
