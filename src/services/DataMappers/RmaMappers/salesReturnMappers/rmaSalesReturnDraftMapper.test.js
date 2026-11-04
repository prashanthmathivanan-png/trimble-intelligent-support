import {
  mapRmaSalesReturnDraftRequest,
  mapRmaSalesReturnDraftResponseToFormData,
} from "./rmaSalesReturnDraftMapper";

describe("rmaSalesReturnDraftMapper", () => {
  describe("mapRmaSalesReturnDraftRequest", () => {
    it("always sends quantity 1 for serialized cases", () => {
      const result = mapRmaSalesReturnDraftRequest({
        rmaProductInformation: {
          isSerialized: true,
          serialNumber: "SN-1",
          partNumber: "PN-1",
          productDescription: "Display",
        },
        rmaProblem: {
          subject: "Return unused unit",
          description: "Customer cancelled",
          reasonForApprovalRequest: "No longer needed",
          approverName: "Jane Approver",
          quantity: 4,
          caseReferenceNumber: ["REF-1"],
        },
        rmaRequestor: {
          contact: "Alex",
          contactInfo: "alex@dealer.com",
          distributionPartner: "Dealer Co",
          distributionPartnerAccountId: "ACC-1",
        },
      });

      expect(result.workflowType).toBe("Return Material Authorization");
      expect(result.subject).toBe("Return unused unit");
      expect(result.description).toBe("Customer cancelled");
      expect(result).not.toHaveProperty("approvalExceptionReason");
      expect(result).not.toHaveProperty("approverName");
      expect(result.quantity).toBe(1);
      expect(result.serialNumber).toBe("SN-1");
      expect(result).not.toHaveProperty("problemType");
      expect(result).not.toHaveProperty("deliveryShipNumber");
      expect(result).not.toHaveProperty("failureCategory");
      expect(result).not.toHaveProperty("returnAddress");
    });

    it("maps dealer-entered quantity and sales order for non-serialized cases", () => {
      const result = mapRmaSalesReturnDraftRequest({
        rmaProductInformation: {
          isSerialized: false,
          partNumber: "PN-2",
          salesOrderNumber: "SO-1",
        },
        rmaProblem: {
          subject: "Extra stock",
          description: "Returning unused parts",
          quantity: "3",
        },
        rmaRequestor: { contact: "Alex", contactInfo: "alex@dealer.com" },
      });

      expect(result.quantity).toBe(3);
      expect(result.salesOrderNumber).toBe("SO-1");
      expect(result).not.toHaveProperty("serialNumber");
    });
  });

  describe("mapRmaSalesReturnDraftResponseToFormData", () => {
    it("hydrates quantity and omits return address", () => {
      const result = mapRmaSalesReturnDraftResponseToFormData({
        caseType: "RMA Sales Return",
        subject: "Return unused unit",
        description: "Customer cancelled",
        quantity: 2,
        partNumber: "PN-1",
        serialNumber: "SN-1",
      });

      expect(result.rmaCaseType.selectedCaseType).toBe("RMA Sales Return");
      expect(result.rmaProblem.quantity).toBe(2);
      expect(result.rmaProblem.problemType).toBe("");
      expect(result.rmaProductInformation.resolvedCaseType).toBe("RMA Sales Return");
      expect(result.rmaRequestor.returnAddress).toEqual({});
    });
  });
});
