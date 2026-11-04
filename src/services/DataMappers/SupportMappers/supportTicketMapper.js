/**
 * Support Ticket — Draft Data Mapper
 *
 * Translates between the UI's sectioned formData structure
 *   { basicInformation, problem, contact }
 * and the flat API payload the case-management service expects for
 * Support Ticket drafts.
 *
 * NOTE: Fields marked with a TODO comment are placeholders pending
 * confirmation of the backend API contract for Support Ticket record types.
 * Keep the mapping conservative (no invented field names) until the contract
 * is finalized.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Recursively strips `undefined`, `null`, and blank-string fields so the
 * payload stays clean regardless of what the user left empty.
 * Boolean `false` is preserved — omit fields at the call site when needed.
 */
const removeEmptyValues = (obj) => {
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

/**
 * Extracts the email address from a "email\nphone" contact-info string.
 */
const extractEmail = (contactInfo) => {
  if (!contactInfo) return "";
  return contactInfo.split("\n")[0] || "";
};

/**
 * Token-input serial numbers are stored as string[] in the UI. The drafts API
 * expects a single System.String, so join chips with ", " for the request body.
 */
const toSerialNumberString = (value) => {
  if (Array.isArray(value)) {
    const items = value.map((item) => String(item).trim()).filter(Boolean);
    return items.length > 0 ? items.join(", ") : "";
  }
  if (typeof value === "string") return value.trim();
  return "";
};

/**
 * Restores token-input chips from the API string (or an already-parsed array).
 */
const toSerialNumberArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key);

/**
 * Problem is the edited source of truth once the key is present, including "".
 * Draft reopen copies serial/part onto basicInformation, and that copy must not
 * be sent after the user clears the Problem field.
 */
const resolveProblemOrBasicValue = (problem, basicInformation, fieldName) => {
  if (hasOwn(problem, fieldName)) {
    return problem[fieldName] || "";
  }
  return basicInformation?.[fieldName] || "";
};

// ---------------------------------------------------------------------------
// formData → API request body
// ---------------------------------------------------------------------------

/**
 * Maps the Support Ticket formData (sectioned UI structure) to the flat API
 * request body expected by the case-management drafts endpoint.
 *
 * @param {Object} formData - { basicInformation, problem, contact }
 * @returns {Object} Flat, cleaned request body
 */
export const mapFormDataToDraftRequest = (formData) => {
  const basicInformation = formData?.basicInformation || {};
  const problem = formData?.problem || {};
  const contact = formData?.contact || {};

  const requestBody = {
    businessSectorLabel: basicInformation.businessSector || "",
    businessSectorValue:
      basicInformation.businessSectorValue || basicInformation.businessSector || "",
    coreApplicationLabel: basicInformation.coreApplication || "",
    coreApplicationValue:
      basicInformation.coreApplicationValue || basicInformation.coreApplication || "",

    recordTypeId: basicInformation.recordTypeId || "",

    subject: problem.subject || "",
    description: problem.description || "",

    ...(problem.isLicensingIssue === "yes" ? { isLicensingIssue: true } : {}),

    serialNumber: resolveProblemOrBasicValue(problem, basicInformation, "serialNumber"),
    partNumber: resolveProblemOrBasicValue(problem, basicInformation, "partNumber"),
    productFamilyLabel: problem.productFamilyLabel || "",
    productFamilyValue: problem.productFamilyValue || "",
    productNameLabel: problem.productNameLabel || problem.productName || "",
    productNameValue: problem.productNameValue || "",

    serialNumberOfTheGNSSReceiver: problem.serialNumberOfTheGNSSReceiver || "",
    gnssReceiverFirmwareVersion: problem.gnssReceiverFirmwareVersion || "",
    serialNumberOfTheTotalStation: problem.serialNumberOfTheTotalStation || "",
    totalStationFirmwareVersion: problem.totalStationFirmwareVersion || "",
    serialNumberOfTheDataCollector: problem.serialNumberOfTheDataCollector || "",
    siteworksVersionNumber: problem.siteworksVersionNumber || "",
    tidOrLicensedSerialNumber: problem.tidOrLicensedSerialNumber || "",
    tbcVersionNumber: problem.tbcVersionNumber || "",
    trimbleSerialNumbersForAllAffectedDevices: toSerialNumberString(
      problem.trimbleSerialNumbersForAllAffectedDevices
    ),
    sourceOfDesignOrProjectData: problem.sourceOfDesignOrProjectData || "",
    worksManagerAccountName: problem.worksManagerAccountName || "",
    shortOrganizationName: problem.shortOrganizationName || "",
    projectName: problem.projectName || "",
    machineManufacturer: problem.machineManufacturer || "",
    machineModel: problem.machineModel || "",
    machineCondition: problem.machineCondition || "",
    machineFactoryFitLevel: problem.machineFactoryFitLevel || "",
    machineSerialNumber: problem.machineSerialNumber || "",
    machineType: problem.machineType || "",
    baseRoverSetup: problem.baseRoverSetup || "",

    // ---- Contact ------------------------------------------------------
    contactName: contact.contact || "",
    contactEmail: contact.contactEmail || extractEmail(contact.contactInfo),
    contactDetails: contact.contactInfo || "",
    distributionPartnerID: contact.distributionPartnerAccountId || "",
    distributionPartnerDetails: [contact.distributionPartner, contact.distributionPartnerInfo]
      .filter(Boolean)
      .join("\n"),
    partnerCRMCase: contact.partnerReferenceNumber || "",
  };

  return removeEmptyValues(requestBody);
};

