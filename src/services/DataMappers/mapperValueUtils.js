/**
 * Shared draft-mapper helpers (value cleanup + contact shaping).
 * Reuse across Service Parts Support and future ticket/case flows.
 */

export const removeEmptyValues = (obj) => {
  if (obj === null || obj === undefined) return undefined;
  if (typeof obj === "string") return obj.trim() || undefined;

  if (Array.isArray(obj)) {
    const filtered = obj
      .map(removeEmptyValues)
      .filter(
        (item) =>
          item !== undefined && !(typeof item === "object" && Object.keys(item).length === 0)
      );
    return filtered.length > 0 ? filtered : undefined;
  }

  if (typeof obj === "object") {
    const cleaned = Object.entries(obj).reduce((acc, [key, value]) => {
      const cleanedValue = removeEmptyValues(value);
      if (cleanedValue !== undefined) acc[key] = cleanedValue;
      return acc;
    }, {});
    return Object.keys(cleaned).length > 0 ? cleaned : undefined;
  }

  return obj;
};

export const extractEmail = (contactDetails) => {
  if (!contactDetails) return "";
  const emailMatch = String(contactDetails).match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return emailMatch?.[0] || "";
};

export const buildDistributionPartnerDetails = (serviceContact) => {
  const partnerName = serviceContact?.distributionPartner?.trim() || "";
  const partnerInfo = serviceContact?.distributionPartnerInfo?.trim() || "";
  if (partnerName && partnerInfo) {
    return `${partnerName}\n${partnerInfo}`;
  }
  return partnerName || partnerInfo || "";
};

export const buildContactDetails = (serviceContact) => {
  const contactName = serviceContact?.contact?.trim() || "";
  const contactInfo = serviceContact?.contactInfo?.trim() || "";
  if (!contactName) return contactInfo;
  if (!contactInfo) return contactName;

  const firstLine = contactInfo.split("\n")[0]?.trim() || "";
  const hasExactNameHeader = firstLine.toLowerCase() === contactName.toLowerCase();
  if (hasExactNameHeader) return contactInfo;

  return `${contactName}\n${contactInfo}`;
};

export const parseContactDetails = (rawContactDetails) => {
  const normalized = (rawContactDetails || "").trim();
  if (!normalized) {
    return { contactName: "", contactInfo: "" };
  }

  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { contactName: "", contactInfo: "" };
  }

  const firstLine = lines[0];
  const firstLineHasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(firstLine);
  if (firstLineHasEmail) {
    return { contactName: "", contactInfo: normalized };
  }

  return {
    contactName: firstLine,
    contactInfo: lines.slice(1).join("\n"),
  };
};
