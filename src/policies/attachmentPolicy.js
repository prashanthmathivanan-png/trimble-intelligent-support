import mime from "mime/lite";

export const ATTACHMENT_CONSTRAINTS = {
  MAX_FILE_SIZE_BYTES: 52428800,
  MAX_FILES_PER_REQUEST: 10,
};

export const DENYLIST_REVISION = "platform-denylist-v1";

export const ATTACHMENT_VALIDATION_MESSAGES = {
  UNSUPPORTED_FORMAT: "This file format is not supported",
  FILE_TOO_LARGE: "This file is too large. Please keep it under 50MB",
  CONSTRAINTS_FAILED:
    "Upload failed. One or more files exceed the 50MB limit or use an unsupported format",
};

export const BLOCKED_EXTENSIONS = [
  // Group 1 — Native executable and binary loader (16)
  ".exe",
  ".com",
  ".dll",
  ".so",
  ".dylib",
  ".bin",
  ".elf",
  ".o",
  ".a",
  ".lib",
  ".sys",
  ".drv",
  ".cpl",
  ".ocx",
  ".scr",
  ".pif",
  // Group 2 — OS installer and application package (18)
  ".msi",
  ".msp",
  ".msix",
  ".msixbundle",
  ".appx",
  ".appxbundle",
  ".apk",
  ".ipa",
  ".pkg",
  ".dmg",
  ".appimage",
  ".deb",
  ".rpm",
  ".snap",
  ".flatpak",
  ".msu",
  ".cab",
  ".app",
  // Group 3 — Script and interpreter (31)
  ".bat",
  ".cmd",
  ".ps1",
  ".psm1",
  ".psd1",
  ".ps1xml",
  ".vbs",
  ".vbe",
  ".vb",
  ".js",
  ".jse",
  ".mjs",
  ".cjs",
  ".wsh",
  ".wsf",
  ".ws",
  ".wsc",
  ".sct",
  ".hta",
  ".sh",
  ".bash",
  ".zsh",
  ".ksh",
  ".fish",
  ".command",
  ".py",
  ".rb",
  ".pl",
  ".php",
  ".cgi",
  ".reg",
  // Group 4 — Shortcut, help, and loader indirection (7)
  ".lnk",
  ".url",
  ".scf",
  ".inf",
  ".msc",
  ".application",
  ".chm",
  // Group 5 — Java and JVM executable package (3)
  ".jar",
  ".war",
  ".jnlp",
  // Group 6 — Office macro-enabled and add-in (5)
  ".docm",
  ".xlsm",
  ".xlsb",
  ".pptm",
  ".xll",
  // Group 7 — Disk and virtual machine image (7)
  ".iso",
  ".img",
  ".vhd",
  ".vhdx",
  ".vmdk",
  ".wim",
  ".ova",
];

export const BLOCKED_MIME_TYPES = [
  "application/x-msdownload",
  "application/x-dosexec",
  "application/x-executable",
  "application/vnd.microsoft.portable-executable",
  "application/x-msdos-program",
  "application/java-archive",
  "application/x-sh",
  "application/x-bat",
  "application/x-elf",
  "application/x-mach-binary",
  "application/x-object",
  "application/x-archive",
  "application/x-sharedlib",
  "application/x-msi",
  "application/x-ms-installer",
  "application/vnd.ms-appx",
  "application/vnd.ms-appxbundle",
  "application/vnd.android.package-archive",
  "application/x-apple-diskimage",
  "application/x-debian-package",
  "application/x-rpm",
  "application/x-snap",
  "application/vnd.flatpak",
  "application/vnd.ms-cab-compressed",
  "application/x-cab",
  "application/x-cmd",
  "application/x-powershell",
  "text/x-powershell",
  "text/x-shellscript",
  "application/javascript",
  "text/javascript",
  "application/x-javascript",
  "text/vbscript",
  "application/ecmascript",
  "text/ecmascript",
  "application/x-httpd-php",
  "application/x-perl",
  "application/x-ruby",
  "text/x-python",
  "application/x-ms-shortcut",
  "application/internet-shortcut",
  "application/x-java-archive",
  "application/x-java-jnlp-file",
  "application/vnd.ms-word.document.macroenabled.12",
  "application/vnd.ms-excel.sheet.macroenabled.12",
  "application/vnd.ms-excel.sheet.binary.macroenabled.12",
  "application/vnd.ms-powerpoint.presentation.macroenabled.12",
  "application/vnd.ms-excel.addin.macroenabled.12",
  "application/x-iso9660-image",
  "application/x-raw-disk-image",
  "application/x-vhd",
  "application/x-vhdx",
  "application/x-vmdk",
  "application/x-ova",
];

export const normalizeFileName = (fileName) => {
  if (!fileName) return "";
  let normalized = fileName.normalize("NFKC").trim();
  normalized = normalized.replace(/[.\s]+$/g, "");
  return normalized;
};

export const getEvaluatedExtension = (fileName) => {
  const normalized = normalizeFileName(fileName);
  const lastDot = normalized.lastIndexOf(".");
  if (lastDot === -1) return null;

  const rawExt = normalized.slice(lastDot + 1);
  if (!rawExt) return null;

  return `.${rawExt.toLowerCase()}`;
};

export const isInvalidExtensionFormat = (extensionWithDot) => {
  if (!extensionWithDot) return false;
  const segment = extensionWithDot.slice(1);
  if (!segment) return true;
  return !/[a-z]/.test(segment);
};

export const getBaseMimeType = (mimeType) => {
  if (!mimeType) return "";
  const base = mimeType.split(";")[0].trim().toLowerCase();
  return base;
};

export const resolveEffectiveMimeType = ({ fileName, contentType }) => {
  const browserMime = getBaseMimeType(contentType);
  if (browserMime) {
    return browserMime;
  }

  const extensionMime = mime.getType(fileName || "");
  if (typeof extensionMime === "string" && extensionMime.trim()) {
    return extensionMime.toLowerCase();
  }

  // Ensure backend contracts that require a type never receive an empty value.
  return "application/octet-stream";
};

const validateExtensionAndMime = (fileName, contentType) => {
  const extension = getEvaluatedExtension(fileName);
  if (extension) {
    if (isInvalidExtensionFormat(extension)) {
      return { valid: false, error: ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT };
    }
    if (BLOCKED_EXTENSIONS.includes(extension)) {
      return { valid: false, error: ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT };
    }
  }

  const mime = resolveEffectiveMimeType({ fileName, contentType });
  if (BLOCKED_MIME_TYPES.includes(mime)) {
    return { valid: false, error: ATTACHMENT_VALIDATION_MESSAGES.UNSUPPORTED_FORMAT };
  }

  return { valid: true };
};

export const validateAttachmentFile = (file) => {
  if (file.size > ATTACHMENT_CONSTRAINTS.MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE };
  }

  return validateExtensionAndMime(file.name, file.type);
};

export const validateAttachmentMetadata = ({ fileName, contentType, fileSize }) => {
  if (fileSize > ATTACHMENT_CONSTRAINTS.MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: ATTACHMENT_VALIDATION_MESSAGES.FILE_TOO_LARGE };
  }

  return validateExtensionAndMime(fileName, contentType);
};
