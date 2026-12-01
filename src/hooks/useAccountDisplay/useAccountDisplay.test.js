import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useAccountDisplay } from "./useAccountDisplay";

vi.mock("../../utils/PermissionUtils/perm-utils", () => ({
  checkPermissions: vi.fn().mockResolvedValue({}),
  getUserAccountId: vi.fn().mockReturnValue("ACC-1"),
  getAccountDisplayName: vi.fn().mockReturnValue(null),
  getAccountLogoUrl: vi.fn().mockReturnValue(null),
}));

vi.mock("../../services/AccountManagementServices/technicianManagementService", () => ({
  default: {
    getDistributorPartners: vi.fn().mockResolvedValue({
      data: [{ name: "Geo Survey Partners" }],
    }),
  },
}));

describe("useAccountDisplay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resolves company name from distributor partners", async () => {
    const { result } = renderHook(() => useAccountDisplay());

    await waitFor(() => {
      expect(result.current.companyName).toBe("Geo Survey Partners");
    });
  });
});