import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useDrafts } from "./useDrafts";
import DraftsService from "../../../../../services/CaseManagementServices/draftsService";

vi.mock("../../../../../services/CaseManagementServices/draftsService", () => ({
  default: {
    getUserDrafts: vi.fn(),
  },
}));

describe("useDrafts - refreshFailedDrafts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    DraftsService.getUserDrafts.mockResolvedValue({
      drafts: [
        {
          draftId: "DRAFT-OK",
          submissionStatus: "submitting",
          subject: "Still submitting",
          updatedDate: "2026-01-01T00:00:00Z",
        },
        {
          draftId: "DRAFT-FAILED-1",
          submissionStatus: "draft",
          subject: "Failed and reloaded",
          updatedDate: "2026-01-02T00:00:00Z",
        },
      ],
    });
  });

  it("should patch only failed draft rows and leave other rows unchanged", async () => {
    const { result } = renderHook(() => useDrafts());

    await waitFor(() => {
      expect(result.current.tableData).toHaveLength(2);
    });

    DraftsService.getUserDrafts.mockResolvedValue({
      drafts: [
        {
          draftId: "DRAFT-OK",
          submissionStatus: "draft",
          subject: "Would change if full refresh",
          updatedDate: "2026-01-03T00:00:00Z",
        },
        {
          draftId: "DRAFT-FAILED-1",
          submissionStatus: "draft",
          subject: "Failed and reloaded",
          updatedDate: "2026-01-04T00:00:00Z",
        },
      ],
    });

    let updated;
    await act(async () => {
      updated = await result.current.refreshFailedDrafts(["DRAFT-FAILED-1"]);
    });

    expect(updated).toBe(true);

    const okRow = result.current.tableData.find((row) => row.draftId === "DRAFT-OK");
    const failedRow = result.current.tableData.find((row) => row.draftId === "DRAFT-FAILED-1");

    expect(okRow.isSubmitting).toBe(true);
    expect(okRow.subject).toBe("Still submitting");
    expect(failedRow.isSubmitting).toBe(false);
    expect(failedRow.subject).toBe("Failed and reloaded");
    expect(result.current.loading).toBe(false);
  });

  it("should return false when none of the failed ids are in the reload response", async () => {
    const { result } = renderHook(() => useDrafts());

    await waitFor(() => {
      expect(result.current.tableData.length).toBeGreaterThan(0);
    });

    DraftsService.getUserDrafts.mockResolvedValue({
      drafts: [
        {
          draftId: "DRAFT-OK",
          submissionStatus: "submitting",
          subject: "Still submitting",
          updatedDate: "2026-01-01T00:00:00Z",
        },
      ],
    });

    let updated;
    await act(async () => {
      updated = await result.current.refreshFailedDrafts(["DRAFT-MISSING"]);
    });

    expect(updated).toBe(false);
    expect(result.current.tableData.find((row) => row.draftId === "DRAFT-OK").isSubmitting).toBe(
      true
    );
  });

  it("should return false for empty failedDraftIds without calling the API again after mount", async () => {
    const { result } = renderHook(() => useDrafts());

    await waitFor(() => {
      expect(DraftsService.getUserDrafts).toHaveBeenCalledTimes(1);
    });

    let updated;
    await act(async () => {
      updated = await result.current.refreshFailedDrafts([]);
    });

    expect(updated).toBe(false);
    expect(DraftsService.getUserDrafts).toHaveBeenCalledTimes(1);
  });

  it("should keep refresh callbacks stable across re-renders", async () => {
    const { result, rerender } = renderHook(() => useDrafts());

    await waitFor(() => {
      expect(result.current.tableData).toHaveLength(2);
    });

    const firstRefresh = result.current.refresh;
    const firstRefreshFailed = result.current.refreshFailedDrafts;

    rerender();

    expect(result.current.refresh).toBe(firstRefresh);
    expect(result.current.refreshFailedDrafts).toBe(firstRefreshFailed);
  });
});
