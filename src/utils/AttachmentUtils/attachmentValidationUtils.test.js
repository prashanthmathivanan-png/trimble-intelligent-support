import { describe, expect, it } from "vitest";
import { ATTACHMENT_VALIDATION_MESSAGES } from "../../policies/attachmentPolicy";
import { buildAttachmentValidationErrorMessage } from "./attachmentValidationUtils";

describe("buildAttachmentValidationErrorMessage", () => {
  it("returns empty string when no failures are provided", () => {
    expect(buildAttachmentValidationErrorMessage([])).toBe("");
  });

  it("returns unsupported format message for type-only failures", () => {
    const result = buildAttachmentValidationErrorMessage([
      { error: ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT },
    ]);
    expect(result).toBe(ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT);
  });

  it("returns too-large message for size-only failures", () => {
    const result = buildAttachmentValidationErrorMessage([
      { error: ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE },
    ]);
    expect(result).toBe(ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE);
  });

  it("returns constraints-failed message for mixed size and type failures", () => {
    const result = buildAttachmentValidationErrorMessage([
      { error: ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE },
      { error: ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT },
    ]);
    expect(result).toBe(ATTACHMENT_VALIDATION_MESSAGES.CONSTRAINTS_FAILED);
  });
});
