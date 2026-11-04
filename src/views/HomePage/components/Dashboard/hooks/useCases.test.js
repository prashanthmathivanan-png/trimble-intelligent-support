import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useCases } from "./useCases";

vi.mock("../../../../../services/CaseManagementServices/casesService", () => ({
  CasesService: {
    getCases: vi.fn(),
  },
}));

vi.mock("../utils/caseTransformer", () => ({
  transformCasesToTableData: vi.fn((cases) => cases),
}));

vi.mock("../utils/caseOperations", () => ({
  buildCaseFilters: vi.fn(() => ({})),
}));

import { CasesService } from "../../../../../services/CaseManagementServices/casesService";
import { transformCasesToTableData } from "../utils/caseTransformer";

describe("useCases - softRefresh", () => {
  const defaultFilters = { status: "all" };
  const defaultSearchTerm = "";
  const defaultSortKey = "newest";

  beforeEach(() => {
    vi.clearAllMocks();
    CasesService.getCases.mockResolvedValue({
      cases: [],
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockImplementation((cases) => cases);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should expose softRefresh in the return value", () => {
    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, false)
    );

    expect(result.current.softRefresh).toBeDefined();
    expect(typeof result.current.softRefresh).toBe("function");
  });

  it("should update table data on softRefresh without requiredCaseNumbers", async () => {
    const initialCases = [{ caseNumber: "INIT-001", status: "Open" }];
    CasesService.getCases.mockResolvedValueOnce({
      cases: initialCases,
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockReturnValueOnce(initialCases);

    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, true)
    );

    await waitFor(() => {
      expect(result.current.data).toEqual(initialCases);
    });

    const mockCases = [
      { caseNumber: "CASE-001", status: "Open" },
      { caseNumber: "CASE-002", status: "Closed" },
    ];
    CasesService.getCases.mockResolvedValueOnce({
      cases: mockCases,
      pagination: { nextCursor: "cursor-1", hasNext: true },
    });
    transformCasesToTableData.mockReturnValueOnce(mockCases);

    let returned;
    await act(async () => {
      returned = await result.current.softRefresh();
    });

    expect(returned).toBe(true);
    expect(result.current.data).toEqual(mockCases);
    expect(result.current.hasNext).toBe(true);
  });

  it("should update table data when requiredCaseNumbers are ALL present in response", async () => {
    const mockCases = [
      { caseNumber: "CASE-001", status: "Open" },
      { caseNumber: "CASE-002", status: "Closed" },
    ];
    CasesService.getCases.mockResolvedValue({
      cases: mockCases,
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockReturnValue(mockCases);

    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, true)
    );

    await act(async () => {
      await result.current.softRefresh({
        requiredCaseNumbers: ["CASE-001"],
      });
    });

    expect(result.current.data).toEqual(mockCases);
  });

  it("should NOT update table data when requiredCaseNumbers are missing from response", async () => {
    const initialCases = [{ caseNumber: "INITIAL-001", status: "Open" }];
    CasesService.getCases.mockResolvedValueOnce({
      cases: initialCases,
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockReturnValueOnce(initialCases);

    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, true)
    );

    await waitFor(() => {
      expect(result.current.data).toEqual(initialCases);
    });

    const newCases = [
      { caseNumber: "CASE-001", status: "Open" },
      { caseNumber: "CASE-002", status: "Closed" },
    ];
    CasesService.getCases.mockResolvedValueOnce({
      cases: newCases,
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockReturnValueOnce(newCases);

    let returned;
    await act(async () => {
      returned = await result.current.softRefresh({
        requiredCaseNumbers: ["CASE-999"],
      });
    });

    expect(returned).toBe(false);
    expect(result.current.data).toEqual(initialCases);
  });

  it("should NOT update when only some requiredCaseNumbers are present", async () => {
    const initialCases = [{ caseNumber: "INITIAL-001", status: "Open" }];
    CasesService.getCases.mockResolvedValueOnce({
      cases: initialCases,
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockReturnValueOnce(initialCases);

    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, true)
    );

    await waitFor(() => {
      expect(result.current.data).toEqual(initialCases);
    });

    const newCases = [
      { caseNumber: "CASE-001", status: "Open" },
      { caseNumber: "CASE-002", status: "Closed" },
    ];
    CasesService.getCases.mockResolvedValueOnce({
      cases: newCases,
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockReturnValueOnce(newCases);

    await act(async () => {
      await result.current.softRefresh({
        requiredCaseNumbers: ["CASE-001", "CASE-999"],
      });
    });

    expect(result.current.data).toEqual(initialCases);
  });

  it("should not show loading state during softRefresh", async () => {
    CasesService.getCases.mockResolvedValueOnce({
      cases: [],
      pagination: { nextCursor: null, hasNext: false },
    });

    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, true)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    CasesService.getCases.mockImplementationOnce(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                cases: [{ caseNumber: "NEW-001" }],
                pagination: { nextCursor: null, hasNext: false },
              }),
            100
          )
        )
    );

    let softRefreshPromise;
    act(() => {
      softRefreshPromise = result.current.softRefresh();
    });

    expect(result.current.loading).toBe(false);

    await act(async () => {
      await softRefreshPromise;
    });
  });

  it("should silently keep current data on API failure", async () => {
    const initialCases = [{ caseNumber: "EXISTING-001", status: "Open" }];
    CasesService.getCases.mockResolvedValueOnce({
      cases: initialCases,
      pagination: { nextCursor: null, hasNext: false },
    });
    transformCasesToTableData.mockReturnValueOnce(initialCases);

    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, true)
    );

    await act(async () => {
      await result.current.softRefresh();
    });

    expect(result.current.data).toEqual(initialCases);

    CasesService.getCases.mockRejectedValueOnce(new Error("Network error"));

    await act(async () => {
      await result.current.softRefresh();
    });

    expect(result.current.data).toEqual(initialCases);
    expect(result.current.error).toBeNull();
  });

  it("should skip softRefresh if already loading", async () => {
    let resolveFirst;
    CasesService.getCases.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        })
    );

    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, true)
    );

    // Wait for initial fetch to start (uses loadingRef)
    expect(CasesService.getCases).toHaveBeenCalledTimes(1);

    // softRefresh while initial fetch is in progress should be skipped
    let returned;
    await act(async () => {
      returned = await result.current.softRefresh();
    });

    expect(returned).toBe(false);
    expect(CasesService.getCases).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst({
        cases: [],
        pagination: { nextCursor: null, hasNext: false },
      });
    });
  });

  it("should return false from softRefresh when enabled is false", async () => {
    const { result } = renderHook(() =>
      useCases(defaultFilters, defaultSearchTerm, defaultSortKey, false)
    );

    let returned;
    await act(async () => {
      returned = await result.current.softRefresh();
    });

    expect(returned).toBe(false);
    expect(CasesService.getCases).not.toHaveBeenCalled();
  });
});
