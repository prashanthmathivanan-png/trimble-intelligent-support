import {
  mapRmaMisshipmentDraftRequest,
  mapRmaMisshipmentDraftResponseToFormData,
} from "./rmaMisshipmentDraftMapper";

describe("rmaMisshipmentDraftMapper", () => {
  describe("mapRmaMisshipmentDraftRequest", () => {
    it("maps misshipment fields and omits return address and failure fields", () => {
      const result = mapRmaMisshipmentDraftRequest({
        rmaProductInformation: {
          isSerialized: true,
          serialNumber: "SN-1",
          partNumber: "PN-1",
          productDescription: "Display",
        },
        rmaProblem: {
          problemType: "DamagedShipment",
          subject: "Damaged box",
          description: "Corner crushed",
          deliveryShipNumber: "DN-99",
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
      expect(result.problemType).toBe("DamagedShipment");
      expect(result.deliveryShipNumber).toBe("DN-99");
      expect(result.description).toBe("Corner crushed");
      expect(result.serialNumber).toBe("SN-1");
      expect(result).not.toHaveProperty("quantity");
      expect(result).not.toHaveProperty("returnAddress");
      expect(result).not.toHaveProperty("failureCategory");
      expect(result).not.toHaveProperty("isOutOfBoxFailure");
    });

    it("maps quantity and sales order for non-serialized cases", () => {
      const result = mapRmaMisshipmentDraftRequest({
        rmaProductInformation: {
          isSerialized: false,
          partNumber: "PN-2",
          salesOrderNumber: "SO-1",
        },
        rmaProblem: {
          problemType: "DuplicateShipment",
          subject: "Extra units",
          description: "Received two",
          deliveryShipNumber: "DN-2",
          quantity: "3",
        },
        rmaRequestor: { contact: "Alex", contactInfo: "alex@dealer.com" },
      });

      expect(result.quantity).toBe(3);
      expect(result.salesOrderNumber).toBe("SO-1");
      expect(result).not.toHaveProperty("serialNumber");
    });
  });

  describe("mapRmaMisshipmentDraftResponseToFormData", () => {
    it("hydrates problem type, delivery number, and quantity", () => {
      const result = mapRmaMisshipmentDraftResponseToFormData({
        caseType: "RMA Misshipment",
        subject: "Damaged box",
        description: "Corner crushed",
        problemType: "DamagedShipment",
        deliveryShipNumber: "DN-99",
        quantity: 2,
        partNumber: "PN-1",
        serialNumber: "SN-1",
      });

      expect(result.rmaCaseType.selectedCaseType).toBe("RMA Misshipment");
      expect(result.rmaProblem.problemType).toBe("DamagedShipment");
      expect(result.rmaProblem.description).toBe("Corner crushed");
      expect(result.rmaProblem.deliveryShipNumber).toBe("DN-99");
      expect(result.rmaProblem.quantity).toBe(2);
      expect(result.rmaProductInformation.resolvedCaseType).toBe("RMA Misshipment");
      expect(result.rmaRequestor.returnAddress).toEqual({});
    });
  });
});
