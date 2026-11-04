import { describe, it, expect } from "vitest";
import { mapCaseResponseToFormData, mapCaseListItem } from "./caseDataMapper";

describe("caseDataMapper", () => {
  describe("mapCaseResponseToFormData", () => {
    it("should return empty structure when caseData is null", () => {
      const result = mapCaseResponseToFormData(null);

      expect(result).toEqual({
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      });
    });

    it("should return empty structure when caseData is undefined", () => {
      const result = mapCaseResponseToFormData(undefined);

      expect(result).toEqual({
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      });
    });

    it("should map basic case information", () => {
      const caseData = {
        caseNumber: "CASE123",
        caseType: "Dealer Warranty Claim",
        status: "Open",
        submittedAt: "2024-01-01T00:00:00Z",
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.caseNumber).toBe("CASE123");
      expect(result.caseType).toBe("Dealer Warranty Claim");
      expect(result.status).toBe("Open");
      expect(result.submittedAt).toBe("2024-01-01T00:00:00Z");
    });

    it("should map product information", () => {
      const caseData = {
        serialNumber: "SN123",
        partNumber: "PN456",
        productDescription: "Test Product",
        data: {
          productName: "Product Name",
          serialNumberStatus: "Valid",
          salesOrderNumber: "SO789",
          planType: "Premium",
          policyType: "Extended",
          policyNumber: "POL123",
          typeOfContract: "Service",
          businessArea: "Construction",
          registrationStatus: "Registered",
          repairedProductPartNumber: "RPN123",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.productInformation.serialNumber).toBe("SN123");
      expect(result.productInformation.partNumber).toBe("PN456");
      expect(result.productInformation.productDescription).toBe("Test Product");
      expect(result.productInformation.productName).toBe("Product Name");
      expect(result.productInformation.serialNumberStatus).toBe("Valid");
      expect(result.productInformation.salesOrder).toBe("SO789");
      expect(result.productInformation.salesOrderNumber).toBe("SO789");
      expect(result.productInformation.planType).toBe("Premium");
      expect(result.productInformation.policyType).toBe("Extended");
      expect(result.productInformation.policyNumber).toBe("POL123");
      expect(result.productInformation.contractType).toBe("Service");
      expect(result.productInformation.businessArea).toBe("Construction");
      expect(result.productInformation.registrationStatus).toBe("Registered");
      expect(result.productInformation.repairedProductPartNumber).toBe("RPN123");
    });

    it("should set serialized to true when serialNumber is present", () => {
      const caseData = {
        serialNumber: "SN123",
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.productInformation.serialized).toBe(true);
    });

    it("should set serialized to false when serialNumber is absent", () => {
      const caseData = {
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.productInformation.serialized).toBe(false);
    });

    it("should set serialized to false when serialNumber is empty string", () => {
      const caseData = {
        serialNumber: "",
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.productInformation.serialized).toBe(false);
    });

    it("should set serialized to false and trim serialNumber when whitespace-only", () => {
      const caseData = {
        serialNumber: "   ",
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.productInformation.serialized).toBe(false);
      expect(result.productInformation.serialNumber).toBe("");
    });

    it("should trim leading/trailing whitespace from serialNumber", () => {
      const caseData = {
        serialNumber: "  SN123  ",
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.productInformation.serialNumber).toBe("SN123");
      expect(result.productInformation.serialized).toBe(true);
    });

    it("should map problem description", () => {
      const caseData = {
        subject: "Test Subject",
        description: "Test Description",
        priority: "High",
        data: {
          dateReceived: "2024-01-01",
          dateRepaired: "2024-01-02",
          dateReturnedShipped: "2024-01-03",
          mtpRequestType: "Warranty",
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
          failureVerified: true,
          pendingDevelopment: false,
          returnToLocationText: "Return location",
          partAssistance: "Assistance needed",
          applicableFailureCategories: "Categories",
          reasonForApprovalRequest: "Approval needed",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.problemDescription.subject).toBe("Test Subject");
      expect(result.problemDescription.failureDescription).toBe("Test Description");
      expect(result.problemDescription.dateReceived).toBe("2024-01-01");
      expect(result.problemDescription.dateRepaired).toBe("2024-01-02");
      expect(result.problemDescription.dateDelivered).toBe("2024-01-03");
      expect(result.problemDescription.requestReason).toBe("Electrical");
      expect(result.problemDescription.failureCategory).toBe("Electrical");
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
      expect(result.problemDescription.failureVerified).toBe(true);
      expect(result.problemDescription.pendingDevelopment).toBe(false);
      expect(result.problemDescription.priority).toBe("High");
      expect(result.problemDescription.reasonForApprovalRequest).toBe("Approval needed");
    });

    it("should map requestor information", () => {
      const caseData = {
        contactEmail: "contact@test.com",
        data: {
          technicianEmail: "tech@test.com",
          technicianName: "John Doe",
          contactName: "Jane Smith",
          contactExternalId: "CONT123",
          distributionPartnerName: "Partner Co",
          distributionPartnerId: "PART123",
          distributionPartnerAddress: "123 Main St",
          partnerCRMCase: "CRM123",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.requestor.technicianEmail).toBe("tech@test.com");
      expect(result.requestor.technicianName).toBe("John Doe");
      expect(result.requestor.contact).toBe("Jane Smith");
      expect(result.requestor.contactEmail).toBe("contact@test.com");
      expect(result.requestor.contactInfo).toBe("contact@test.com");
      expect(result.requestor.contactExternalId).toBe("CONT123");
      expect(result.requestor.distributionPartner).toBe("Partner Co");
      expect(result.requestor.distributionPartnerAccountId).toBe("PART123");
      expect(result.requestor.distributionPartnerInfo).toBe("123 Main St");
      expect(result.requestor.partnerReferenceNumber).toBe("CRM123");
    });

    it("should map distributionPartnerAccountId from distributionPartnerID casing", () => {
      const caseData = {
        data: {
          distributionPartnerID: "300000006314776",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.requestor.distributionPartnerAccountId).toBe("300000006314776");
    });

    it("should prefer distributionPartnerID over distributionPartnerId when both are present", () => {
      const caseData = {
        data: {
          distributionPartnerID: "ID-UPPER",
          distributionPartnerId: "id-lower",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.requestor.distributionPartnerAccountId).toBe("ID-UPPER");
    });

    it("should map service parts to partsTable", () => {
      const caseData = {
        data: {
          serviceParts: [
            {
              externalId: "EXT1",
              partNumber: "PN1",
              partDescription: "Part 1",
              quantity: 2,
              price: 10.5,
              totalPartCost: 21,
              returnPart: true,
              partType: "Replacement",
              warranty: true,
              partLaborHour: 2,
              additionalReimbursement: 10,
              additionalReimbursementAmount: 2.1,
              missingPrice: false,
              isPartRecentlyPurchased: true,
              isPartPickedFromBOM: false,
              apiPrice: 10.5,
              apiMsg: "Price verified",
              isWarrantable: true,
            },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.partsTable).toHaveLength(1);
      expect(result.expenses.partsTable[0]).toMatchObject({
        id: "EXT1",
        partNumber: "PN1",
        partDescription: "Part 1",
        quantity: 2,
        unitPrice: 10.5,
        totalPartCost: 21,
        partReturn: "Yes",
        partType: "Replacement",
        warranty: true,
        partLabourHours: 2,
        additionalReimbursement: 10,
        additionalReimbursementAmount: 2.1,
        missingPrice: false,
        isPartRecentlyPurchased: true,
        isPartPickedFromBom: false,
        apiPrice: 10.5,
        apiMsg: "Price verified",
        isWarrantable: true,
        customExpensesTitle: "Expense Details",
      });
    });

    it("should map labor data when labor is an object", () => {
      const caseData = {
        data: {
          labor: {
            requestedHours: 5,
            hours: 4.5,
            rate: 50,
            adjustedHours: 4.5,
            totalLaborCost: 225,
            warranty: true,
            isWarrantable: true,
          },
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.laborTable).toHaveLength(1);
      expect(result.expenses.laborTable[0]).toMatchObject({
        id: "labor1",
        requestedLabourHours: "5",
        actualLabourHours: "5.00",
        labourChargePerHour: 50,
        adjustedHours: "4.50",
        adjustedAmount: "225",
        warranty: true,
        isWarrantable: true,
      });
    });

    it("should map labor data when labor is an array", () => {
      const caseData = {
        data: {
          labor: [
            {
              hours: 3,
              rate: 60,
              totalLaborCost: 180,
              warranty: false,
              isWarrantable: false,
            },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.laborTable).toHaveLength(1);
      expect(result.expenses.laborTable[0]).toMatchObject({
        actualLabourHours: 0,
        labourChargePerHour: 60,
        adjustedHours: "3.00",
        adjustedAmount: "180",
      });
    });

    it("should return laborTable with default values when labor is null", () => {
      const caseData = {
        data: {
          labor: null,
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.laborTable).toHaveLength(1);
      expect(result.expenses.laborTable[0].id).toBe("labor1");
    });

    it("should map other costs to chargesTable", () => {
      const caseData = {
        data: {
          otherCosts: [
            {
              externalId: "COST1",
              costCategoryType: "Shipping",
              amountPerUnit: "15.50",
              unitUsage: 2,
              uOM: "box",
              amount: 31,
              warranty: true,
              isWarrantable: true,
            },
            {
              costCategoryType: "Handling",
              amount: 10,
              unitsUsage: 1,
            },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.chargesTable).toHaveLength(2);
      expect(result.expenses.chargesTable[0]).toMatchObject({
        id: "COST1",
        expenseType: "Shipping",
        price: "15.50",
        quantity: 2,
        uom: "box",
        total: 31,
        warranty: true,
        isWarrantable: true,
      });
      expect(result.expenses.chargesTable[1].expenseType).toBe("Handling");
      expect(result.expenses.chargesTable[1].quantity).toBe(1);
    });

    it("should calculate account rates correctly", () => {
      const caseData = {
        currencyIsoCode: "EUR",
        data: {
          labor: {
            rate: 75,
          },
          serviceParts: [
            {
              partNumber: "PN1",
              quantity: 1,
              price: 100,
              additionalReimbursement: 15,
            },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.accountRates).toMatchObject({
        labourRate: 75,
        currency: "EUR",
        reimbursementRate: 15,
      });
    });

    it("should map attachments correctly", () => {
      const caseData = {
        attachments: [
          {
            attachmentId: "ATT1",
            fileName: "file1.pdf",
            contentType: "application/pdf",
            syncStatus: "synced",
            syncError: null,
            meta: { size: 1024 },
          },
        ],
        totalAttachments: 1,
        meta: { version: "1.0" },
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.attachments).toHaveLength(1);
      expect(result.attachments[0]).toMatchObject({
        attachmentId: "ATT1",
        fileName: "file1.pdf",
        contentType: "application/pdf",
        syncStatus: "synced",
        syncError: null,
        meta: { size: 1024 },
      });
      expect(result.totalAttachments).toBe(1);
      expect(result.meta).toEqual({ version: "1.0" });
    });

    it("should calculate resolution totals with currency formatting", () => {
      const caseData = {
        currencyIsoCode: "USD",
        data: {
          serviceParts: [
            {
              partNumber: "PN1",
              quantity: 2,
              price: 50,
              additionalReimbursement: 0,
            },
          ],
          labor: {
            hours: 3,
            rate: 60,
            totalLaborCost: 180,
          },
          otherCosts: [
            {
              costCategoryType: "Shipping",
              amount: 20,
            },
          ],
          approvedDate: "2024-01-15",
          closedDate: "2024-01-20",
          oracleReferenceNumber: "ORA123",
          transactionDate: "2024-01-20",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.resolution.totalParts).toContain("$100.00");
      expect(result.resolution.totalLabor).toContain("$180.00");
      expect(result.resolution.totalOtherCosts).toContain("$20.00");
      expect(result.resolution.totalAmount).toContain("$300.00");
      expect(result.resolution.additionalComments).toContain("ORA123");
    });

    it("should calculate parts total with reimbursement", () => {
      const caseData = {
        currencyIsoCode: "USD",
        data: {
          serviceParts: [
            {
              partNumber: "PN1",
              quantity: 1,
              price: 100,
              additionalReimbursement: 20,
            },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.resolution.totalParts).toContain("$120.00");
    });

    it("should handle missing dates in resolution", () => {
      const caseData = {
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.resolution.dateApprovedAndClosed).toBe("N/A - N/A");
    });

    it("should handle missing resolution comment", () => {
      const caseData = {
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.resolution.additionalComments).toBe("-");
    });

    it("should handle empty service parts array", () => {
      const caseData = {
        data: {
          serviceParts: [],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.partsTable).toEqual([]);
      expect(result.expenses.accountRates.reimbursementRate).toBe(0);
    });

    it("should handle empty other costs array", () => {
      const caseData = {
        data: {
          otherCosts: [],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.chargesTable).toEqual([]);
    });

    it("should generate fallback IDs for parts without externalId", () => {
      const caseData = {
        data: {
          serviceParts: [
            {
              partNumber: "PN1",
              quantity: 1,
              price: 10,
            },
            {
              quantity: 1,
              price: 20,
            },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.partsTable[0].id).toBe("PN1");
      expect(result.expenses.partsTable[1].id).toBe("part-1");
    });

    it("should generate fallback IDs for charges without externalId", () => {
      const caseData = {
        data: {
          otherCosts: [
            {
              costCategoryType: "Shipping",
              amount: 15,
            },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.chargesTable[0].id).toBe("charge-Shipping-15-0");
    });

    it("should handle part return flag correctly", () => {
      const caseData = {
        data: {
          serviceParts: [
            { partNumber: "PN1", returnPart: true },
            { partNumber: "PN2", returnPart: false },
            { partNumber: "PN3" },
            { partNumber: "PN4", returnPart: null },
          ],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.expenses.partsTable[0].partReturn).toBe("Yes");
      expect(result.expenses.partsTable[1].partReturn).toBe("No");
      expect(result.expenses.partsTable[2].partReturn).toBe("N/A");
      expect(result.expenses.partsTable[3].partReturn).toBe("N/A");
    });

    it("should map mtpCaseReferences array to problemDescription.caseReferenceNumber", () => {
      const caseData = {
        data: {
          mtpCaseReferences: ["REF1", "REF2", "REF3"],
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.problemDescription.caseReferenceNumber).toEqual(["REF1", "REF2", "REF3"]);
    });

    it("should fallback to caseReferenceNumber when mtpCaseReferences is not an array", () => {
      const caseData = {
        data: {
          mtpCaseReferences: "REF1",
          caseReferenceNumber: "CASE123",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.problemDescription.caseReferenceNumber).toEqual(["CASE123"]);
    });

    it("should return empty array when no caseReferenceNumber or mtpCaseReferences", () => {
      const caseData = {
        data: {},
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.problemDescription.caseReferenceNumber).toEqual([]);
    });

    it("should use partnerCRMCaseReference as fallback", () => {
      const caseData = {
        data: {
          partnerCRMCaseReference: "FALLBACK123",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.requestor.partnerReferenceNumber).toBe("FALLBACK123");
    });

    it("should handle invalid date formats", () => {
      const caseData = {
        data: {
          dateReceived: "invalid-date",
          dateRepaired: null,
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.problemDescription.dateReceived).toBe("");
      expect(result.problemDescription.dateRepaired).toBe("");
    });

    it("should format dates in dd month yyyy format for resolution", () => {
      const caseData = {
        data: {
          approvedDate: "2024-03-15",
          closedDate: "2024-03-20",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.resolution.dateApprovedAndClosed).toContain("15 March 2024");
      expect(result.resolution.dateApprovedAndClosed).toContain("20 March 2024");
    });

    it("should use status from data if not in root", () => {
      const caseData = {
        data: {
          status: "Closed",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.status).toBe("Closed");
    });

    it("should prefer root status over data status", () => {
      const caseData = {
        status: "Open",
        data: {
          status: "Closed",
        },
      };

      const result = mapCaseResponseToFormData(caseData);

      expect(result.status).toBe("Open");
    });
  });

  describe("mapCaseListItem", () => {
    it("should return empty object when caseItem is null", () => {
      const result = mapCaseListItem(null);

      expect(result).toEqual({});
    });

    it("should return empty object when caseItem is undefined", () => {
      const result = mapCaseListItem(undefined);

      expect(result).toEqual({});
    });

    it("should map case list item correctly", () => {
      const caseItem = {
        caseNumber: "CASE123",
        caseType: "Dealer Warranty Claim",
        status: "Open",
        externalCaseStatus: "In Progress",
        productDescription: "Test Product",
        submittedAt: "2024-01-01T00:00:00Z",
        data: {
          serialNumber: "SN123",
          partNumber: "PN456",
          subject: "Test Subject",
        },
      };

      const result = mapCaseListItem(caseItem);

      expect(result).toEqual({
        caseNumber: "CASE123",
        caseType: "Dealer Warranty Claim",
        status: "Open",
        externalCaseStatus: "In Progress",
        productDescription: "Test Product",
        submittedAt: "2024-01-01T00:00:00Z",
        serialNumber: "SN123",
        partNumber: "PN456",
        subject: "Test Subject",
      });
    });

    it("should handle missing data object", () => {
      const caseItem = {
        caseNumber: "CASE123",
        caseType: "Dealer Warranty Claim",
      };

      const result = mapCaseListItem(caseItem);

      expect(result.serialNumber).toBe("");
      expect(result.partNumber).toBe("");
      expect(result.subject).toBe("");
    });

    it("should handle missing optional fields", () => {
      const caseItem = {
        caseNumber: "CASE123",
      };

      const result = mapCaseListItem(caseItem);

      expect(result.caseNumber).toBe("CASE123");
      expect(result.caseType).toBe("");
      expect(result.status).toBe("");
      expect(result.externalCaseStatus).toBe("");
      expect(result.productDescription).toBe("");
      expect(result.submittedAt).toBe("");
    });
  });
});
