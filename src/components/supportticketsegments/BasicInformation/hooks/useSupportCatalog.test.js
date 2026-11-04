import { renderHook, waitFor } from "@testing-library/react";
import { useSupportCatalog } from "./useSupportCatalog";
import { CasesService } from "../../../../services/CaseManagementServices/casesService";

vi.mock("../../../../services/CaseManagementServices/casesService", () => ({
  CasesService: {
    getSupportCatalog: vi.fn(),
  },
}));

describe("useSupportCatalog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads catalog items on mount", async () => {
    const items = [{ catalogId: "c1", businessSectorLabel: "Geospatial" }];
    CasesService.getSupportCatalog.mockResolvedValue({ items });

    const { result } = renderHook(() => useSupportCatalog());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toEqual(items);
    expect(result.current.error).toBeNull();
  });

  it("surfaces a fetch error and clears items", async () => {
    const error = new Error("Server error occurred while fetching the Support catalog");
    CasesService.getSupportCatalog.mockRejectedValue(error);

    const { result } = renderHook(() => useSupportCatalog());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBe(error);
  });

  it("does not fetch the catalog when enabled is false", () => {
    const { result } = renderHook(() => useSupportCatalog({ enabled: false }));

    expect(result.current.isLoading).toBe(false);
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBeNull();
    expect(CasesService.getSupportCatalog).not.toHaveBeenCalled();
  });
});
