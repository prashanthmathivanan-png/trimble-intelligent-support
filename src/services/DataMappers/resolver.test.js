import { describe, it, expect, vi } from "vitest";
import { getDraftRequestMapper, getDraftResponseMapper } from "./resolver";
import { mapFormDataToDraftRequest, mapDraftResponseToFormData } from "./draftDataMapper";
import {
  mapServiceSupportFormToRequest,
  mapServiceSupportResponseToForm,
} from "./serviceSupportDraftMapper";
import {
  mapServicePartsSupportFormToRequest,
  mapServicePartsSupportResponseToForm,
} from "./ServicePartsSupportMappers/servicePartsSupportDraftMapper";
import {
  mapFormDataToDraftRequest as mapSupportTicketFormToRequest,
  mapDraftResponseToFormData as mapSupportTicketResponseToForm,
} from "./SupportMappers/supportTicketMapper";
import {
  mapRmaRepairDraftRequest,
  mapRmaRepairDraftResponseToFormData,
} from "./RmaMappers/repairMappers/rmaRepairDraftMapper";
import {
  mapRmaReplacementDraftRequest,
  mapRmaReplacementDraftResponseToFormData,
} from "./RmaMappers/replaceMappers/rmaReplacementDraftMapper";
import {
  mapRmaMisshipmentDraftRequest,
  mapRmaMisshipmentDraftResponseToFormData,
} from "./RmaMappers/misshipmentMappers/rmaMisshipmentDraftMapper";
import {
  mapRmaSalesReturnDraftRequest,
  mapRmaSalesReturnDraftResponseToFormData,
} from "./RmaMappers/salesReturnMappers/rmaSalesReturnDraftMapper";
import {
  mapRmaUpgradeDraftRequest,
  mapRmaUpgradeDraftResponseToFormData,
} from "./RmaMappers/upgradeMappers/rmaUpgradeDraftMapper";

describe("Draft Mapper Resolver", () => {
  describe("getDraftRequestMapper", () => {
    it("should return warranty mapper for Dealer Warranty Claim", () => {
      const mapper = getDraftRequestMapper("Dealer Warranty Claim");
      expect(mapper).toBe(mapFormDataToDraftRequest);
    });

    it("should return the RMA Repair mapper for RMA Repair", () => {
      const mapper = getDraftRequestMapper("RMA Repair");
      expect(mapper).toBe(mapRmaRepairDraftRequest);
    });

    it("should return the RMA Replacement mapper for RMA Replacement", () => {
      const mapper = getDraftRequestMapper("RMA Replacement");
      expect(mapper).toBe(mapRmaReplacementDraftRequest);
    });

    it("should return the RMA Misshipment mapper for RMA Misshipment", () => {
      const mapper = getDraftRequestMapper("RMA Misshipment");
      expect(mapper).toBe(mapRmaMisshipmentDraftRequest);
    });

    it("should return the RMA Upgrade mapper for RMA Upgrade", () => {
      const mapper = getDraftRequestMapper("RMA Upgrade");
      expect(mapper).toBe(mapRmaUpgradeDraftRequest);
    });

    it("should return the RMA Sales Return mapper for RMA Sales Return", () => {
      const mapper = getDraftRequestMapper("RMA Sales Return");
      expect(mapper).toBe(mapRmaSalesReturnDraftRequest);
    });

    it("should return service-support mapper for Service Support Case", () => {
      const mapper = getDraftRequestMapper("Service Support Case");
      expect(mapper).toBe(mapServiceSupportFormToRequest);
    });

    it("should return service-support mapper for Service Support Case with recordType", () => {
      const mapper = getDraftRequestMapper("Service Support Case", "Administrative Assistance");
      expect(mapper).toBe(mapServiceSupportFormToRequest);
    });

    it("should return support-ticket mapper for Support Case", () => {
      const mapper = getDraftRequestMapper("Support Case");
      expect(mapper).toBe(mapSupportTicketFormToRequest);
    });

    it("should return service-parts-support mapper for Service Parts Support", () => {
      const mapper = getDraftRequestMapper("Service Parts Support");
      expect(mapper).toBe(mapServicePartsSupportFormToRequest);
    });

    it("should resolve legacy ServiceRequest to service-support mapper", () => {
      const mapper = getDraftRequestMapper("ServiceRequest", "Administrative Assistance");
      expect(mapper).toBe(mapServiceSupportFormToRequest);
    });

    it("should fall back to warranty mapper for unknown caseType with warning", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      const mapper = getDraftRequestMapper("UnknownType");
      expect(mapper).toBe(mapFormDataToDraftRequest);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("Unknown caseType"));
      warnSpy.mockRestore();
    });
  });

  describe("getDraftResponseMapper", () => {
    it("should return warranty mapper for Dealer Warranty Claim", () => {
      const mapper = getDraftResponseMapper("Dealer Warranty Claim");
      expect(mapper).toBe(mapDraftResponseToFormData);
    });

    it("should return the RMA Repair mapper for RMA Repair", () => {
      const mapper = getDraftResponseMapper("RMA Repair");
      expect(mapper).toBe(mapRmaRepairDraftResponseToFormData);
    });

    it("should return the RMA Replacement mapper for RMA Replacement", () => {
      const mapper = getDraftResponseMapper("RMA Replacement");
      expect(mapper).toBe(mapRmaReplacementDraftResponseToFormData);
    });

    it("should return the RMA Misshipment mapper for RMA Misshipment", () => {
      const mapper = getDraftResponseMapper("RMA Misshipment");
      expect(mapper).toBe(mapRmaMisshipmentDraftResponseToFormData);
    });

    it("should return the RMA Upgrade mapper for RMA Upgrade", () => {
      const mapper = getDraftResponseMapper("RMA Upgrade");
      expect(mapper).toBe(mapRmaUpgradeDraftResponseToFormData);
    });

    it("should return the RMA Sales Return mapper for RMA Sales Return", () => {
      const mapper = getDraftResponseMapper("RMA Sales Return");
      expect(mapper).toBe(mapRmaSalesReturnDraftResponseToFormData);
    });

    it("should return service-support mapper for Service Support Case", () => {
      const mapper = getDraftResponseMapper("Service Support Case");
      expect(mapper).toBe(mapServiceSupportResponseToForm);
    });

    it("should return service-support mapper for Service Support Case with recordType", () => {
      const mapper = getDraftResponseMapper("Service Support Case", "Administrative Assistance");
      expect(mapper).toBe(mapServiceSupportResponseToForm);
    });

    it("should return support-ticket mapper for Support Case", () => {
      const mapper = getDraftResponseMapper("Support Case");
      expect(mapper).toBe(mapSupportTicketResponseToForm);
    });

    it("should return service-parts-support mapper for Service Parts Support", () => {
      const mapper = getDraftResponseMapper("Service Parts Support");
      expect(mapper).toBe(mapServicePartsSupportResponseToForm);
    });

    it("should resolve legacy ServiceRequest to service-support mapper", () => {
      const mapper = getDraftResponseMapper("ServiceRequest", "Administrative Assistance");
      expect(mapper).toBe(mapServiceSupportResponseToForm);
    });

    it("should fall back to warranty mapper for unknown caseType with warning", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      const mapper = getDraftResponseMapper("UnknownType");
      expect(mapper).toBe(mapDraftResponseToFormData);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("Unknown caseType"));
      warnSpy.mockRestore();
    });
  });
});
