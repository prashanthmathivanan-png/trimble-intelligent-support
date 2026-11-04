import { describe, it, expect } from "vitest";
import { CASE_TYPES } from "../../enums/caseTypes";
import { mapServiceSupportCaseToViewData } from "./serviceSupportViewAdapter";

describe("serviceSupportViewAdapter", () => {
  it("maps administrative assistance payload into service sections", () => {
    const caseResponse = {
      caseNumber: "06649964",
      caseType: "Service Support Case",
      serialNumber: "6034F00177",
      partNumber: "90914-60",
      subject: "Test Subject",
      description: "Test Description",
      contactEmail: "acrail@seilerinst.com",
      externalCaseStatus: "New",
      attachments: [{ attachmentId: "ATT-1", fileName: "doc.pdf" }],
      data: {
        routeType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
        stepsTakenToVerifyFailure: "Test Steps",
        caseReferenceNumber: ["C-1", "C-2"],
        closedDate: "2026-08-12T00:00:00Z",
        resolution: "Closed with partner guidance",
        distributionPartnerID: "300000023966483",
        distributionPartnerDetails: "Dealer One\nStreet 1",
        distributionPartnerAddress:
          "3433 Tree Court Industrial, St Louis, Missouri, 63122, United States",
        contactDetails: "John Doe\njohn@test.com\n1234567890",
      },
    };

    const result = mapServiceSupportCaseToViewData(
      caseResponse,
      CASE_TYPES.ADMINISTRATIVE_ASSISTANCE
    );

    expect(result.caseType).toBe(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE);
    expect(result.serviceProblem).toMatchObject({
      subject: "Test Subject",
      description: "Test Description",
      stepsToVerify: "Test Steps",
      serialNumber: "6034F00177",
      partNumber: "90914-60",
      caseReferenceNumber: ["C-1", "C-2"],
    });
    expect(result.serviceContact).toMatchObject({
      distributionPartner: "Dealer One",
      distributionPartnerInfo:
        "3433 Tree Court Industrial, St Louis, Missouri, 63122, United States",
      contact: "John Doe",
      contactInfo: "john@test.com\n1234567890",
    });
    expect(result.attachments).toHaveLength(1);
    expect(result.serviceProblem.files).toHaveLength(1);
    expect(result.accountId).toBe("300000023966483");
    expect(result.resolution.dateApprovedAndClosed).toContain("12 August 2026");
    expect(result.resolution.additionalComments).toBe("Closed with partner guidance");
  });

  it("maps repair assistance payload and hydrates repair product info", () => {
    const caseResponse = {
      caseNumber: "06649964",
      caseType: "Service Support Case",
      serialNumber: "6034F00177",
      partNumber: "90914-60",
      subject: "Repair Subject",
      description: "Repair Description",
      externalCaseStatus: "New",
      data: JSON.stringify({
        routeType: CASE_TYPES.REPAIR_ASSISTANCE,
        symptom: "Performance",
        failure: "GNSS satellite tracking",
        atlasCaseNumber: "381151",
        stepsTakenToVerifyFailure: "Checked device",
        productDescription: "FRU - Receiver Trimble R12i w/ -60 Radio",
        partDetails: {
          partName: "Receiver Trimble R12i",
          partDescription: "FRU - Receiver Trimble R12i w/ -60 Radio",
          businessArea: "Construction",
        },
        warranties: [
          {
            contractType: "Factory Warranty",
            policyType: "Factory",
            planType: "Standard",
            warrantyEndDate: "2026-12-31",
          },
        ],
      }),
    };

    const result = mapServiceSupportCaseToViewData(caseResponse, CASE_TYPES.SERVICE_SUPPORT);

    expect(result.caseType).toBe(CASE_TYPES.REPAIR_ASSISTANCE);
    expect(result.repairProblem).toMatchObject({
      subject: "Repair Subject",
      description: "Repair Description",
      symptom: "Performance",
      failure: "GNSS satellite tracking",
      atlasCase: "381151",
      stepsToVerify: "Checked device",
    });
    expect(result.repairProductInfo).toMatchObject({
      serialNumber: "6034F00177",
      serialized: true,
      partNumber: "90914-60",
      productName: "Receiver Trimble R12i",
      businessArea: "Construction",
      contractType: "Factory Warranty",
      policyType: "Factory",
      planType: "Standard",
    });
    expect(result.repairProductInfo.symptoms).toContain("Performance");
  });

  it("uses routeType from data payload to resolve service support subtype for view mapping", () => {
    const caseResponse = {
      caseNumber: "06650000",
      caseType: CASE_TYPES.SERVICE_SUPPORT,
      subject: "Route type check",
      data: {
        routeType: CASE_TYPES.REPAIR_ASSISTANCE,
      },
    };

    const result = mapServiceSupportCaseToViewData(
      caseResponse,
      CASE_TYPES.ADMINISTRATIVE_ASSISTANCE
    );

    expect(result.caseType).toBe(CASE_TYPES.REPAIR_ASSISTANCE);
    expect(result.repairProblem).toBeDefined();
    expect(result.serviceProblem).toBeUndefined();
  });

  it("hydrates repair product serialNumber from payload when top-level serial is missing", () => {
    const caseResponse = {
      caseNumber: "06650001",
      caseType: CASE_TYPES.SERVICE_SUPPORT,
      serialNumber: "",
      partNumber: "109279",
      data: {
        routeType: CASE_TYPES.REPAIR_ASSISTANCE,
        serialNumber: "PAYLOAD-SN-001",
      },
    };

    const result = mapServiceSupportCaseToViewData(caseResponse, CASE_TYPES.SERVICE_SUPPORT);

    expect(result.repairProductInfo.serialNumber).toBe("PAYLOAD-SN-001");
    expect(result.repairProductInfo.serialized).toBe(true);
    expect(result.repairProblem.serialNumber).toBe("PAYLOAD-SN-001");
  });
});
