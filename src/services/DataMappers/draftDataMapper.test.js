import { describe, it, expect } from "vitest";
import {
  mapFormDataToDraftRequest,
  mapDraftResponseToFormData,
  toReturnPartBoolean,
  toReturnPartLabel,
} from "./draftDataMapper";

describe("draftDataMapper", () => {
  describe("toReturnPartBoolean", () => {
    it("maps affirmative values to true", () => {
      expect(toReturnPartBoolean("Yes")).toBe(true);
      expect(toReturnPartBoolean("yes")).toBe(true);
      expect(toReturnPartBoolean("Y")).toBe(true);
      expect(toReturnPartBoolean("true")).toBe(true);
      expect(toReturnPartBoolean(true)).toBe(true);
    });

    it("maps negative values to false", () => {
      expect(toReturnPartBoolean("No")).toBe(false);
      expect(toReturnPartBoolean("no")).toBe(false);
      expect(toReturnPartBoolean("N")).toBe(false);
      expect(toReturnPartBoolean("false")).toBe(false);
      expect(toReturnPartBoolean(false)).toBe(false);
    });

    it("preserves unset / unknown values as null", () => {
      expect(toReturnPartBoolean(null)).toBeNull();
      expect(toReturnPartBoolean(undefined)).toBeNull();
      expect(toReturnPartBoolean("")).toBeNull();
      expect(toReturnPartBoolean("N/A")).toBeNull();
      expect(toReturnPartBoolean("maybe")).toBeNull();
    });
  });

  describe("toReturnPartLabel", () => {
    it("maps booleans / known strings to Yes/No labels", () => {
      expect(toReturnPartLabel(true)).toBe("Yes");
      expect(toReturnPartLabel("Yes")).toBe("Yes");
      expect(toReturnPartLabel(false)).toBe("No");
      expect(toReturnPartLabel("No")).toBe("No");
    });

    it("maps unset / N/A values to the N/A label", () => {
      expect(toReturnPartLabel(null)).toBe("N/A");
      expect(toReturnPartLabel(undefined)).toBe("N/A");
      expect(toReturnPartLabel("N/A")).toBe("N/A");
    });
  });

  describe("mapFormDataToDraftRequest", () => {
    it("should map basic product information", () => {
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          partNumber: "PN456",
          productName: "Test Product",
          businessArea: "Construction",
          planType: "Premium",
          policyType: "Extended",
          policyNumber: "POL123",
          contractType: "Service",
          warrantyException: "None",
          registrationStatus: "Registered",
          salesOrderNumber: "SO789",
          serialNumberStatus: "Valid",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.serialNumber).toBe("SN123");
      expect(result.partNumber).toBe("PN456");
      expect(result.productName).toBe("Test Product");
      expect(result.businessArea).toBe("Construction");
      expect(result.planType).toBe("Premium");
      expect(result.policyType).toBe("Extended");
      expect(result.policyNumber).toBe("POL123");
      expect(result.typeOfContract).toBe("Service");
      expect(result.warrantyException).toBe("None");
      expect(result.registrationStatus).toBe("Registered");
      expect(result.salesOrderNumber).toBe("SO789");
      expect(result.serialNumberStatus).toBe("Valid");
    });

    it("should map problem description fields", () => {
      const formData = {
        problemDescription: {
          subject: "Test Subject",
          failureDescription: "Test Description",
          dateReceived: "2024-01-01",
          dateRepaired: "2024-01-02",
          dateDelivered: "2024-01-03",
          requestReason: "Electrical",
          repairDescription: "Replaced component",
          symptom: "Not working",
          failure: "Component failure",
          atlasCaseNumber: "ATLAS123",
          previousAtlasNumber: "PREV123",
          mtpCaseReferences: ["REF1", "REF2"],
          serviceBulletin: [{ serviceBulletinNumber: "SB123" }, { serviceBulletinNumber: "SB456" }],
          datePreviousRepair: "2023-12-01",
          technicalAnalysis: "Analysis text",
          stepsTakenToVerifyFailure: "Steps taken",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.subject).toBe("Test Subject");
      expect(result.description).toBe("Test Description");
      expect(result.dateReceived).toBe("2024-01-01");
      expect(result.dateRepaired).toBe("2024-01-02");
      expect(result.dateDelivered).toBe("2024-01-03");
      expect(result.failureCategory).toBe("Electrical");
      expect(result.repairDescription).toBe("Replaced component");
      expect(result.symptom).toBe("Not working");
      expect(result.failure).toBe("Component failure");
      expect(result.atlasCaseNumber).toBe("ATLAS123");
      expect(result.previousAtlasNumber).toBe("PREV123");
      expect(result.mtpCaseReferences).toEqual(["REF1", "REF2"]);
      expect(result.serviceBulletinExternalId).toBe("SB123");
      expect(result.otherServiceBulletinIds).toEqual(["SB456"]);
      expect(result.datePreviousRepair).toBe("2023-12-01");
      expect(result.technicalAnalysis).toBe("Analysis text");
      expect(result.stepsTakenToVerifyFailure).toBe("Steps taken");
    });

    it("should map requestReason to failureCategory in request", () => {
      const formData = {
        problemDescription: {
          requestReason: "Customer Satisfaction",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.failureCategory).toBe("Customer Satisfaction");
    });

    it("should map requestor information", () => {
      const formData = {
        requestor: {
          technicianEmail: "tech@test.com",
          technicianName: "John Doe",
          contact: "Jane Smith",
          contactInfo: "contact@test.com\n555-1234",
          distributionPartner: "Partner Co",
          distributionPartnerAccountId: "PART123",
          distributionPartnerInfo: "123 Main St\nCity, State",
          partnerReferenceNumber: "REF123",
        },
        problemDescription: {
          caseReferenceNumber: ["CASE123"],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.technicianEmail).toBe("tech@test.com");
      expect(result.technicianName).toBe("John Doe");
      expect(result.contactName).toBe("Jane Smith");
      expect(result.contactDetails).toBe("contact@test.com\n555-1234");
      expect(result.contactEmail).toBe("contact@test.com");
      expect(result.distributionPartnerDetails).toBe("Partner Co\n123 Main St\nCity, State");
      expect(result.distributionPartnerID).toBe("PART123");
      expect(result.partnerReferenceNumber).toBe("REF123");
      expect(result.partnerCRMCase).toBe("REF123");
      expect(result.caseReferenceNumber).toEqual(["CASE123"]);
    });

    it("should extract email from contactInfo", () => {
      const formData = {
        requestor: {
          contactInfo: "user@example.com\n555-1234\nAdditional info",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.contactEmail).toBe("user@example.com");
    });

    it("should remove empty contactInfo", () => {
      const formData = {
        requestor: {
          contactInfo: "",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result).not.toHaveProperty("contactDetails");
      expect(result).not.toHaveProperty("contactEmail");
    });

    it("should handle caseReferenceNumber as array from problemDescription", () => {
      const formData = {
        problemDescription: {
          caseReferenceNumber: ["REF1", "REF2"],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.caseReferenceNumber).toEqual(["REF1", "REF2"]);
    });

    it("should handle caseReferenceNumber with object refs", () => {
      const formData = {
        problemDescription: {
          caseReferenceNumber: [{ caseReference: "REF1", id: "1" }, "REF2"],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.caseReferenceNumber).toEqual(["REF1", "REF2"]);
    });

    it("should map service parts correctly", () => {
      const formData = {
        expenses: {
          accountRates: {
            reimbursementRate: 10,
            currency: "USD",
          },
          partsTable: [
            {
              partNumber: "PN1",
              partDescription: "Part 1",
              quantity: 2,
              unitPrice: 50,
              requestedTotalAmount: 100,
              partReturn: "Yes",
              partType: "Replacement",
              isPartRecentlyPurchased: true,
              isPartPickedFromBOM: false,
              apiMessage: "Price verified",
              isWarrantable: true,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.serviceParts).toHaveLength(1);
      expect(result.serviceParts[0]).toMatchObject({
        partNumber: "PN1",
        partDescription: "Part 1",
        price: 50,
        quantity: 2,
        totalPartCost: 100,
        currencyIsoCode: "USD",
        additionalReimbursement: 10,
        returnPart: true,
        missingPrice: false,
        isPartRecentlyPurchased: true,
        apiPrice: 50,
        apiMessage: "Price verified",
        partType: "Replacement",
        reqAmt: 100,
        isWarrantable: true,
      });
    });

    it("should handle part with partReturn No", () => {
      const formData = {
        expenses: {
          partsTable: [
            {
              partNumber: "PN1",
              partReturn: "No",
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.serviceParts[0].returnPart).toBe(false);
    });

    it("should omit returnPart when partReturn is N/A", () => {
      const formData = {
        expenses: {
          partsTable: [
            {
              partNumber: "PN1",
              partReturn: "N/A",
              quantity: 1,
              unitPrice: 5,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.serviceParts[0]).not.toHaveProperty("returnPart");
    });

    it("should omit returnPart when partReturn is null", () => {
      const formData = {
        expenses: {
          partsTable: [
            {
              partNumber: "PN1",
              partReturn: null,
              quantity: 1,
              unitPrice: 5,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.serviceParts[0]).not.toHaveProperty("returnPart");
    });

    it("should detect missing price", () => {
      const formData = {
        expenses: {
          partsTable: [
            {
              partNumber: "PN1",
              quantity: 1,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.serviceParts[0].missingPrice).toBe(true);
    });

    it("should map labor table to labor array", () => {
      const formData = {
        expenses: {
          accountRates: {
            labourRate: 60,
            currency: "EUR",
          },
          laborTable: [
            {
              requestedLabourHours: 5,
              actualLabourHours: 4.5,
              labourChargePerHour: 60,
              adjustedAmount: 270,
              isWarrantable: true,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.labor).toHaveLength(1);
      expect(result.labor[0]).toMatchObject({
        hours: 5,
        rate: 60,
        totalLaborCost: 300,
        requestedHours: 5,
        currencyIsoCode: "EUR",
        isWarrantable: true,
      });
    });

    it("should filter out empty labor entries", () => {
      const formData = {
        expenses: {
          laborTable: [
            {
              requestedLabourHours: 5,
            },
            {},
            {
              adjustedAmount: 100,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.labor).toHaveLength(2);
    });

    it("should map charges table to other costs", () => {
      const formData = {
        expenses: {
          accountRates: {
            currency: "USD",
          },
          chargesTable: [
            {
              expenseType: "Shipping",
              price: 15,
              quantity: 2,
              total: 30,
              uom: "box",
              isWarrantable: false,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.otherCosts).toHaveLength(1);
      expect(result.otherCosts[0]).toMatchObject({
        costCategoryType: "Shipping",
        amountPerUnit: 15,
        unitUsage: 2,
        amount: 30,
        currencyIsoCode: "USD",
        uOM: "box",
        isWarrantable: false,
      });
    });

    it("should use price as amount fallback", () => {
      const formData = {
        expenses: {
          chargesTable: [
            {
              expenseType: "Handling",
              price: 25,
              quantity: 1,
            },
          ],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.otherCosts[0].amount).toBe(25);
    });

    it("should remove empty values from result", () => {
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          partNumber: "",
        },
        problemDescription: {
          subject: "",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.serialNumber).toBe("SN123");
      expect(result).not.toHaveProperty("partNumber");
      expect(result).not.toHaveProperty("subject");
    });

    it("should sanitize dash values to empty strings", () => {
      const formData = {
        productInformation: {
          serialNumber: "-",
          partNumber: "PN123",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result).not.toHaveProperty("serialNumber");
      expect(result.partNumber).toBe("PN123");
    });

    it("should handle empty expenses object", () => {
      const formData = {
        expenses: {},
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result).not.toHaveProperty("serviceParts");
      expect(result).not.toHaveProperty("labor");
      expect(result).not.toHaveProperty("otherCosts");
    });

    it("should use mtpCaseReferences from requestor as fallback", () => {
      const formData = {
        requestor: {
          mtpCaseReferences: ["REF1", "REF2"],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.mtpCaseReferences).toEqual(["REF1", "REF2"]);
    });

    it("should prefer problemDescription mtpCaseReferences", () => {
      const formData = {
        problemDescription: {
          mtpCaseReferences: ["PROB1"],
        },
        requestor: {
          mtpCaseReferences: ["REQ1"],
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.mtpCaseReferences).toEqual(["PROB1"]);
    });

    it("should handle missing formData sections", () => {
      const result = mapFormDataToDraftRequest({});

      expect(result).toHaveProperty("isNewDefectiveServicePart", false);
      expect(result).not.toHaveProperty("serialNumber");
      expect(result).not.toHaveProperty("subject");
    });

    describe("isFieldServiceForDiscretionaryReimbursement mapping", () => {
      it("should map isFieldServiceJob 'yes' to true", () => {
        const formData = { expenses: { isFieldServiceJob: "yes" } };

        const result = mapFormDataToDraftRequest(formData);

        expect(result.isFieldServiceForDiscretionaryReimbursement).toBe(true);
      });

      it("should map isFieldServiceJob 'no' to false", () => {
        const formData = { expenses: { isFieldServiceJob: "no" } };

        const result = mapFormDataToDraftRequest(formData);

        expect(result.isFieldServiceForDiscretionaryReimbursement).toBe(false);
      });

      it("should default to false when isFieldServiceJob is absent", () => {
        const formData = { expenses: {} };

        const result = mapFormDataToDraftRequest(formData);

        expect(result.isFieldServiceForDiscretionaryReimbursement).toBe(false);
      });
    });

    it("should filter distributionPartner details correctly", () => {
      const formData = {
        requestor: {
          distributionPartner: "",
          distributionPartnerInfo: "123 Main St",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.distributionPartnerDetails).toBe("123 Main St");
    });

    it("should handle both distributionPartner and info", () => {
      const formData = {
        requestor: {
          distributionPartner: "Partner Co",
          distributionPartnerInfo: "123 Main St",
        },
      };

      const result = mapFormDataToDraftRequest(formData);

      expect(result.distributionPartnerDetails).toBe("Partner Co\n123 Main St");
    });
  });

  describe("mapDraftResponseToFormData", () => {
    it("should return empty structure when draftData is null", () => {
      const result = mapDraftResponseToFormData(null);

      expect(result).toEqual({
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      });
    });

    it("should return empty structure when draftData is undefined", () => {
      const result = mapDraftResponseToFormData(undefined);

      expect(result).toEqual({
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      });
    });

    it("should map basic product information", () => {
      const draftData = {
        serialNumber: "SN123",
        partNumber: "PN456",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.productInformation.serialNumber).toBe("SN123");
      expect(result.productInformation.partNumber).toBe("PN456");
    });

    it("should map problem description fields", () => {
      const draftData = {
        subject: "Test Subject",
        description: "Test Description",
        dateReceived: "2024-01-01",
        dateRepaired: "2024-01-02",
        dateDelivered: "2024-01-03",
        failureCategory: "Electrical",
        repairDescription: "Replaced component",
        symptom: "Not working",
        failure: "Component failure",
        atlasCaseNumber: "ATLAS123",
        previousAtlasNumber: "PREV123",
        mtpCaseReferences: ["REF1", "REF2"],
        serviceBulletinExternalId: "SB123",
        otherServiceBulletins: "SB456",
        datePreviousRepair: "2023-12-01",
        technicalAnalysis: "Analysis text",
        stepsTakenToVerifyFailure: "Steps taken",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.problemDescription.subject).toBe("Test Subject");
      expect(result.problemDescription.failureDescription).toBe("Test Description");
      expect(result.problemDescription.dateReceived).toBe("2024-01-01");
      expect(result.problemDescription.dateRepaired).toBe("2024-01-02");
      expect(result.problemDescription.dateDelivered).toBe("2024-01-03");
      expect(result.problemDescription.requestReason).toBe("Electrical");
      expect(result.problemDescription.repairDescription).toBe("Replaced component");
      expect(result.problemDescription.symptom).toBe("Not working");
      expect(result.problemDescription.failure).toBe("Component failure");
      expect(result.problemDescription.atlasCaseNumber).toBe("ATLAS123");
      expect(result.problemDescription.mtpCaseReferences).toEqual(["REF1", "REF2"]);
      expect(result.problemDescription.serviceBulletinExternalId).toBe("SB123");
      expect(result.problemDescription.otherServiceBulletins).toBe("SB456");
      expect(result.problemDescription.datePreviousRepair).toBe("2023-12-01");
      expect(result.problemDescription.technicalAnalysis).toBe("Analysis text");
      expect(result.problemDescription.stepsTakenToVerifyFailure).toBe("Steps taken");
    });

    it("should fallback requestReason to failureCategory when requestReason is missing", () => {
      const draftData = {
        failureCategory: "Electrical Failure",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.problemDescription.requestReason).toBe("Electrical Failure");
    });

    it("should prefer failureCategory over requestReason when both exist", () => {
      const draftData = {
        requestReason: "Warranty Claim",
        failureCategory: "Electrical Failure",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.problemDescription.requestReason).toBe("Electrical Failure");
    });

    it("should fallback reasonForApprovalRequest to approvalExceptionReason", () => {
      const draftData = {
        approvalExceptionReason: "Exception reason",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.problemDescription.reasonForApprovalRequest).toBe("Exception reason");
    });

    it("should prefer approvalExceptionReason over reasonForApprovalRequest", () => {
      const draftData = {
        approvalExceptionReason: "Exception reason",
        reasonForApprovalRequest: "Approval reason",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.problemDescription.reasonForApprovalRequest).toBe("Exception reason");
    });

    it("should use reasonForApprovalRequest when approvalExceptionReason is missing", () => {
      const draftData = {
        reasonForApprovalRequest: "Approval reason",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.problemDescription.reasonForApprovalRequest).toBe("Approval reason");
    });

    it("should filter attachments by section for problem description", () => {
      const draftData = {};
      const attachments = [
        {
          attachmentId: "ATT1",
          fileName: "file1.pdf",
          contentType: "application/pdf",
          syncStatus: "synced",
          meta: { section: "problemDescription" },
        },
        {
          attachmentId: "ATT2",
          fileName: "file2.pdf",
          meta: { section: "expenses" },
        },
      ];

      const result = mapDraftResponseToFormData(draftData, attachments);

      expect(result.problemDescription.attachments).toHaveLength(1);
      expect(result.problemDescription.attachments[0].attachmentId).toBe("ATT1");
    });

    it("should map requestor information", () => {
      const draftData = {
        technicianEmail: "tech@test.com",
        technicianName: "John Doe",
        contactName: "Jane Smith",
        contactDetails: "contact@test.com\n555-1234",
        distributionPartnerName: "Partner Co",
        distributionPartnerDetails: "Partner Co\n123 Main St\nCity, State",
        distributionPartnerID: "PART123",
        partnerReferenceNumber: "REF123",
        caseReferenceNumber: ["CASE1", "CASE2"],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.requestor.technicianEmail).toBe("tech@test.com");
      expect(result.requestor.technicianName).toBe("John Doe");
      expect(result.requestor.contact).toBe("Jane Smith");
      expect(result.requestor.contactInfo).toBe("contact@test.com\n555-1234");
      expect(result.requestor.distributionPartner).toBe("Partner Co");
      expect(result.requestor.distributionPartnerAccountId).toBe("PART123");
      expect(result.requestor.distributionPartnerInfo).toBe("123 Main St\nCity, State");
      expect(result.requestor.partnerReferenceNumber).toBe("REF123");
      expect(result.problemDescription.caseReferenceNumber).toEqual(["CASE1", "CASE2"]);
    });

    it("should parse distributionPartnerDetails when no distributionPartnerName", () => {
      const draftData = {
        distributionPartnerDetails: "Partner Name\n123 Main St\nCity",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.requestor.distributionPartner).toBe("Partner Name");
      expect(result.requestor.distributionPartnerInfo).toBe("123 Main St\nCity");
    });

    it("should handle empty distributionPartnerDetails", () => {
      const draftData = {
        distributionPartnerDetails: "",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.requestor.distributionPartner).toBe("");
      expect(result.requestor.distributionPartnerInfo).toBe("");
    });

    it("should map service parts to partsTable", () => {
      const draftData = {
        serviceParts: [
          {
            externalId: "EXT1",
            partNumber: "PN1",
            partDescription: "Part 1",
            quantity: 2,
            price: 50,
            reqAmt: 100,
            totalPartCost: 100,
            returnPart: true,
            partType: "Replacement",
            partLabourHours: 0,
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.partsTable).toHaveLength(1);
      expect(result.expenses.partsTable[0]).toMatchObject({
        id: "EXT1",
        partNumber: "PN1",
        partDescription: "Part 1",
        quantity: 2,
        unitPrice: 50,
        requestedTotalAmount: 100,
        totalPartCost: 100,
        partReturn: "Yes",
        partType: "Replacement",
        partLabourHours: 0,
      });
    });

    it("should use partNumber as fallback ID for parts", () => {
      const draftData = {
        serviceParts: [
          {
            partNumber: "PN1",
            price: 10,
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.partsTable[0].id).toBe("PN1");
    });

    it("should map labor object to laborTable", () => {
      const draftData = {
        labor: {
          requestedHours: 5,
          hours: 4.5,
          rate: 60,
          totalLaborCost: 270,
        },
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.laborTable).toHaveLength(1);
      expect(result.expenses.laborTable[0]).toMatchObject({
        id: "labor1",
        requestedLabourHours: "5",
        actualLabourHours: "5.00",
        labourChargePerHour: 60,
        adjustedAmount: 270,
        adjustedHours: "5.00",
      });
    });

    it("should map labor array to laborTable", () => {
      const draftData = {
        labor: [
          {
            requestedHours: 3,
            hours: 3,
            rate: 50,
            totalLaborCost: 150,
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.laborTable).toHaveLength(1);
      expect(result.expenses.laborTable[0].requestedLabourHours).toBe("3");
      expect(result.expenses.laborTable[0].actualLabourHours).toBe("3.00");
      expect(result.expenses.laborTable[0].adjustedHours).toBe("3.00");
    });

    it("should return laborTable with default values when labor is null", () => {
      const draftData = {
        labor: null,
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.laborTable).toHaveLength(1);
      expect(result.expenses.laborTable[0].id).toBe("labor1");
    });

    it("should map other costs to chargesTable", () => {
      const draftData = {
        otherCosts: [
          {
            externalId: "COST1",
            costCategoryType: "Shipping",
            amountPerUnit: 15,
            unitUsage: 2,
            amount: 30,
            uOM: "box",
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.chargesTable).toHaveLength(1);
      expect(result.expenses.chargesTable[0]).toMatchObject({
        id: "COST1",
        expenseType: "Shipping",
        price: "15",
        quantity: 2,
        uom: "box",
        total: 30,
      });
    });

    it("should generate fallback ID for charges without externalId", () => {
      const draftData = {
        otherCosts: [
          {
            costCategoryType: "Handling",
            amount: 20,
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.chargesTable[0].id).toBe("charge-Handling-20-0");
    });

    it("should map account rates from labor", () => {
      const draftData = {
        labor: {
          rate: 75,
          currencyIsoCode: "EUR",
        },
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.accountRates).toMatchObject({
        labourRate: 75,
        currency: "EUR",
      });
    });

    it("should use draftData currencyIsoCode as fallback", () => {
      const draftData = {
        currencyIsoCode: "GBP",
        labor: {
          rate: 80,
        },
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.accountRates.currency).toBe("GBP");
    });

    it("should default to empty string when no currency specified", () => {
      const draftData = {
        labor: {
          rate: 60,
        },
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.accountRates.currency).toBe("");
    });

    it("should filter expense attachments correctly", () => {
      const draftData = {};
      const attachments = [
        {
          attachmentId: "ATT1",
          fileName: "expense1.pdf",
          contentType: "application/pdf",
          syncStatus: "synced",
          meta: { section: "expenses" },
        },
        {
          attachmentId: "ATT2",
          fileName: "expense2.pdf",
          meta: { section: "expensesLabor" },
        },
        {
          attachmentId: "ATT3",
          fileName: "other.pdf",
          meta: { section: "problemDescription" },
        },
      ];

      const result = mapDraftResponseToFormData(draftData, attachments);

      expect(result.expenses.attachments).toHaveLength(2);
      expect(result.expenses.attachments[0].attachmentId).toBe("ATT1");
      expect(result.expenses.attachments[1].attachmentId).toBe("ATT2");
    });

    it("should handle attachments without meta section", () => {
      const draftData = {};
      const attachments = [
        {
          attachmentId: "ATT1",
          fileName: "file.pdf",
          meta: {},
        },
      ];

      const result = mapDraftResponseToFormData(draftData, attachments);

      expect(result.problemDescription.attachments).toHaveLength(0);
      expect(result.expenses.attachments).toHaveLength(0);
    });

    it("should handle empty attachments array", () => {
      const draftData = {};

      const result = mapDraftResponseToFormData(draftData, []);

      expect(result.problemDescription.attachments).toEqual([]);
      expect(result.expenses.attachments).toEqual([]);
    });

    it("should handle null attachments", () => {
      const draftData = {};

      const result = mapDraftResponseToFormData(draftData, null);

      expect(result.problemDescription.attachments).toEqual([]);
      expect(result.expenses.attachments).toEqual([]);
    });

    describe("isFieldServiceJob mapping", () => {
      it("should map isFieldServiceForDiscretionaryReimbursement true to 'yes'", () => {
        const draftData = { isFieldServiceForDiscretionaryReimbursement: true };

        const result = mapDraftResponseToFormData(draftData);

        expect(result.expenses.isFieldServiceJob).toBe("yes");
      });

      it("should map isFieldServiceForDiscretionaryReimbursement false to 'no'", () => {
        const draftData = { isFieldServiceForDiscretionaryReimbursement: false };

        const result = mapDraftResponseToFormData(draftData);

        expect(result.expenses.isFieldServiceJob).toBe("no");
      });

      it("should default to 'no' when isFieldServiceForDiscretionaryReimbursement is absent", () => {
        const draftData = { subject: "Test" };

        const result = mapDraftResponseToFormData(draftData);

        expect(result.expenses.isFieldServiceJob).toBe("no");
      });

      it("should default to 'no' when isFieldServiceForDiscretionaryReimbursement is null", () => {
        const draftData = { isFieldServiceForDiscretionaryReimbursement: null };

        const result = mapDraftResponseToFormData(draftData);

        expect(result.expenses.isFieldServiceJob).toBe("no");
      });
    });

    it("should handle caseReferenceNumber as string", () => {
      const draftData = {
        caseReferenceNumber: "CASE123",
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.problemDescription.caseReferenceNumber).toEqual(["CASE123"]);
    });

    it("should handle empty service parts array", () => {
      const draftData = {
        serviceParts: [],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.partsTable).toEqual([]);
    });

    it("should handle empty other costs array", () => {
      const draftData = {
        otherCosts: [],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.chargesTable).toEqual([]);
    });

    it("should handle part with returnPart false", () => {
      const draftData = {
        serviceParts: [
          {
            partNumber: "PN1",
            returnPart: false,
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.partsTable[0].partReturn).toBe("No");
    });

    it("should map returnPart null to partReturn N/A", () => {
      const draftData = {
        serviceParts: [
          {
            partNumber: "PN1",
            returnPart: null,
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.partsTable[0].partReturn).toBe("N/A");
    });

    it("should map missing returnPart to partReturn N/A", () => {
      const draftData = {
        serviceParts: [
          {
            partNumber: "PN1",
          },
        ],
      };

      const result = mapDraftResponseToFormData(draftData);

      expect(result.expenses.partsTable[0].partReturn).toBe("N/A");
    });
  });

  describe("Expired Warranty - dateReceived ownership", () => {
    describe("mapFormDataToDraftRequest", () => {
      it("should read dateReceived from productInformation when hasExpiredWarranty is true", () => {
        const formData = {
          productInformation: {
            serialNumber: "SN-123",
            partNumber: "PN-456",
            hasExpiredWarranty: true,
            dateReceived: "2026-07-15",
          },
          problemDescription: {
            requestReason: "Part Failure",
            dateReceived: "",
          },
        };

        const result = mapFormDataToDraftRequest(formData);

        expect(result.dateReceived).toBe("2026-07-15");
        expect(result).not.toHaveProperty("hasExpiredWarranty");
      });

      it("should read dateReceived from problemDescription when hasExpiredWarranty is false", () => {
        const formData = {
          productInformation: {
            serialNumber: "SN-123",
            partNumber: "PN-456",
            hasExpiredWarranty: false,
          },
          problemDescription: {
            requestReason: "Part Failure",
            dateReceived: "2026-07-10",
          },
        };

        const result = mapFormDataToDraftRequest(formData);

        expect(result.dateReceived).toBe("2026-07-10");
        expect(result).not.toHaveProperty("hasExpiredWarranty");
      });

      it("should read dateReceived from problemDescription when hasExpiredWarranty is not set", () => {
        const formData = {
          productInformation: {
            serialNumber: "SN-123",
            partNumber: "PN-456",
          },
          problemDescription: {
            requestReason: "Part Failure",
            dateReceived: "2026-07-10",
          },
        };

        const result = mapFormDataToDraftRequest(formData);

        expect(result.dateReceived).toBe("2026-07-10");
      });
    });

    describe("mapDraftResponseToFormData", () => {
      it("should populate dateReceived in productInformation when hasExpiredWarranty is true", () => {
        const draftData = {
          serialNumber: "SN-123",
          partNumber: "PN-456",
          hasExpiredWarranty: true,
          dateReceived: "2026-07-15",
        };

        const result = mapDraftResponseToFormData(draftData);

        expect(result.productInformation.hasExpiredWarranty).toBe(true);
        expect(result.productInformation.dateReceived).toBe("2026-07-15");
        expect(result.problemDescription.dateReceived).toBe("");
      });

      it("should populate dateReceived in problemDescription when hasExpiredWarranty is false", () => {
        const draftData = {
          serialNumber: "SN-123",
          partNumber: "PN-456",
          hasExpiredWarranty: false,
          dateReceived: "2026-07-10",
        };

        const result = mapDraftResponseToFormData(draftData);

        expect(result.productInformation.hasExpiredWarranty).toBeUndefined();
        expect(result.productInformation.dateReceived).toBeUndefined();
        expect(result.problemDescription.dateReceived).toBe("2026-07-10");
      });

      it("should handle backward compatibility - old drafts without hasExpiredWarranty", () => {
        const draftData = {
          serialNumber: "SN-123",
          partNumber: "PN-456",
          dateReceived: "2026-07-10",
        };

        const result = mapDraftResponseToFormData(draftData);

        expect(result.productInformation.hasExpiredWarranty).toBeUndefined();
        expect(result.problemDescription.dateReceived).toBe("2026-07-10");
      });
    });
  });
});
