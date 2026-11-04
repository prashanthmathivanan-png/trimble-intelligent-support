import { describe, it, expect, vi, beforeEach } from "vitest";
import { findCaseByNumber } from "./findCaseByNumber";
import { CasesService } from "../../../../../services/CaseManagementServices/casesService";

vi.mock("../../../../../services/CaseManagementServices/casesService", () => ({
  CasesService: {
    getCaseById: vi.fn(),
  },
}));

describe("findCaseByNumber", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns found false when caseNumber is empty", async () => {
    await expect(findCaseByNumber("")).resolves.toEqual({ found: false });
    await expect(findCaseByNumber(null)).resolves.toEqual({ found: false });
    expect(CasesService.getCaseById).not.toHaveBeenCalled();
  });

  it("returns found true when getCaseById succeeds", async () => {
    CasesService.getCaseById.mockResolvedValue({ caseNumber: "CASE-001" });

    await expect(findCaseByNumber("CASE-001")).resolves.toEqual({ found: true });
    expect(CasesService.getCaseById).toHaveBeenCalledWith("CASE-001");
  });

  it("returns found false when getCaseById fails (e.g. 404)", async () => {
    CasesService.getCaseById.mockRejectedValue(new Error("Case not found"));

    await expect(findCaseByNumber("CASE-404")).resolves.toEqual({ found: false });
  });
});
