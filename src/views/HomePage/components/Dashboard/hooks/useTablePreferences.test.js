import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useTablePreferences } from "./useTablePreferences";
import { DASHBOARD_SCOPES } from "../utils/dashboardScopeUtils";
import TablePreferencesService, {
  TABLE_PREFERENCES_UPDATED,
} from "../../../../../services/TablePreferencesService/tablePreferencesService";

vi.mock("../../../../../services/TablePreferencesService/tablePreferencesService", async () => {
  const actual = await vi.importActual(
    "../../../../../services/TablePreferencesService/tablePreferencesService"
  );
  return {
    ...actual,
    default: {
      load: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn(),
    },
  };
});

const columns = [{ id: "caseNumber", header: "Case" }];

describe("useTablePreferences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("defaults analytics on and scope to me", async () => {
    const { result } = renderHook(() => useTablePreferences(columns));
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.prefs.showAnalytics).toBe(true);
    expect(result.current.prefs.dashboardScope).toBe(DASHBOARD_SCOPES.ME);
  });

  it("persists dashboard scope updates", async () => {
    const { result } = renderHook(() => useTablePreferences(columns));
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      result.current.setDashboardScope(DASHBOARD_SCOPES.COMPANY);
    });
    expect(result.current.prefs.dashboardScope).toBe(DASHBOARD_SCOPES.COMPANY);
    expect(TablePreferencesService.save).toHaveBeenCalled();
  });

  it("syncs scope from preferences update events", async () => {
    const { result } = renderHook(() => useTablePreferences(columns));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      window.dispatchEvent(
        new CustomEvent(TABLE_PREFERENCES_UPDATED, {
          detail: {
            scope: "casesTable",
            userId: "anonymous",
            preferences: {
              columnOrder: ["caseNumber"],
              hiddenColumns: [],
              pinFirstColumn: false,
              density: "comfortable",
              showAnalytics: true,
              dashboardScope: DASHBOARD_SCOPES.COMPANY,
              views: [],
              activeViewId: null,
            },
          },
        })
      );
    });

    await waitFor(() => {
      expect(result.current.prefs.dashboardScope).toBe(DASHBOARD_SCOPES.COMPANY);
    });
  });

  it("preserves dashboard scope when layout is reset", async () => {
    const { result } = renderHook(() => useTablePreferences(columns));
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      result.current.setDashboardScope(DASHBOARD_SCOPES.COMPANY);
    });
    act(() => {
      result.current.resetLayout();
    });
    expect(result.current.prefs.dashboardScope).toBe(DASHBOARD_SCOPES.COMPANY);
  });
});