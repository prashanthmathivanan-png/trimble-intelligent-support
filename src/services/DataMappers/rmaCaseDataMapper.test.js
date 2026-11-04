import { describe, it, expect } from "vitest";
import {
  mapRmaCaseResponseToFormData,
  mapRmaUpgradeCaseResponseToFormData,
} from "./rmaCaseDataMapper";
import { CASE_TYPES } from "../../enums/caseTypes";

describe("rmaCaseDataMapper", () => {
  describe("mapRmaCaseResponseToFormData", () => {
    it("should return empty shape when caseData is falsy", () => {
      const result = mapRmaCaseResponseToFormData(null);

      expect(result).toEqual({
        isCaseData: true,
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
        problemDescription: {},
        rmaExpenses: {},
        resolution: {},
      });
    });

    it("should map a complete Repair case into all four RMA sections plus resolution", () => {
      const caseData = {
        caseNumber: "CASE100",
        caseType: "RMA Repair",
        recordType: "RMA Repair",
        currencyIsoCode: "USD",
        externalCaseStatus: "Closed",
        serialNumber: "SN123",
        partNumber: "PN456",
        subject: "Device not working",
        description: "Device fails to power on",
        attachments: [
          { attachmentId: "att1", fileName: "photo.png", meta: { section: "rmaProblem" } },
          { attachmentId: "att2", fileName: "other.pdf", meta: { section: "other" } },
        ],
        totalAttachments: 2,
        data: {
          origin: "TIS",
          mtpCaseNumber: "MTP1",
          productName: "Total Station",
          productDescription: "Total Station Device",
          salesOrderNumber: "SO789",
          planType: "Premium",
          policyType: "Extended",
          policyNumber: "POL1",
          typeOfContract: "Standard",
          businessArea: "Survey",
          registrationStatus: "Registered",
          warrantyEndDate: "2025-01-01",
          outOfBoxFailure: false,
          requestReason: "Defective",
          serialNumberForAssociatedPart: "TPP-SN-1",
          symptom: "No power",
          failure: "Battery",
          serviceBulletinIds: ["SB1"],
          serviceBulletinOverview: "Replace battery module",
          mtpCaseReferences: ["REF1"],
          contactExternalId: "CONTACT1",
          contactEmail: "a@b.com",
          distributionPartnerName: "Partner Co",
          distributionPartnerId: "DP1",
          distributionPartnerAddress: "123 Street",
          partnerReferenceNumber: "PR1",
          approvedDate: "2024-01-10",
          closedDate: "2024-01-15",
          poNumber: "PO123",
          serviceCenter: "Center A",
          formOfPayment: "Warranty",
          totalParts: 100,
          totalOtherCosts: 25,
          totalLabor: 50,
          totalAmount: 175,
          failureCategory: "Defective",
          serviceParts: [
            {
              externalId: "part-1",
              partNumber: "PN-EXP",
              partDescription: "Replacement board",
              quantity: 1,
              price: 100,
              totalPartCost: 100,
            },
          ],
          labor: {
            requestedHours: 2,
            hours: 2,
            rate: 25,
            totalLaborCost: 50,
          },
          otherCosts: [
            {
              externalId: "charge-1",
              costCategoryType: "Freight",
              amountPerUnit: "25",
              unitUsage: 1,
              amount: 25,
            },
          ],
          returnAddressSource: "existingSite",
          selectedSiteAddressSalesforceId: "SITE1",
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.isCaseData).toBe(true);
      expect(result.caseNumber).toBe("CASE100");
      expect(result.origin).toBe("TIS");

      expect(result.rmaProductInformation).toMatchObject({
        serialNumber: "SN123",
        serialized: true,
        partNumber: "PN456",
        salesOrderNumber: "SO789",
        resolvedCaseType: "RMA Repair",
        doaReconciled: true,
      });

      expect(result.rmaCaseType).toEqual({
        selectedCaseType: "RMA Repair",
        outOfBoxFailure: false,
        resolvedCaseType: "RMA Repair",
        baseCaseType: "RMA Repair",
        doaFlipped: false,
      });

      expect(result.rmaProblem).toMatchObject({
        requestReason: "Defective",
        serialNumberForAssociatedPart: "TPP-SN-1",
        subject: "Device not working",
        failureDescription: "Device fails to power on",
        symptom: "No power",
        failure: "Battery",
        serviceBulletins: [
          {
            id: "SB1",
            serviceBulletinNumber: "SB1",
            bulletinOverview: "Replace battery module",
          },
        ],
        caseReferenceNumber: ["REF1"],
        files: [{ attachmentId: "att1", fileName: "photo.png", meta: { section: "rmaProblem" } }],
        hideAttachmentSection: true,
      });

      expect(result.rmaRequestor).toEqual({
        contact: "CONTACT1",
        contactInfo: "a@b.com",
        distributionPartner: "Partner Co",
        distributionPartnerAccountId: "DP1",
        distributionPartnerInfo: "123 Street",
        partnerReferenceNumber: "PR1",
        returnAddress: { addressId: "SITE1" },
      });

      expect(result.problemDescription).toEqual({ requestReason: "Defective" });

      expect(result.rmaExpenses).toMatchObject({
        sectionNumber: "5",
        customExpensesTitle: "Expense Details",
        partsTable: [
          expect.objectContaining({
            id: "part-1",
            partNumber: "PN-EXP",
            quantity: 1,
          }),
        ],
        laborTable: [
          expect.objectContaining({
            id: "labor-1",
            laborHours: "2.00",
            totalLaborCost: "50.00",
          }),
        ],
        totalLabor: 50,
        chargesTable: [
          expect.objectContaining({
            id: "charge-1",
            expenseType: "Freight",
            total: 25,
          }),
        ],
      });

      expect(result.resolution).toMatchObject({
        dateApprovedAndClosed: "10 January 2024 - 15 January 2024",
        poNumber: "PO123",
        serviceCenter: "Center A",
        formOfPayment: "Warranty",
        totalParts: "$100.00",
        totalOtherCosts: "$25.00",
        totalLabor: "$50.00",
        totalAmount: "$175.00",
      });

      expect(result.attachments).toHaveLength(2);
      expect(result.totalAttachments).toBe(2);
    });

    it("should map wire-format approval and request reason fields on Repair cases", () => {
      const caseData = {
        caseNumber: "CASE110",
        caseType: "RMA Repair",
        data: {
          failureCategory: "Part Failure",
          requestReason: "ignored when failureCategory is present",
          approvalExceptionReason: "Out of warranty exception",
          approverName: "Jane Approver",
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaProblem.requestReason).toBe("Part Failure");
      expect(result.rmaProblem.reasonForApprovalRequest).toBe("Out of warranty exception");
      expect(result.rmaProblem.approverName).toBe("Jane Approver");
    });

    it("should map wire-format service bulletins and partner reference fallbacks", () => {
      const caseData = {
        caseNumber: "CASE120",
        caseType: "RMA Repair",
        data: {
          serviceBulletinExternalId: "SB-100",
          serviceBulletinOverview: "Replace affected battery module",
          otherServiceBulletins: "Applies to SB-100",
          partnerCRMCase: "CRM-FALLBACK",
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaProblem.serviceBulletins).toEqual([
        {
          id: "SB-100",
          serviceBulletinNumber: "SB-100",
          bulletinOverview: "Replace affected battery module",
        },
      ]);
      expect(result.rmaProblem.bulletinDescription).toBe("Applies to SB-100");
      expect(result.rmaRequestor.partnerReferenceNumber).toBe("CRM-FALLBACK");
    });

    it("should prefer contactName over contactExternalId on load", () => {
      const caseData = {
        caseNumber: "CASE130",
        caseType: "RMA Repair",
        data: {
          contactName: "Jane Smith",
          contactExternalId: "CONTACT-LEGACY",
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaRequestor.contact).toBe("Jane Smith");
    });

    it("should map a Replace payload into resolution fields without assuming expenses", () => {
      const caseData = {
        caseNumber: "CASE200",
        caseType: "RMA Replacement",
        recordType: "RMA Replacement",
        data: {
          origin: "MTP",
          isSerialized: false,
          quantity: 4,
          orderBookedDate: "2024-02-01",
          closedDate: "2024-02-05",
          replacementSalesOrderNumber: "RSO1",
          replacementPartNumber: "RPN1",
          billingSalesOrderNumber: "BSO1",
          fulfillmentCenter: { name: "FC1" },
          returnSalesOrderNumber: "RTSO1",
          returnToLocationText: "Ship to warehouse",
          replacementOrderShippedDate: "2024-02-06",
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaProductInformation).toMatchObject({
        quantity: 4,
        isSerialized: false,
        resolvedCaseType: "RMA Replacement",
        doaReconciled: true,
      });
      expect(result.rmaProblem.quantity).toBe(4);
      expect(result.resolution).toMatchObject({
        orderBookedAndClosed: "01 February 2024 - 05 February 2024",
        replacementSalesOrder: "RSO1",
        replacementPartNumber: "RPN1",
        billingSalesOrder: "BSO1",
        fulfilmentCenter: "FC1",
        returnSalesOrder: "RTSO1",
        instructionDetails: "Ship to warehouse",
        replacementOrderShippedDate: "2024-02-06",
      });
      // Expense totals still default to 0.00 even though Replace doesn't display them.
      expect(result.resolution.totalParts).toBe("0.00");
      expect(result.resolution.totalAmount).toBe("0.00");
    });

    it("should format fulfillmentCenter name and address into a multiline display string", () => {
      const caseData = {
        caseNumber: "CASE210",
        caseType: "RMA Replacement",
        data: {
          fulfillmentCenter: {
            name: "Trimble Reverse Logistics (ARFC)",
            address: "123 Warehouse Rd<br>Denver, CO 80202",
          },
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.resolution.fulfilmentCenter).toBe(
        "Trimble Reverse Logistics (ARFC)\n123 Warehouse Rd\nDenver, CO 80202"
      );
    });

    it("should strip HTML from fulfillmentCenter address and convert br variants to newlines", () => {
      const caseData = {
        caseNumber: "CASE211",
        caseType: "RMA Replacement",
        data: {
          fulfillmentCenter: {
            name: "ARFC",
            address: "<b>Building A</b><br/>Suite 4<br />City, ST 00000",
          },
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.resolution.fulfilmentCenter).toBe("ARFC\nBuilding A\nSuite 4\nCity, ST 00000");
    });

    it("should map fulfillmentCenter with only a name or only an address", () => {
      const nameOnly = mapRmaCaseResponseToFormData({
        caseNumber: "CASE212",
        caseType: "RMA Replacement",
        data: { fulfillmentCenter: { name: "ARFC" } },
      });
      const addressOnly = mapRmaCaseResponseToFormData({
        caseNumber: "CASE213",
        caseType: "RMA Replacement",
        data: { fulfillmentCenter: { address: "123 Warehouse Rd" } },
      });

      expect(nameOnly.resolution.fulfilmentCenter).toBe("ARFC");
      expect(addressOnly.resolution.fulfilmentCenter).toBe("123 Warehouse Rd");
    });

    it("should default fulfilmentCenter to '-' when fulfillmentCenter is missing, invalid, or empty", () => {
      const missing = mapRmaCaseResponseToFormData({
        caseNumber: "CASE214",
        caseType: "RMA Replacement",
        data: {},
      });
      const notAnObject = mapRmaCaseResponseToFormData({
        caseNumber: "CASE215",
        caseType: "RMA Replacement",
        data: { fulfillmentCenter: "FC1" },
      });
      const emptyObject = mapRmaCaseResponseToFormData({
        caseNumber: "CASE216",
        caseType: "RMA Replacement",
        data: { fulfillmentCenter: {} },
      });
      const emptyFields = mapRmaCaseResponseToFormData({
        caseNumber: "CASE217",
        caseType: "RMA Replacement",
        data: { fulfillmentCenter: { name: "", address: "" } },
      });
      const nullValue = mapRmaCaseResponseToFormData({
        caseNumber: "CASE218",
        caseType: "RMA Replacement",
        data: { fulfillmentCenter: null },
      });

      expect(missing.resolution.fulfilmentCenter).toBe("-");
      expect(notAnObject.resolution.fulfilmentCenter).toBe("-");
      expect(emptyObject.resolution.fulfilmentCenter).toBe("-");
      expect(emptyFields.resolution.fulfilmentCenter).toBe("-");
      expect(nullValue.resolution.fulfilmentCenter).toBe("-");
    });

    it("should format serviceCenter object into a multiline display string", () => {
      const caseData = {
        caseNumber: "CASE310",
        caseType: "RMA Repair",
        data: {
          serviceCenter: {
            city: "tect city",
            name: "Test",
            state: "state",
            postalCode: "postal code",
            countryName: "country",
            addressLine1: "Test shipping street",
            serviceCenterId: "Test Account for RMA",
          },
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.resolution.serviceCenter).toBe(
        "Test\nTest shipping street\ntect city, state\ncountry, postal code"
      );
    });

    it("should default expense totals to 0.00 when amounts are missing", () => {
      const caseData = {
        caseNumber: "CASE300",
        caseType: "RMA Repair",
        data: {},
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.resolution.totalParts).toBe("0.00");
      expect(result.resolution.totalOtherCosts).toBe("0.00");
      expect(result.resolution.totalLabor).toBe("0.00");
      expect(result.resolution.totalAmount).toBe("0.00");
    });

    it("should default misshipment resolutionDate and resolution to '-' when API data is missing", () => {
      const caseData = {
        caseNumber: "CASE320",
        caseType: "RMA Misshipment",
        data: {},
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.resolution.resolutionDate).toBe("-");
      expect(result.resolution.resolution).toBe("-");
    });

    it("should preserve outOfBoxFailure: false rather than dropping it", () => {
      const caseData = {
        caseNumber: "CASE400",
        caseType: "RMA Repair",
        data: { outOfBoxFailure: false },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaCaseType.outOfBoxFailure).toBe(false);
    });

    it("should fall back to isOutOfBoxFailure when outOfBoxFailure is absent", () => {
      const caseData = {
        caseNumber: "CASE410",
        caseType: "RMA Repair",
        data: { isOutOfBoxFailure: true },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaCaseType.outOfBoxFailure).toBe(true);
    });

    it("should map manual return address when returnAddressSource is manual", () => {
      const caseData = {
        caseNumber: "CASE500",
        caseType: "RMA Repair",
        data: {
          returnAddressSource: "manual",
          manualReturnAddress: {
            name: "John Doe",
            addressLine1: "123 Main St",
            addressLine2: "Suite 4",
            city: "Denver",
            state: "CO",
            country: "USA",
            postalCode: "80202",
          },
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaRequestor.returnAddress).toEqual({
        recipientName: "John Doe",
        addressLine1: "123 Main St",
        addressLine2: "Suite 4",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: false,
      });
    });

    it("should return an empty return address object when no source is set", () => {
      const caseData = {
        caseNumber: "CASE600",
        caseType: "RMA Repair",
        data: {},
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaRequestor.returnAddress).toEqual({});
    });

    it("should fall back to returnToLocationText when no return address object exists", () => {
      const caseData = {
        caseNumber: "CASE610",
        caseType: "RMA Replacement",
        data: {
          returnToLocationText: "Ship to warehouse\n123 Main St\nDenver, CO 80202",
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaRequestor.returnAddress).toEqual({
        recipientName: "",
        addressLine1: "Ship to warehouse\n123 Main St\nDenver, CO 80202",
        addressLine2: "",
        city: "",
        state: "",
        countryName: "",
        postalCode: "",
        saveToAccountProfile: false,
      });
    });

    it("should prefer structured return address over returnToLocationText fallback", () => {
      const caseData = {
        caseNumber: "CASE620",
        caseType: "RMA Repair",
        data: {
          returnToLocationText: "Legacy location text",
          returnAddressSource: "manual",
          manualReturnAddress: {
            name: "John Doe",
            addressLine1: "456 Oak Ave",
            city: "Denver",
            state: "CO",
            country: "USA",
            postalCode: "80202",
          },
        },
      };

      const result = mapRmaCaseResponseToFormData(caseData);

      expect(result.rmaRequestor.returnAddress).toEqual({
        recipientName: "John Doe",
        addressLine1: "456 Oak Ave",
        addressLine2: "",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: false,
      });
    });
  });

  describe("mapRmaUpgradeCaseResponseToFormData", () => {
    it("preserves rmaCaseType with OOB and shapes Upgrade problem fields", () => {
      const caseData = {
        caseNumber: "CASE-UP-1",
        caseType: "RMA Upgrade",
        subject: "Need newer model",
        description: "TA upgrade request",
        data: {
          isOutOfBoxFailure: true,
          symptom: "Battery",
          failure: "Capacity",
          mtpCaseReferences: ["REF-1"],
          replacementSalesOrderNumber: "RSO-1",
          fulfillmentCenter: { name: "ARFC" },
          returnToLocationText: "Ship to DC",
        },
        attachments: [
          { attachmentId: "a1", fileName: "photo.png", meta: { section: "rmaProblem" } },
        ],
      };

      const result = mapRmaUpgradeCaseResponseToFormData(caseData);

      expect(result.caseType).toBe(CASE_TYPES.RMA_UPGRADE);
      expect(result.rmaProductInformation.resolvedCaseType).toBe(CASE_TYPES.RMA_UPGRADE);
      expect(result.rmaProductInformation.resolvedRequestReasons).toEqual([]);
      expect(result.rmaCaseType).toEqual({
        selectedCaseType: CASE_TYPES.RMA_UPGRADE,
        resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
        outOfBoxFailure: true,
        baseCaseType: CASE_TYPES.RMA_UPGRADE,
        doaFlipped: false,
      });
      expect(result.rmaProblem).toMatchObject({
        subject: "Need newer model",
        failureDescription: "TA upgrade request",
        symptom: "Battery",
        failure: "Capacity",
        hideAttachmentSection: true,
      });
      expect(result.rmaProblem.files).toEqual([
        expect.objectContaining({ attachmentId: "a1", fileName: "photo.png" }),
      ]);
      expect(result.resolution.replacementSalesOrder).toBe("RSO-1");
      expect(result.resolution.fulfilmentCenter).toBe("ARFC");
      expect(result.rmaExpenses).toEqual({});
    });

    it("defaults unresolved OOB to null and resolution blanks to '-'", () => {
      const result = mapRmaUpgradeCaseResponseToFormData({
        caseNumber: "CASE-UP-2",
        caseType: "RMA Upgrade",
        data: {},
      });

      expect(result.rmaCaseType.outOfBoxFailure).toBeNull();
      expect(result.resolution.replacementSalesOrder).toBe("-");
      expect(result.resolution.fulfilmentCenter).toBe("-");
    });
  });
});
