import { describe, it, expect } from "vitest";
import {
  ATTACHMENT_VALIDATION_MESSAGES,
  ATTACHMENT_CONSTRAINTS,
  BLOCKED_EXTENSIONS,
  BLOCKED_MIME_TYPES,
  DENYLIST_REVISION,
  getEvaluatedExtension,
  isInvalidExtensionFormat,
  getBaseMimeType,
  resolveEffectiveMimeType,
  validateAttachmentFile,
  validateAttachmentMetadata,
} from "./attachmentPolicy";

const createFile = (name, type = "", size = 1024) => {
  const file = new File(["content"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
};

describe("attachmentPolicy constants", () => {
  it("defines 87 blocked extensions", () => {
    expect(BLOCKED_EXTENSIONS).toHaveLength(87);
  });

  it("defines 54 blocked MIME types", () => {
    expect(BLOCKED_MIME_TYPES).toHaveLength(54);
  });

  it("has a denylist revision identifier", () => {
    expect(DENYLIST_REVISION).toBeTruthy();
  });
});

describe("getEvaluatedExtension", () => {
  it("parses the last dot segment and lowercases", () => {
    expect(getEvaluatedExtension("image.pdf.exe")).toBe(".exe");
    expect(getEvaluatedExtension("report.PDF")).toBe(".pdf");
    expect(getEvaluatedExtension("setup.EXE")).toBe(".exe");
  });

  it("returns null when there is no extension", () => {
    expect(getEvaluatedExtension("diagnostics")).toBeNull();
  });
});

describe("isInvalidExtensionFormat", () => {
  it("blocks numeric-only extensions", () => {
    expect(isInvalidExtensionFormat(".123")).toBe(true);
    expect(isInvalidExtensionFormat(".2024")).toBe(true);
  });

  it("blocks symbol-only extensions", () => {
    expect(isInvalidExtensionFormat(".@#$")).toBe(true);
  });

  it("allows extensions with letters", () => {
    expect(isInvalidExtensionFormat(".mp4")).toBe(false);
    expect(isInvalidExtensionFormat(".pdf")).toBe(false);
  });
});

describe("getBaseMimeType", () => {
  it("strips parameters and lowercases", () => {
    expect(getBaseMimeType("APPLICATION/X-MSDOWNLOAD; charset=binary")).toBe(
      "application/x-msdownload"
    );
  });
});

describe("resolveEffectiveMimeType", () => {
  it("uses browser-provided MIME when present", () => {
    expect(
      resolveEffectiveMimeType({
        fileName: "report.pdf",
        contentType: "application/pdf; charset=binary",
      })
    ).toBe("application/pdf");
  });

  it("falls back to extension MIME when browser MIME is missing", () => {
    expect(resolveEffectiveMimeType({ fileName: "report.pdf", contentType: "" })).toBe(
      "application/pdf"
    );
  });

  it("falls back to application/octet-stream when MIME cannot be determined", () => {
    expect(resolveEffectiveMimeType({ fileName: "filewithnoext", contentType: "" })).toBe(
      "application/octet-stream"
    );
  });
});

describe("validateAttachmentFile", () => {
  it("blocks files over 50MB", () => {
    const file = createFile(
      "large.pdf",
      "application/pdf",
      ATTACHMENT_CONSTRAINTS.MAX_FILE_SIZE_BYTES + 1
    );
    expect(validateAttachmentFile(file)).toEqual({
      valid: false,
      error: ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE,
    });
  });

  it("blocks denylisted extensions using the last dot segment", () => {
    const file = createFile("image.pdf.exe", "application/pdf");
    expect(validateAttachmentFile(file)).toEqual({
      valid: false,
      error: ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT,
    });
  });

  it("blocks uppercase denylisted extensions after lowercasing", () => {
    const file = createFile("setup.EXE", "application/octet-stream");
    expect(validateAttachmentFile(file).valid).toBe(false);
  });

  it("blocks numeric-only extensions", () => {
    expect(validateAttachmentFile(createFile("data.123")).valid).toBe(false);
    expect(validateAttachmentFile(createFile("file.@#$")).valid).toBe(false);
    expect(validateAttachmentFile(createFile("backup.2024")).valid).toBe(false);
  });

  it("allows extensions with letters that are not denylisted when MIME is present", () => {
    expect(validateAttachmentFile(createFile("video.mp4", "video/mp4")).valid).toBe(true);
    expect(validateAttachmentFile(createFile("drawing.dwg", "application/acad")).valid).toBe(true);
    expect(validateAttachmentFile(createFile("cloud.las", "application/lidar")).valid).toBe(true);
  });

  it("uses fallback MIME resolution when browser MIME type is empty", () => {
    expect(validateAttachmentFile(createFile("drawing.dwg", "")).valid).toBe(true);
    expect(validateAttachmentFile(createFile("cloud.las", "")).valid).toBe(true);
    expect(validateAttachmentFile(createFile("diagnostics", "")).valid).toBe(true);
    expect(
      validateAttachmentMetadata({
        fileName: "report.pdf",
        contentType: "",
        fileSize: 1024,
      }).valid
    ).toBe(true);
  });

  it("allows common document types", () => {
    expect(validateAttachmentFile(createFile("report.pdf", "application/pdf")).valid).toBe(true);
    expect(validateAttachmentFile(createFile("report.PDF", "application/pdf")).valid).toBe(true);
  });

  it("blocks denylisted MIME types when extension passes", () => {
    const file = createFile("data.dat", "application/x-msdownload");
    expect(validateAttachmentFile(file)).toEqual({
      valid: false,
      error: ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT,
    });
  });

  it("blocks setup.exe even when MIME appears safe", () => {
    const file = createFile("setup.exe", "application/pdf");
    expect(validateAttachmentFile(file).valid).toBe(false);
  });

  it("blocks each denylisted extension", () => {
    BLOCKED_EXTENSIONS.forEach((ext) => {
      const name = `file${ext}`;
      const result = validateAttachmentFile(createFile(name, "application/octet-stream"));
      expect(result.valid).toBe(false);
      expect(result.error).toBe(ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT);
    });
  });

  it("blocks each denylisted MIME type with a safe extension", () => {
    BLOCKED_MIME_TYPES.forEach((mime) => {
      const result = validateAttachmentFile(createFile("safe.dat", mime));
      expect(result.valid).toBe(false);
      expect(result.error).toBe(ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT);
    });
  });

  it("allows archives with non-blocked MIME types", () => {
    expect(validateAttachmentFile(createFile("bundle.zip", "application/zip")).valid).toBe(true);
    expect(
      validateAttachmentFile(createFile("bundle.7z", "application/x-7z-compressed")).valid
    ).toBe(true);
  });
});

describe("validateAttachmentMetadata", () => {
  it("uses the same extension-first then MIME validation", () => {
    expect(
      validateAttachmentMetadata({
        fileName: "image.pdf.exe",
        contentType: "application/pdf",
        fileSize: 1024,
      }).valid
    ).toBe(false);

    expect(
      validateAttachmentMetadata({
        fileName: "report.pdf",
        contentType: "application/pdf",
        fileSize: 1024,
      }).valid
    ).toBe(true);
  });
});
