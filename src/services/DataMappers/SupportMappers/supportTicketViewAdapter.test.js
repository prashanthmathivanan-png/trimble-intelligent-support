import { describe, it, expect } from "vitest";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { mapSupportTicketCaseToViewData } from "./supportTicketViewAdapter.js";

describe("supportTicketViewAdapter", () => {
  it("returns empty support sections when case data is missing", () => {
    const result = mapSupportTicketCaseToViewData(null);

    expect(result).toEqual({
      caseType: CASE_TYPES.SUPPORT_TICKET,
      basicInformation: {},
      problem: {},
      contact: {},
    });
  });

  it("maps a support case payload into support ticket sections", () => {
    const caseResponse = {
      caseNumber: "06651000",
      caseType: "Support Case",
      serialNumber: "SN-100",
      partNumber: "PN-200",
      subject: "GPS drift",
      description: "Losing fix after 5 minutes",
      contactEmail: "jane@example.com",
      externalCaseStatus: "New",
      attachments: [
        {
          attachmentId: "ATT-1",
          fileName: "log.pdf",
          contentType: "application/pdf",
          meta: { section: "problem" },
        },
      ],
      data: {
        origin: "TIS",
        businessSectorLabel: "Geospatial",
        businessSectorValue: "GEO",
        coreApplicationLabel: "Survey",
        coreApplicationValue: "SURVEY",
        recordTypeId: "rt-survey",
        isLicensingIssue: true,
        productNameLabel: "Trimble R12i",
        productNameValue: "R12I",
        productFamilyLabel: "GNSS",
        productFamilyValue: "GNSS",
        serialNumberOfTheGNSSReceiver: "GNSS-1",
        contactName: "Jane Doe",
        contactDetails: "jane@example.com\n+1 555 1234",
        distributionPartnerID: "ACC-99",
        distributionPartnerDetails: "Geo Supplies Ltd\n123 Main St",
        distributionPartnerAddress: "123 Main St, Denver, CO",
        partnerCRMCase: "PARTNER-REF-42",
        closedDate: "2026-08-12T00:00:00Z",
        resolution: "Firmware update applied",
      },
    };

    const result = mapSupportTicketCaseToViewData(caseResponse);

    expect(result.caseType).toBe(CASE_TYPES.SUPPORT_TICKET);
    expect(result.isCaseData).toBe(true);
    expect(result.isCaseTransferred).toBe(false);
    expect(result.origin).toBe("TIS");
    expect(result.accountId).toBe("ACC-99");
    expect(result.basicInformation).toMatchObject({
      businessSector: "Geospatial",
      businessSectorValue: "GEO",
      coreApplication: "Survey",
      coreApplicationValue: "SURVEY",
      recordTypeId: "rt-survey",
      serialNumber: "SN-100",
      partNumber: "PN-200",
    });
    expect(result.problem).toMatchObject({
      subject: "GPS drift",
      description: "Losing fix after 5 minutes",
      isLicensingIssue: "yes",
      serialNumber: "SN-100",
      partNumber: "PN-200",
      productName: "Trimble R12i",
      productNameLabel: "Trimble R12i",
      productNameValue: "R12I",
      productFamilyLabel: "GNSS",
      serialNumberOfTheGNSSReceiver: "GNSS-1",
    });
    expect(result.problem.files).toHaveLength(1);
    expect(result.problem.files[0].attachmentId).toBe("ATT-1");
    expect(result.contact).toMatchObject({
      contact: "Jane Doe",
      contactInfo: "jane@example.com\n+1 555 1234",
      distributionPartner: "Geo Supplies Ltd",
      distributionPartnerAccountId: "ACC-99",
      distributionPartnerInfo: "123 Main St, Denver, CO",
      partnerReferenceNumber: "PARTNER-REF-42",
    });
    expect(result.resolution.dateApprovedAndClosed).toContain("12 August 2026");
    expect(result.resolution.additionalComments).toBe("Firmware update applied");
  });

  it("keeps omitted paired fields undefined and empty paired fields as empty strings", () => {
    const result = mapSupportTicketCaseToViewData({
      caseNumber: "06651004",
      caseType: "Support Case",
      serialNumber: "SN-ONLY",
      data: {
        partNumber: "",
        machineManufacturer: "Caterpillar",
        machineModel: "",
      },
    });

    expect(result.problem.serialNumber).toBe("SN-ONLY");
    expect(result.problem.partNumber).toBe("");
    expect(result.problem.machineManufacturer).toBe("Caterpillar");
    expect(result.problem.machineModel).toBe("");
    expect(result.problem.projectName).toBeUndefined();
    expect(result.problem.shortOrganizationName).toBeUndefined();
  });

  it("parses a JSON string data payload and hydrates serial from nested data", () => {
    const caseResponse = {
      caseNumber: "06651001",
      caseType: "Support Case",
      serialNumber: "",
      subject: "Nested payload",
      data: JSON.stringify({
        serialNumber: "PAYLOAD-SN",
        partNumber: "PAYLOAD-PN",
        businessSectorLabel: "Civil Construction",
        coreApplicationLabel: "Earthworks",
      }),
    };

    const result = mapSupportTicketCaseToViewData(caseResponse);

    expect(result.caseType).toBe(CASE_TYPES.SUPPORT_TICKET);
    expect(result.basicInformation.serialNumber).toBe("PAYLOAD-SN");
    expect(result.basicInformation.businessSector).toBe("Civil Construction");
    expect(result.problem.serialNumber).toBe("PAYLOAD-SN");
    expect(result.problem.partNumber).toBe("PAYLOAD-PN");
  });

  it("falls back to all case attachments when none are tagged for the problem section", () => {
    const caseResponse = {
      caseNumber: "06651002",
      caseType: "Support Case",
      attachments: [{ attachmentId: "ATT-2", fileName: "photo.png" }],
      data: {},
    };

    const result = mapSupportTicketCaseToViewData(caseResponse);

    expect(result.attachments).toHaveLength(1);
    expect(result.problem.files).toHaveLength(1);
    expect(result.problem.files[0].attachmentId).toBe("ATT-2");
  });

  it("maps isCaseTransferred from the case root or nested data payload", () => {
    const fromRoot = mapSupportTicketCaseToViewData({
      caseNumber: "06651005",
      caseType: "Support Case",
      isCaseTransferred: true,
      data: {},
    });
    expect(fromRoot.isCaseTransferred).toBe(true);

    const fromPayload = mapSupportTicketCaseToViewData({
      caseNumber: "06651006",
      caseType: "Support Case",
      data: { isCaseTransferred: true },
    });
    expect(fromPayload.isCaseTransferred).toBe(true);
  });

  it("uses contact email when contact name is missing", () => {
    const caseResponse = {
      caseNumber: "06651003",
      caseType: "Support Case",
      contactEmail: "fallback@example.com",
      data: {},
    };

    const result = mapSupportTicketCaseToViewData(caseResponse);

    expect(result.contact.contact).toBe("fallback@example.com");
    expect(result.contact.contactInfo).toBe("fallback@example.com");
  });
});
