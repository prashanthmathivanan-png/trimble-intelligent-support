import { describe, it, expect } from "vitest";
import {
  CASE_TYPES,
  CASE_TYPE_CONFIG,
  VALID_API_CASE_TYPES,
  getCaseTypeConfig,
  getAllCaseTypes,
  getCaseTypeByFilterKey,
  getCaseTypeByApiValue,
  getCaseTypeByRecordType,
  resolveCaseTypeConfig,
  getCanonicalCaseType,
  getCaseViewHeading,
  getProductDetailsCaseType,
  getServicePartWorkflowType,
  isRmaCaseType,
  isRmaSalesReturnCaseType,
  isRmaNonDefectiveCaseType,
  isRmaUpgradeCaseType,
  isServiceSupportSubflow,
  isServicePartsSupportCaseType,
  isSupportCaseType,
  PRODUCT_WORKFLOW_TYPES,
} from "./caseTypes";

describe("caseTypes", () => {
  describe("CASE_TYPES enum", () => {
    it("should define DEALER_WARRANTY_CLAIM", () => {
      expect(CASE_TYPES.DEALER_WARRANTY_CLAIM).toBe("Dealer Warranty Claim");
    });

    it("should define RMA_REPAIR", () => {
      expect(CASE_TYPES.RMA_REPAIR).toBe("RMA Repair");
    });

    it("should define RMA_REPLACEMENT", () => {
      expect(CASE_TYPES.RMA_REPLACEMENT).toBe("RMA Replacement");
    });

    it("should define RMA_MISSHIPMENT", () => {
      expect(CASE_TYPES.RMA_MISSHIPMENT).toBe("RMA Misshipment");
    });

    it("should define RMA_UPGRADE", () => {
      expect(CASE_TYPES.RMA_UPGRADE).toBe("RMA Upgrade");
    });

    it("should define RMA_SALES_RETURN", () => {
      expect(CASE_TYPES.RMA_SALES_RETURN).toBe("RMA Sales Return");
    });

    it("should define SERVICE_SUPPORT", () => {
      expect(CASE_TYPES.SERVICE_SUPPORT).toBe("Service Support Case");
    });

    it("should define ADMINISTRATIVE_ASSISTANCE", () => {
      expect(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE).toBe("Administrative Assistance");
    });

    it("should define REPAIR_ASSISTANCE", () => {
      expect(CASE_TYPES.REPAIR_ASSISTANCE).toBe("Repair Assistance");
    });

    it("should define SERVICE_PARTS_SUPPORT", () => {
      expect(CASE_TYPES.SERVICE_PARTS_SUPPORT).toBe("Service Parts Support");
    });

    it("should define SUPPORT_TICKET", () => {
      expect(CASE_TYPES.SUPPORT_TICKET).toBe("Support Ticket");
    });
  });

  describe("CASE_TYPE_CONFIG", () => {
    it("should have a config entry for DEALER_WARRANTY_CLAIM", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.DEALER_WARRANTY_CLAIM];
      expect(config).toBeDefined();
      expect(config.key).toBe("dealerWarrantyClaim");
      expect(config.label).toBe("Warranty Claim");
      expect(config.route).toBe("/warranty-claim-request");
      expect(config.sections).toEqual([
        "productInformation",
        "problemDescription",
        "requestor",
        "expenses",
      ]);
      expect(config.filterKey).toBe("warrantyClaim");
      expect(config.apiValue).toBe("Dealer Warranty Claim");
    });

    it("should have a config entry for ADMINISTRATIVE_ASSISTANCE", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.ADMINISTRATIVE_ASSISTANCE];
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
      expect(config.label).toBe("Service Support");
      expect(config.route).toBe("/service-admin-support");
      expect(config.sections).toEqual(["serviceProblem", "serviceContact"]);
      expect(config.filterKey).toBe("administrativeAssistance");
      expect(config.apiValue).toBe("Service Support Case");
      expect(config.recordType).toBe("Administrative Assistance");
      expect(config.servicePartWorkflowType).toBe(PRODUCT_WORKFLOW_TYPES.SERVICE_SUPPORT);
    });

    it("should have a config entry for REPAIR_ASSISTANCE", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.REPAIR_ASSISTANCE];
      expect(config.servicePartWorkflowType).toBe(PRODUCT_WORKFLOW_TYPES.SERVICE_SUPPORT);
      expect(config).toBeDefined();
      expect(config.key).toBe("repairAssistance");
      expect(config.label).toBe("Service Support");
      expect(config.route).toBe("/repair-support");
      expect(config.sections).toEqual(["repairProductInfo", "repairProblem", "serviceContact"]);
      expect(config.filterKey).toBe("repairAssistance");
      expect(config.apiValue).toBe("Service Support Case");
      expect(config.recordType).toBe("Repair Assistance");
    });

    it("should have a config entry for SUPPORT_TICKET", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET];
      expect(config).toBeDefined();
      expect(config.key).toBe("supportTicket");
      expect(config.label).toBe("Support");
      expect(config.route).toBe("/support-request");
      expect(config.sections).toEqual(["basicInformation", "problem", "contact"]);
      expect(config.filterKey).toBe("supportCase");
      expect(config.apiValue).toBe("Support Case");
    });

    it("should have a standalone config entry for SERVICE_PARTS_SUPPORT", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.SERVICE_PARTS_SUPPORT];
      expect(config).toBeDefined();
      expect(config.key).toBe("servicePartsSupport");
      expect(config.label).toBe("Service Parts Support");
      expect(config.route).toBe("/service-parts-support");
      expect(config.sections).toEqual([
        "servicePartsRequestType",
        "serviceContact",
        "servicePartsSupportProblem",
      ]);
      expect(config.filterKey).toBe("servicePartsSupport");
      expect(config.apiValue).toBe("Service Parts Support");
      expect(config.recordType).toBeUndefined();
      expect(config.servicePartWorkflowType).toBeUndefined();
    });

    it("should have a config entry for RMA_REPAIR", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.RMA_REPAIR];
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaRepair");
      expect(config.label).toBe("Return Material Authorization");
      expect(config.route).toBe("/rma-request");
      expect(config.sections).toEqual([
        "rmaProductInformation",
        "rmaCaseType",
        "rmaProblem",
        "rmaRequestor",
      ]);
      expect(config.filterKey).toBe("rmaDefectivePart");
      expect(config.apiValue).toBe("RMA Repair");
      expect(config.recordType).toBe("RMA Repair");
      expect(config.viewSections).toEqual([
        "rmaProductInformation",
        "rmaCaseType",
        "rmaProblem",
        "rmaRequestor",
        "rmaExpenses",
      ]);
    });

    it("should have a config entry for RMA_REPLACEMENT with distinct key but shared filterKey and route", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.RMA_REPLACEMENT];
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaReplacement");
      expect(config.route).toBe("/rma-request");
      expect(config.filterKey).toBe("rmaDefectivePart");
      expect(config.apiValue).toBe("RMA Replacement");
      expect(config.recordType).toBe("RMA Replacement");
    });

    it("should have a config entry for RMA_MISSHIPMENT sharing the RMA route and sections", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.RMA_MISSHIPMENT];
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaMisshipment");
      expect(config.route).toBe("/rma-request");
      expect(config.filterKey).toBe("rmaDefectivePart");
      expect(config.apiValue).toBe("RMA Misshipment");
      expect(config.recordType).toBe("RMA Misshipment");
      expect(config.viewCaseHeading).toBe("RMA Misshipment Case");
      expect(config.headerSections).toBeDefined();
      expect(config.headerFields).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: "resolutionDate", label: "Resolution Date" }),
          expect.objectContaining({ id: "replacementSalesOrder" }),
          expect.objectContaining({ id: "returnSalesOrder" }),
          expect.objectContaining({ id: "fulfilmentCenter" }),
        ])
      );
    });

    it("should render Upgrade review through the shared rmaProblem section slot", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.RMA_UPGRADE];
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaUpgrade");
      expect(config.filterKey).toBe("rmaDefectivePart");
      expect(config.viewCaseHeading).toBe("Tech Upgrade Case");
      // Misshipment-style review shell (no expenses); create uses RMA_CONFIG_BASE.sections.
      expect(config.viewSections).toEqual([
        "rmaProductInformation",
        "rmaCaseType",
        "rmaProblem",
        "rmaRequestor",
      ]);
      expect(config.sections).toEqual([
        "rmaProductInformation",
        "rmaCaseType",
        "rmaProblem",
        "rmaRequestor",
      ]);
    });

    it("should have a config entry for RMA_SALES_RETURN sharing the RMA route and sections", () => {
      const config = CASE_TYPE_CONFIG[CASE_TYPES.RMA_SALES_RETURN];
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaSalesReturn");
      expect(config.route).toBe("/rma-request");
      expect(config.filterKey).toBe("rmaDefectivePart");
      expect(config.apiValue).toBe("RMA Sales Return");
      expect(config.recordType).toBe("RMA Sales Return");
      expect(config.viewCaseHeading).toBe("Sales Return Case");
      expect(config.headerFields).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: "resolutionDate", label: "Resolution Date" }),
          expect.objectContaining({ id: "returnSalesOrder" }),
          expect.objectContaining({ id: "fulfilmentCenter" }),
        ])
      );
      expect(config.headerFields).not.toEqual(
        expect.arrayContaining([expect.objectContaining({ id: "replacementSalesOrder" })])
      );
    });
  });

  describe("VALID_API_CASE_TYPES", () => {
    it("should include all configured apiValues", () => {
      expect(VALID_API_CASE_TYPES).toContain("Dealer Warranty Claim");
      expect(VALID_API_CASE_TYPES).toContain("Service Support Case");
      expect(VALID_API_CASE_TYPES).toContain("Service Parts Support");
      expect(VALID_API_CASE_TYPES).toContain("Support Case");
      expect(VALID_API_CASE_TYPES).toContain("RMA Repair");
      expect(VALID_API_CASE_TYPES).toContain("RMA Replacement");
      expect(VALID_API_CASE_TYPES).toContain("RMA Upgrade");
      expect(VALID_API_CASE_TYPES).toContain("RMA Misshipment");
      expect(VALID_API_CASE_TYPES).toContain("RMA Upgrade");
      expect(VALID_API_CASE_TYPES).toContain("RMA Sales Return");
    });

    it("should not include non-configured values", () => {
      expect(VALID_API_CASE_TYPES).not.toContain("RMARepair");
      expect(VALID_API_CASE_TYPES).not.toContain("ServiceRequest");
    });
  });

  describe("getCaseTypeConfig", () => {
    it("should return config for a valid case type", () => {
      const config = getCaseTypeConfig(CASE_TYPES.DEALER_WARRANTY_CLAIM);
      expect(config).toBeDefined();
      expect(config.key).toBe("dealerWarrantyClaim");
    });

    it("should return config for Administrative Assistance", () => {
      const config = getCaseTypeConfig(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE);
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
    });

    it("should return support ticket config for the Support Case apiValue", () => {
      const config = getCaseTypeConfig("Support Case");
      expect(config).toBeDefined();
      expect(config.key).toBe("supportTicket");
    });

    it("should return undefined for an unknown case type", () => {
      expect(getCaseTypeConfig("NonExistent")).toBeUndefined();
    });

    it("should return undefined for undefined input", () => {
      expect(getCaseTypeConfig(undefined)).toBeUndefined();
    });
  });

  describe("getAllCaseTypes", () => {
    it("should return an array of all configured case types", () => {
      const all = getAllCaseTypes();
      expect(Array.isArray(all)).toBe(true);
      expect(all.length).toBe(10);
    });

    it("should include warranty, admin assistance, repair assistance, support, and rma configs", () => {
      const all = getAllCaseTypes();
      const keys = all.map((c) => c.key);
      expect(keys).toContain("dealerWarrantyClaim");
      expect(keys).toContain("administrativeAssistance");
      expect(keys).toContain("repairAssistance");
      expect(keys).toContain("servicePartsSupport");
      expect(keys).toContain("supportTicket");
      expect(keys).toContain("rmaRepair");
      expect(keys).toContain("rmaReplacement");
      expect(keys).toContain("rmaUpgrade");
      expect(keys).toContain("rmaMisshipment");
      expect(keys).toContain("rmaSalesReturn");
    });
  });

  describe("getCaseTypeByFilterKey", () => {
    it("should find config by filterKey", () => {
      const config = getCaseTypeByFilterKey("warrantyClaim");
      expect(config).toBeDefined();
      expect(config.key).toBe("dealerWarrantyClaim");
    });

    it("should find admin assistance by filterKey", () => {
      const config = getCaseTypeByFilterKey("administrativeAssistance");
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
    });

    it("should find repair assistance by filterKey", () => {
      const config = getCaseTypeByFilterKey("repairAssistance");
      expect(config).toBeDefined();
      expect(config.key).toBe("repairAssistance");
    });

    it("should find rma defective part by filterKey", () => {
      const config = getCaseTypeByFilterKey("rmaDefectivePart");
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaRepair");
    });

    it("should return undefined for an unknown filterKey", () => {
      expect(getCaseTypeByFilterKey("nonexistent")).toBeUndefined();
    });
  });

  describe("getCaseTypeByApiValue", () => {
    it("should find config by apiValue", () => {
      const config = getCaseTypeByApiValue("Dealer Warranty Claim");
      expect(config).toBeDefined();
      expect(config.key).toBe("dealerWarrantyClaim");
    });

    it("should find admin assistance by apiValue", () => {
      const config = getCaseTypeByApiValue("Service Support Case");
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
    });

    it("should find support ticket by Support Case apiValue", () => {
      const config = getCaseTypeByApiValue("Support Case");
      expect(config).toBeDefined();
      expect(config.key).toBe("supportTicket");
    });

    it("should find rma repair by apiValue", () => {
      const config = getCaseTypeByApiValue("RMA Repair");
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaRepair");
      expect(config.recordType).toBe("RMA Repair");
    });

    it("should find rma replacement by apiValue", () => {
      const config = getCaseTypeByApiValue("RMA Replacement");
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaReplacement");
      expect(config.recordType).toBe("RMA Replacement");
    });

    it("should find rma misshipment by apiValue", () => {
      const config = getCaseTypeByApiValue("RMA Misshipment");
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaMisshipment");
      expect(config.recordType).toBe("RMA Misshipment");
    });

    it("should find rma sales return by apiValue", () => {
      const config = getCaseTypeByApiValue("RMA Sales Return");
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaSalesReturn");
      expect(config.recordType).toBe("RMA Sales Return");
    });

    it("should return undefined for an unknown apiValue", () => {
      expect(getCaseTypeByApiValue("Unknown")).toBeUndefined();
    });

    it("should return undefined for legacy ServiceRequest value", () => {
      expect(getCaseTypeByApiValue("ServiceRequest")).toBeUndefined();
    });
  });

  describe("getCaseTypeByRecordType", () => {
    it("should find config by recordType", () => {
      const config = getCaseTypeByRecordType("Administrative Assistance");
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
    });

    it("should find repair assistance by recordType", () => {
      const config = getCaseTypeByRecordType("Repair Assistance");
      expect(config).toBeDefined();
      expect(config.key).toBe("repairAssistance");
    });

    it("should find rma repair by recordType", () => {
      const config = getCaseTypeByRecordType("RMA Repair");
      expect(config).toBeDefined();
      expect(config.apiValue).toBe("RMA Repair");
    });

    it("should find rma replacement by recordType", () => {
      const config = getCaseTypeByRecordType("RMA Replacement");
      expect(config).toBeDefined();
      expect(config.apiValue).toBe("RMA Replacement");
    });

    it("should return undefined for unknown recordType", () => {
      expect(getCaseTypeByRecordType("Unknown")).toBeUndefined();
    });
  });

  describe("resolveCaseTypeConfig", () => {
    it("should prefer recordType over apiValue", () => {
      const config = resolveCaseTypeConfig("Service Support Case", "Administrative Assistance");
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
    });

    it("should resolve Repair Assistance by recordType", () => {
      const config = resolveCaseTypeConfig("Service Support Case", "Repair Assistance");
      expect(config).toBeDefined();
      expect(config.key).toBe("repairAssistance");
    });

    it("should resolve by apiValue when recordType is not provided", () => {
      const config = resolveCaseTypeConfig("Dealer Warranty Claim");
      expect(config).toBeDefined();
      expect(config.key).toBe("dealerWarrantyClaim");
    });

    it("should resolve by apiValue when recordType does not match", () => {
      const config = resolveCaseTypeConfig("Service Support Case", "Unknown Record Type");
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
    });

    it("should handle legacy ServiceRequest apiValue via alias", () => {
      const config = resolveCaseTypeConfig("ServiceRequest", "Administrative Assistance");
      expect(config).toBeDefined();
      expect(config.key).toBe("administrativeAssistance");
    });

    it("should resolve legacy ServiceRequest without recordType via alias", () => {
      const config = resolveCaseTypeConfig("ServiceRequest");
      expect(config).toBeDefined();
      expect(config.apiValue).toBe("Service Support Case");
    });

    it("should resolve RMA Replacement by recordType even when apiValue points to RMA Repair", () => {
      const config = resolveCaseTypeConfig("RMA Repair", "RMA Replacement");
      expect(config).toBeDefined();
      expect(config.apiValue).toBe("RMA Replacement");
    });

    it("should resolve RMA Repair by apiValue when recordType is not provided", () => {
      const config = resolveCaseTypeConfig("RMA Repair");
      expect(config).toBeDefined();
      expect(config.key).toBe("rmaRepair");
      expect(config.apiValue).toBe("RMA Repair");
    });

    it("should return undefined for completely unknown values", () => {
      const config = resolveCaseTypeConfig("Unknown", "Unknown");
      expect(config).toBeUndefined();
    });

    it("should resolve Support Case apiValue to support ticket", () => {
      const config = resolveCaseTypeConfig("Support Case");
      expect(config).toBeDefined();
      expect(config.key).toBe("supportTicket");
    });
  });

  describe("getCanonicalCaseType", () => {
    it("returns the same value when already a CASE_TYPES key", () => {
      expect(getCanonicalCaseType(CASE_TYPES.SUPPORT_TICKET)).toBe(CASE_TYPES.SUPPORT_TICKET);
    });

    it("maps Support Case apiValue to SUPPORT_TICKET", () => {
      expect(getCanonicalCaseType("Support Case")).toBe(CASE_TYPES.SUPPORT_TICKET);
    });

    it("maps Service Support Case with recordType to REPAIR_ASSISTANCE", () => {
      expect(getCanonicalCaseType("Service Support Case", "Repair Assistance")).toBe(
        CASE_TYPES.REPAIR_ASSISTANCE
      );
    });

    it("returns the original value when unknown", () => {
      expect(getCanonicalCaseType("Unknown Type")).toBe("Unknown Type");
    });
  });

  describe("getCaseViewHeading", () => {
    it("returns warranty claim heading", () => {
      expect(getCaseViewHeading(CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe("Warranty Claim Case");
    });

    it("returns administrative support heading", () => {
      expect(getCaseViewHeading(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE)).toBe(
        "Administrative Support Case"
      );
    });

    it("returns repair service support heading", () => {
      expect(getCaseViewHeading(CASE_TYPES.REPAIR_ASSISTANCE)).toBe("Repair Service Support Case");
    });

    it("returns technical support heading for SUPPORT_TICKET", () => {
      expect(getCaseViewHeading(CASE_TYPES.SUPPORT_TICKET)).toBe("Technical Support Case");
    });

    it("returns technical support heading for Support Case apiValue", () => {
      expect(getCaseViewHeading("Support Case")).toBe("Technical Support Case");
    });

    it("returns misshipment heading", () => {
      expect(getCaseViewHeading(CASE_TYPES.RMA_MISSHIPMENT)).toBe("RMA Misshipment Case");
    });

    it("returns tech upgrade heading", () => {
      expect(getCaseViewHeading(CASE_TYPES.RMA_UPGRADE)).toBe("Tech Upgrade Case");
    });

    it("returns sales return heading", () => {
      expect(getCaseViewHeading(CASE_TYPES.RMA_SALES_RETURN)).toBe("Sales Return Case");
    });
  });

  describe("isRmaCaseType", () => {
    it("returns true for RMA_REPAIR", () => {
      expect(isRmaCaseType(CASE_TYPES.RMA_REPAIR)).toBe(true);
    });

    it("returns true for RMA_REPLACEMENT", () => {
      expect(isRmaCaseType(CASE_TYPES.RMA_REPLACEMENT)).toBe(true);
    });

    it("returns true for RMA_MISSHIPMENT", () => {
      expect(isRmaCaseType(CASE_TYPES.RMA_MISSHIPMENT)).toBe(true);
    });

    it("returns true for RMA_UPGRADE", () => {
      expect(isRmaCaseType(CASE_TYPES.RMA_UPGRADE)).toBe(true);
    });

    it("returns true for RMA_SALES_RETURN", () => {
      expect(isRmaCaseType(CASE_TYPES.RMA_SALES_RETURN)).toBe(true);
    });

    it("returns false for DEALER_WARRANTY_CLAIM", () => {
      expect(isRmaCaseType(CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(false);
    });

    it("returns false for ADMINISTRATIVE_ASSISTANCE", () => {
      expect(isRmaCaseType(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE)).toBe(false);
    });

    it("returns false for undefined", () => {
      expect(isRmaCaseType(undefined)).toBe(false);
    });

    it("returns false for an unknown string", () => {
      expect(isRmaCaseType("Unknown Type")).toBe(false);
    });
  });

  describe("isRmaSalesReturnCaseType", () => {
    it("returns true for RMA Sales Return", () => {
      expect(isRmaSalesReturnCaseType(CASE_TYPES.RMA_SALES_RETURN)).toBe(true);
    });

    it("returns false for misshipment", () => {
      expect(isRmaSalesReturnCaseType(CASE_TYPES.RMA_MISSHIPMENT)).toBe(false);
    });
  });

  describe("isRmaUpgradeCaseType", () => {
    it("returns true for RMA Upgrade and Tech Upgrade alias", () => {
      expect(isRmaUpgradeCaseType(CASE_TYPES.RMA_UPGRADE)).toBe(true);
      expect(isRmaUpgradeCaseType("Tech Upgrade")).toBe(true);
    });

    it("returns false for sales return", () => {
      expect(isRmaUpgradeCaseType(CASE_TYPES.RMA_SALES_RETURN)).toBe(false);
    });
  });

  describe("isRmaNonDefectiveCaseType", () => {
    it("returns true for misshipment and sales return", () => {
      expect(isRmaNonDefectiveCaseType(CASE_TYPES.RMA_MISSHIPMENT)).toBe(true);
      expect(isRmaNonDefectiveCaseType("RMA Mis-Shipment")).toBe(true);
      expect(isRmaNonDefectiveCaseType(CASE_TYPES.RMA_SALES_RETURN)).toBe(true);
    });

    it("returns false for repair and upgrade", () => {
      expect(isRmaNonDefectiveCaseType(CASE_TYPES.RMA_REPAIR)).toBe(false);
      expect(isRmaNonDefectiveCaseType(CASE_TYPES.RMA_UPGRADE)).toBe(false);
    });
  });

  describe("isServiceSupportSubflow", () => {
    it("returns true for Administrative Assistance and Repair Assistance", () => {
      expect(isServiceSupportSubflow(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE)).toBe(true);
      expect(isServiceSupportSubflow(CASE_TYPES.REPAIR_ASSISTANCE)).toBe(true);
    });

    it("returns false for Support Ticket, RMA, and Service Parts Support", () => {
      expect(isServiceSupportSubflow(CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET].apiValue)).toBe(
        false
      );
      expect(isServiceSupportSubflow(CASE_TYPES.RMA_REPAIR)).toBe(false);
      expect(isServiceSupportSubflow(CASE_TYPES.SERVICE_PARTS_SUPPORT)).toBe(false);
    });
  });

  describe("isServicePartsSupportCaseType", () => {
    it("returns true only for Service Parts Support", () => {
      expect(isServicePartsSupportCaseType(CASE_TYPES.SERVICE_PARTS_SUPPORT)).toBe(true);
      expect(isServicePartsSupportCaseType(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE)).toBe(false);
      expect(isServicePartsSupportCaseType(CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(false);
    });
  });

  describe("getServicePartWorkflowType", () => {
    it("returns Service Support workflow for Service Support subflows", () => {
      expect(getServicePartWorkflowType(CASE_TYPES.REPAIR_ASSISTANCE)).toBe(
        PRODUCT_WORKFLOW_TYPES.SERVICE_SUPPORT
      );
      expect(getServicePartWorkflowType(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE)).toBe(
        PRODUCT_WORKFLOW_TYPES.SERVICE_SUPPORT
      );
    });

    it("returns undefined for Support Ticket and RMA case types", () => {
      expect(getServicePartWorkflowType(CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET].apiValue)).toBe(
        undefined
      );
      expect(getServicePartWorkflowType(CASE_TYPES.RMA_REPAIR)).toBe(undefined);
    });
  });

  describe("getProductDetailsCaseType", () => {
    it("maps Service Support subflows to Service Support Case apiValue", () => {
      expect(getProductDetailsCaseType(CASE_TYPES.REPAIR_ASSISTANCE)).toBe("Service Support Case");
      expect(getProductDetailsCaseType(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE)).toBe(
        "Service Support Case"
      );
    });

    it("returns case type unchanged for non-subflow types", () => {
      expect(getProductDetailsCaseType(CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(
        "Dealer Warranty Claim"
      );
      expect(getProductDetailsCaseType("Service Support Case")).toBe("Service Support Case");
    });
  });

  describe("isSupportCaseType", () => {
    it("returns true for the Support Case apiValue", () => {
      expect(isSupportCaseType(CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET].apiValue)).toBe(true);
    });

    it("returns false for the Support Ticket display name", () => {
      expect(isSupportCaseType(CASE_TYPES.SUPPORT_TICKET)).toBe(false);
    });

    it("returns false for Service Support Case", () => {
      expect(isSupportCaseType(CASE_TYPES.SERVICE_SUPPORT)).toBe(false);
    });

    it("returns false for RMA Repair", () => {
      expect(isSupportCaseType(CASE_TYPES.RMA_REPAIR)).toBe(false);
    });

    it("returns false for DEALER_WARRANTY_CLAIM", () => {
      expect(isSupportCaseType(CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(false);
    });

    it("returns false for undefined", () => {
      expect(isSupportCaseType(undefined)).toBe(false);
    });

    it("returns false for an unknown string", () => {
      expect(isSupportCaseType("Unknown Type")).toBe(false);
    });
  });
});
