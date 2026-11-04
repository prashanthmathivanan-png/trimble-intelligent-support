import { describe, it, expect } from "vitest";
import { mapFormDataToDraftRequest, mapDraftResponseToFormData } from "./supportTicketMapper";

// ---------------------------------------------------------------------------
// mapFormDataToDraftRequest
// ---------------------------------------------------------------------------
describe("mapFormDataToDraftRequest", () => {
  const minimalFormData = {
    basicInformation: { businessSector: "Geospatial", coreApplication: "Survey" },
    problem: { subject: "GPS drift", description: "Losing fix after 5 minutes" },
    contact: {
      contact: "Jane Doe",
      contactInfo: "jane@example.com\n+1 555 1234",
      distributionPartnerAccountId: "ACC-99",
      distributionPartner: "Geo Supplies Ltd",
      distributionPartnerInfo: "123 Main St",
    },
  };

  it("maps classification fields from basicInformation", () => {
    const result = mapFormDataToDraftRequest(minimalFormData);
    expect(result.businessSectorLabel).toBe("Geospatial");
    expect(result.businessSectorValue).toBe("Geospatial");
    expect(result.coreApplicationLabel).toBe("Survey");
    expect(result.coreApplicationValue).toBe("Survey");
  });

  it("maps value codes and recordTypeId from basicInformation", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      basicInformation: {
        ...minimalFormData.basicInformation,
        businessSectorValue: "GEO",
        coreApplicationValue: "SURVEY",
        recordTypeId: "rt-survey",
      },
    });
    expect(result.businessSectorValue).toBe("GEO");
    expect(result.coreApplicationValue).toBe("SURVEY");
    expect(result.recordTypeId).toBe("rt-survey");
  });

  it("maps subject and description from problem", () => {
    const result = mapFormDataToDraftRequest(minimalFormData);
    expect(result.subject).toBe("GPS drift");
    expect(result.description).toBe("Losing fix after 5 minutes");
  });

  it("maps product name label/value fields from problem", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      problem: {
        ...minimalFormData.problem,
        productNameLabel: "R12",
        productNameValue: "R12",
        productFamilyLabel: "GNSS",
        productFamilyValue: "GNSS",
      },
    });
    expect(result.productNameLabel).toBe("R12");
    expect(result.productNameValue).toBe("R12");
    expect(result.productFamilyLabel).toBe("GNSS");
    expect(result.productFamilyValue).toBe("GNSS");
    expect(result.productName).toBeUndefined();
  });

  it("extracts contactEmail from first line of contactInfo", () => {
    const result = mapFormDataToDraftRequest(minimalFormData);
    expect(result.contactEmail).toBe("jane@example.com");
  });

  it("builds distributionPartnerDetails from partner name + info", () => {
    const result = mapFormDataToDraftRequest(minimalFormData);
    expect(result.distributionPartnerDetails).toBe("Geo Supplies Ltd\n123 Main St");
  });

  it("maps distributionPartnerID", () => {
    const result = mapFormDataToDraftRequest(minimalFormData);
    expect(result.distributionPartnerID).toBe("ACC-99");
  });

  it("maps partnerReferenceNumber to partnerCRMCase", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      contact: { ...minimalFormData.contact, partnerReferenceNumber: "REF-99" },
    });
    expect(result.partnerCRMCase).toBe("REF-99");
  });

  it("omits partnerCRMCase when partner reference is blank", () => {
    const result = mapFormDataToDraftRequest(minimalFormData);
    expect(result.partnerCRMCase).toBeUndefined();
  });

  it("converts isLicensingIssue 'yes' to boolean true", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      problem: { ...minimalFormData.problem, isLicensingIssue: "yes" },
    });
    expect(result.isLicensingIssue).toBe(true);
  });

  it("omits isLicensingIssue when it is not 'yes'", () => {
    const omittedByDefault = mapFormDataToDraftRequest(minimalFormData);
    expect(omittedByDefault.isLicensingIssue).toBeUndefined();

    const omittedWhenNo = mapFormDataToDraftRequest({
      ...minimalFormData,
      problem: { ...minimalFormData.problem, isLicensingIssue: "no" },
    });
    expect(omittedWhenNo.isLicensingIssue).toBeUndefined();
  });

  it("problem serialNumber takes precedence over basicInformation serialNumber", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      basicInformation: { ...minimalFormData.basicInformation, serialNumber: "BI-SN" },
      problem: { ...minimalFormData.problem, serialNumber: "PROB-SN" },
    });
    expect(result.serialNumber).toBe("PROB-SN");
  });

  it("omits serialNumber when problem clears it even if basicInformation still has the draft value", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      basicInformation: { ...minimalFormData.basicInformation, serialNumber: "STALE-SN" },
      problem: { ...minimalFormData.problem, serialNumber: "" },
    });
    expect(result.serialNumber).toBeUndefined();
  });

  it("uses basicInformation serialNumber when problem does not own the field", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      basicInformation: { ...minimalFormData.basicInformation, serialNumber: "BI-SN" },
    });
    expect(result.serialNumber).toBe("BI-SN");
  });

  it("omits partNumber when problem clears it even if basicInformation still has the draft value", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      basicInformation: { ...minimalFormData.basicInformation, partNumber: "STALE-PN" },
      problem: { ...minimalFormData.problem, partNumber: "" },
    });
    expect(result.partNumber).toBeUndefined();
  });

  it("returns undefined when every mapped field is blank", () => {
    const result = mapFormDataToDraftRequest({ basicInformation: {}, problem: {}, contact: {} });
    expect(result).toBeUndefined();
  });

  it("handles undefined / null formData gracefully", () => {
    expect(() => mapFormDataToDraftRequest(null)).not.toThrow();
    expect(() => mapFormDataToDraftRequest(undefined)).not.toThrow();
  });

  it("serializes token-input serial numbers to a comma-separated string", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      problem: {
        ...minimalFormData.problem,
        trimbleSerialNumbersForAllAffectedDevices: [" SN-1 ", "SN-2"],
      },
    });
    expect(result.trimbleSerialNumbersForAllAffectedDevices).toBe("SN-1, SN-2");
  });

  it("omits trimbleSerialNumbersForAllAffectedDevices when the token list is empty", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      problem: { ...minimalFormData.problem, trimbleSerialNumbersForAllAffectedDevices: [] },
    });
    expect(result.trimbleSerialNumbersForAllAffectedDevices).toBeUndefined();
  });

  it("passes through an already-string serial-number value", () => {
    const result = mapFormDataToDraftRequest({
      ...minimalFormData,
      problem: {
        ...minimalFormData.problem,
        trimbleSerialNumbersForAllAffectedDevices: "SN-9, SN-10",
      },
    });
    expect(result.trimbleSerialNumbersForAllAffectedDevices).toBe("SN-9, SN-10");
  });
});

