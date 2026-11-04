import { describe, it, expect, vi } from "vitest";
import { CASE_TYPES } from "../../enums/caseTypes";
import { mapCaseViewData } from "./caseViewMapperResolver";
import { mapCaseResponseToFormData } from "./caseDataMapper";
import {
  mapRmaCaseResponseToFormData,
  mapRmaUpgradeCaseResponseToFormData,
} from "./rmaCaseDataMapper";
import { mapServiceSupportCaseToViewData } from "./serviceSupportViewAdapter";
import { mapSupportTicketCaseToViewData } from "./SupportMappers/supportTicketViewAdapter";

vi.mock("./caseDataMapper", () => ({
  mapCaseResponseToFormData: vi.fn(),
}));

vi.mock("./rmaCaseDataMapper", () => ({
  mapRmaCaseResponseToFormData: vi.fn(),
  mapRmaUpgradeCaseResponseToFormData: vi.fn(),
}));

vi.mock("./serviceSupportViewAdapter", () => ({
  mapServiceSupportCaseToViewData: vi.fn(),
}));

vi.mock("./SupportMappers/supportTicketViewAdapter", () => ({
  mapSupportTicketCaseToViewData: vi.fn(),
}));

describe("caseViewMapperResolver", () => {
  it("uses service support adapter for explicit repair assistance case type", () => {
    const caseResponse = { caseType: CASE_TYPES.SERVICE_SUPPORT, data: {} };
    mapServiceSupportCaseToViewData.mockReturnValue({ caseType: CASE_TYPES.REPAIR_ASSISTANCE });

    const result = mapCaseViewData(caseResponse, CASE_TYPES.REPAIR_ASSISTANCE);

    expect(mapServiceSupportCaseToViewData).toHaveBeenCalledWith(
      caseResponse,
      CASE_TYPES.REPAIR_ASSISTANCE
    );
    expect(result).toEqual({ caseType: CASE_TYPES.REPAIR_ASSISTANCE });
  });

  it("uses service support adapter when response routeType is Administrative Assistance", () => {
    const caseResponse = {
      caseType: CASE_TYPES.SERVICE_SUPPORT,
      data: { routeType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE },
    };
    mapServiceSupportCaseToViewData.mockReturnValue({
      caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
    });

    const result = mapCaseViewData(caseResponse, CASE_TYPES.SERVICE_SUPPORT);

    expect(mapServiceSupportCaseToViewData).toHaveBeenCalledWith(
      caseResponse,
      CASE_TYPES.SERVICE_SUPPORT
    );
    expect(result.caseType).toBe(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE);
  });

  it("uses support ticket adapter for Support Ticket case type", () => {
    const caseResponse = { caseType: CASE_TYPES.SUPPORT_TICKET, data: {} };
    mapSupportTicketCaseToViewData.mockReturnValue({ caseType: CASE_TYPES.SUPPORT_TICKET });

    const result = mapCaseViewData(caseResponse, CASE_TYPES.SUPPORT_TICKET);

    expect(mapSupportTicketCaseToViewData).toHaveBeenCalledWith(caseResponse);
    expect(result.caseType).toBe(CASE_TYPES.SUPPORT_TICKET);
  });

  it("uses support ticket adapter when API case type is Support Case", () => {
    const caseResponse = { caseType: "Support Case", data: {} };
    mapSupportTicketCaseToViewData.mockReturnValue({ caseType: CASE_TYPES.SUPPORT_TICKET });

    const result = mapCaseViewData(caseResponse, "Support Case");

    expect(mapSupportTicketCaseToViewData).toHaveBeenCalledWith(caseResponse);
    expect(result.caseType).toBe(CASE_TYPES.SUPPORT_TICKET);
  });

  it("uses warranty mapper for explicit warranty claim case type", () => {
    const caseResponse = { caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM, data: {} };
    mapCaseResponseToFormData.mockReturnValue({ caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM });

    const result = mapCaseViewData(caseResponse, CASE_TYPES.DEALER_WARRANTY_CLAIM);

    expect(mapCaseResponseToFormData).toHaveBeenCalledWith(caseResponse);
    expect(result.caseType).toBe(CASE_TYPES.DEALER_WARRANTY_CLAIM);
  });

  it("falls back to warranty mapper for unknown case types", () => {
    const caseResponse = { caseType: "Some Unknown Type", data: {} };
    mapCaseResponseToFormData.mockReturnValue({ caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM });

    const result = mapCaseViewData(caseResponse, "Some Unknown Type");

    expect(mapCaseResponseToFormData).toHaveBeenCalledWith(caseResponse);
    expect(result.caseType).toBe(CASE_TYPES.DEALER_WARRANTY_CLAIM);
  });

  it("uses the RMA mapper for an explicit RMA Repair case type", () => {
    const caseResponse = { caseType: CASE_TYPES.RMA_REPAIR, data: {} };
    mapRmaCaseResponseToFormData.mockReturnValue({ caseType: CASE_TYPES.RMA_REPAIR });

    const result = mapCaseViewData(caseResponse, CASE_TYPES.RMA_REPAIR);

    expect(mapRmaCaseResponseToFormData).toHaveBeenCalledWith(caseResponse);
    expect(result.caseType).toBe(CASE_TYPES.RMA_REPAIR);
  });

  it("uses the RMA mapper for an explicit RMA Replacement case type", () => {
    const caseResponse = { caseType: CASE_TYPES.RMA_REPLACEMENT, data: {} };
    mapRmaCaseResponseToFormData.mockReturnValue({ caseType: CASE_TYPES.RMA_REPLACEMENT });

    const result = mapCaseViewData(caseResponse, CASE_TYPES.RMA_REPLACEMENT);

    expect(mapRmaCaseResponseToFormData).toHaveBeenCalledWith(caseResponse);
    expect(result.caseType).toBe(CASE_TYPES.RMA_REPLACEMENT);
  });

  it("uses the RMA mapper when only the response payload reports an RMA case type", () => {
    const caseResponse = { caseType: CASE_TYPES.RMA_REPAIR, data: {} };
    mapRmaCaseResponseToFormData.mockReturnValue({ caseType: CASE_TYPES.RMA_REPAIR });

    const result = mapCaseViewData(caseResponse, undefined);

    expect(mapRmaCaseResponseToFormData).toHaveBeenCalledWith(caseResponse);
    expect(result.caseType).toBe(CASE_TYPES.RMA_REPAIR);
  });

  it("uses the Upgrade mapper for an explicit RMA Upgrade case type", () => {
    mapRmaCaseResponseToFormData.mockClear();
    mapRmaUpgradeCaseResponseToFormData.mockClear();

    const caseResponse = { caseType: CASE_TYPES.RMA_UPGRADE, data: {} };
    mapRmaUpgradeCaseResponseToFormData.mockReturnValue({ caseType: CASE_TYPES.RMA_UPGRADE });

    const result = mapCaseViewData(caseResponse, CASE_TYPES.RMA_UPGRADE);

    expect(mapRmaUpgradeCaseResponseToFormData).toHaveBeenCalledWith(caseResponse);
    expect(mapRmaCaseResponseToFormData).not.toHaveBeenCalled();
    expect(result.caseType).toBe(CASE_TYPES.RMA_UPGRADE);
  });
});