// ---------------------------------------------------------------------------
// API response → formData
// ---------------------------------------------------------------------------

/**
 * Maps a flat API draft response back to the UI's sectioned formData structure
 * { basicInformation, problem, contact } so Support Ticket components can
 * restore their state from a saved draft.
 *
 * @param {Object} draftData - Flat draft payload from the API
 * @param {Array}  attachments - Attachment metadata array from the API response
 * @returns {{ basicInformation: Object, problem: Object, contact: Object }}
 */
export const mapDraftResponseToFormData = (draftData, attachments) => {
  if (!draftData) {
    return { basicInformation: {}, problem: {}, contact: {} };
  }

  const resolvedBusinessSector =
    draftData.businessSectorLabel ||
    draftData.businessSector ||
    draftData.businessSectorValue ||
    "";
  const resolvedCoreApplication =
    draftData.coreApplicationLabel ||
    draftData.coreApplication ||
    draftData.coreApplicationValue ||
    "";

  const problemAttachments = (attachments || [])
    .filter((a) => a.meta?.section === "problem")
    .map((a) => ({
      attachmentId: a.attachmentId || "",
      fileName: a.fileName || "",
      contentType: a.contentType || "",
      syncStatus: a.syncStatus || "",
      syncError: a.syncError || null,
      meta: a.meta || {},
    }));

  return {
    basicInformation: {
      businessSector: resolvedBusinessSector,
      coreApplication: resolvedCoreApplication,
      businessSectorValue: draftData.businessSectorValue || "",
      coreApplicationValue: draftData.coreApplicationValue || "",
      recordTypeId: draftData.recordTypeId || "",
      // serialNumber / partNumber / productName live in basicInformation for
      // the TAP/Civil flow and in problem for Geospatial; we restore both from
      // the same flat field so both sections stay consistent.
      serialNumber: draftData.serialNumber,
      partNumber: draftData.partNumber,
      productName:
        draftData.productNameLabel || draftData.productName || draftData.productNameValue || "",
      productNameLabel:
        draftData.productNameLabel || draftData.productName || draftData.productNameValue || "",
      productNameValue: draftData.productNameValue || "",
      productFamilyLabel: draftData.productFamilyLabel || "",
      productFamilyValue: draftData.productFamilyValue || "",
    },

    problem: {
      subject: draftData.subject || "",
      description: draftData.description || "",
      ...(draftData.isLicensingIssue === true ? { isLicensingIssue: "yes" } : {}),
      serialNumber: draftData.serialNumber,
      partNumber: draftData.partNumber,
      productName:
        draftData.productNameLabel || draftData.productName || draftData.productNameValue || "",
      productNameLabel:
        draftData.productNameLabel || draftData.productName || draftData.productNameValue || "",
      productNameValue: draftData.productNameValue || "",
      productFamilyLabel: draftData.productFamilyLabel || "",
      productFamilyValue: draftData.productFamilyValue || "",
      serialNumberOfTheGNSSReceiver: draftData.serialNumberOfTheGNSSReceiver,
      gnssReceiverFirmwareVersion: draftData.gnssReceiverFirmwareVersion,
      serialNumberOfTheTotalStation: draftData.serialNumberOfTheTotalStation,
      totalStationFirmwareVersion: draftData.totalStationFirmwareVersion,
      serialNumberOfTheDataCollector: draftData.serialNumberOfTheDataCollector || "",
      siteworksVersionNumber: draftData.siteworksVersionNumber || "",
      tidOrLicensedSerialNumber: draftData.tidOrLicensedSerialNumber || "",
      tbcVersionNumber: draftData.tbcVersionNumber || "",
      trimbleSerialNumbersForAllAffectedDevices: toSerialNumberArray(
        draftData.trimbleSerialNumbersForAllAffectedDevices
      ),
      sourceOfDesignOrProjectData: draftData.sourceOfDesignOrProjectData || "",
      worksManagerAccountName: draftData.worksManagerAccountName || "",
      shortOrganizationName: draftData.shortOrganizationName,
      projectName: draftData.projectName,
      machineManufacturer: draftData.machineManufacturer,
      machineModel: draftData.machineModel,
      machineCondition: draftData.machineCondition || "",
      machineFactoryFitLevel: draftData.machineFactoryFitLevel,
      machineSerialNumber: draftData.machineSerialNumber,
      machineType: draftData.machineType,
      baseRoverSetup: draftData.baseRoverSetup,
      attachments: problemAttachments,
    },

    contact: {
      contact: draftData.contactName || "",
      contactInfo: draftData.contactDetails || "",
      distributionPartnerAccountId: draftData.distributionPartnerId || "",
      distributionPartner: draftData.distributionPartnerDetails
        ? draftData.distributionPartnerDetails.split("\n")[0].trim()
        : "",
      distributionPartnerInfo: draftData.distributionPartnerDetails
        ? draftData.distributionPartnerDetails.split("\n").slice(1).join("\n").trim()
        : "",
      partnerReferenceNumber:
        draftData.partnerReferenceNumber ||
        draftData.partnerCRMCase ||
        draftData.partnerCRMCaseReference ||
        "",
    },
  };
};

export default {
  mapFormDataToDraftRequest,
  mapDraftResponseToFormData,
};