// ---------------------------------------------------------------------------
// mapDraftResponseToFormData
// ---------------------------------------------------------------------------
describe("mapDraftResponseToFormData", () => {
  const flatDraft = {
    businessSectorLabel: "Geospatial",
    businessSectorValue: "Geospatial",
    coreApplicationLabel: "Survey",
    coreApplicationValue: "Survey",
    subject: "GPS drift",
    description: "Losing fix",
    isLicensingIssue: false,
    serialNumber: "SN-1",
    partNumber: "PN-1",
    productNameLabel: "Trimble R12i",
    productNameValue: "R12I",
    productFamilyLabel: "GNSS",
    productFamilyValue: "GNSS",
    contactName: "Jane Doe",
    contactDetails: "jane@example.com\n+1 555 1234",
    distributionPartnerId: "ACC-99",
    distributionPartnerDetails: "Geo Supplies Ltd\n123 Main St",
  };

  it("maps basicInformation fields", () => {
    const { basicInformation } = mapDraftResponseToFormData(flatDraft, []);
    expect(basicInformation.businessSector).toBe("Geospatial");
    expect(basicInformation.coreApplication).toBe("Survey");
    expect(basicInformation.businessSectorValue).toBe("Geospatial");
    expect(basicInformation.coreApplicationValue).toBe("Survey");
    expect(basicInformation.recordTypeId).toBe("");
    expect(basicInformation.serialNumber).toBe("SN-1");
  });

  it("falls back to legacy businessSector/coreApplication labels only", () => {
    const { basicInformation } = mapDraftResponseToFormData(
      {
        ...flatDraft,
        businessSectorLabel: undefined,
        businessSectorValue: undefined,
        coreApplicationLabel: undefined,
        coreApplicationValue: undefined,
        businessSector: "Construction",
        coreApplication: "Siteworks",
      },
      []
    );

    expect(basicInformation.businessSector).toBe("Construction");
    expect(basicInformation.coreApplication).toBe("Siteworks");
    expect(basicInformation.businessSectorValue).toBe("");
    expect(basicInformation.coreApplicationValue).toBe("");
  });

  it("maps problem fields", () => {
    const { problem } = mapDraftResponseToFormData(flatDraft, []);
    expect(problem.subject).toBe("GPS drift");
    expect(problem.description).toBe("Losing fix");
    expect(problem.serialNumber).toBe("SN-1");
    expect(problem.partNumber).toBe("PN-1");
    expect(problem.productName).toBe("Trimble R12i");
    expect(problem.productNameLabel).toBe("Trimble R12i");
    expect(problem.productNameValue).toBe("R12I");
    expect(problem.productFamilyLabel).toBe("GNSS");
    expect(problem.productFamilyValue).toBe("GNSS");
  });

  it("omits isLicensingIssue when draft value is not true", () => {
    const { problem } = mapDraftResponseToFormData(flatDraft, []);
    expect(problem.isLicensingIssue).toBeUndefined();
  });

  it("converts boolean true isLicensingIssue to 'yes'", () => {
    const { problem } = mapDraftResponseToFormData({ ...flatDraft, isLicensingIssue: true }, []);
    expect(problem.isLicensingIssue).toBe("yes");
  });

  it("maps contact fields including distributionPartner split", () => {
    const { contact } = mapDraftResponseToFormData(flatDraft, []);
    expect(contact.contact).toBe("Jane Doe");
    expect(contact.contactInfo).toBe("jane@example.com\n+1 555 1234");
    expect(contact.distributionPartnerAccountId).toBe("ACC-99");
    expect(contact.distributionPartner).toBe("Geo Supplies Ltd");
    expect(contact.distributionPartnerInfo).toBe("123 Main St");
    expect(contact.partnerReferenceNumber).toBe("");
  });

  it("maps partnerReferenceNumber from partnerCRMCase and legacy aliases", () => {
    const fromCrmCase = mapDraftResponseToFormData(
      { ...flatDraft, partnerCRMCase: "CRM-1" },
      []
    ).contact;
    expect(fromCrmCase.partnerReferenceNumber).toBe("CRM-1");

    const fromReference = mapDraftResponseToFormData(
      { ...flatDraft, partnerReferenceNumber: "REF-2" },
      []
    ).contact;
    expect(fromReference.partnerReferenceNumber).toBe("REF-2");

    const fromLegacy = mapDraftResponseToFormData(
      { ...flatDraft, partnerCRMCaseReference: "LEG-3" },
      []
    ).contact;
    expect(fromLegacy.partnerReferenceNumber).toBe("LEG-3");
  });

  it("filters problem attachments by section metadata", () => {
    const attachments = [
      {
        attachmentId: "a1",
        fileName: "log.pdf",
        contentType: "application/pdf",
        meta: { section: "problem" },
      },
      {
        attachmentId: "a2",
        fileName: "other.pdf",
        contentType: "application/pdf",
        meta: { section: "contact" },
      },
    ];
    const { problem } = mapDraftResponseToFormData(flatDraft, attachments);
    expect(problem.attachments).toHaveLength(1);
    expect(problem.attachments[0].attachmentId).toBe("a1");
  });

  it("returns empty section objects for null draftData", () => {
    const result = mapDraftResponseToFormData(null, []);
    expect(result.basicInformation).toEqual({});
    expect(result.problem).toEqual({});
    expect(result.contact).toEqual({});
  });

  it("parses comma-separated serial numbers into token chips", () => {
    const { problem } = mapDraftResponseToFormData(
      { ...flatDraft, trimbleSerialNumbersForAllAffectedDevices: "SN-1, SN-2" },
      []
    );
    expect(problem.trimbleSerialNumbersForAllAffectedDevices).toEqual(["SN-1", "SN-2"]);
  });

  it("parses newline-separated serial numbers into token chips", () => {
    const { problem } = mapDraftResponseToFormData(
      { ...flatDraft, trimbleSerialNumbersForAllAffectedDevices: "SN-1\nSN-2" },
      []
    );
    expect(problem.trimbleSerialNumbersForAllAffectedDevices).toEqual(["SN-1", "SN-2"]);
  });

  it("keeps an already-array serial-number value for token chips", () => {
    const { problem } = mapDraftResponseToFormData(
      { ...flatDraft, trimbleSerialNumbersForAllAffectedDevices: ["SN-3", "SN-4"] },
      []
    );
    expect(problem.trimbleSerialNumbersForAllAffectedDevices).toEqual(["SN-3", "SN-4"]);
  });

  it("defaults missing serial numbers to an empty token list", () => {
    const { problem } = mapDraftResponseToFormData(flatDraft, []);
    expect(problem.trimbleSerialNumbersForAllAffectedDevices).toEqual([]);
  });
});
