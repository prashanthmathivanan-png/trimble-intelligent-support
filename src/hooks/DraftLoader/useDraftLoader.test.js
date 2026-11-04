import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDraftLoader } from "./useDraftLoader";
import { DraftsService } from "../../services/CaseManagementServices/draftsService";
import { getDraftResponseMapper } from "../../services/DataMappers/resolver";

vi.mock("../../services/CaseManagementServices/draftsService");
vi.mock("../../services/DataMappers/resolver");

describe("useDraftLoader (shared)", () => {
  const mockMapDraftResponseToFormData = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    getDraftResponseMapper.mockReturnValue(mockMapDraftResponseToFormData);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes with isLoadingDraft as false", () => {
    const { result } = renderHook(() => useDraftLoader());

    expect(result.current.isLoadingDraft).toBe(false);
  });

  it("returns a loadDraft function and isLoadingDraft boolean", () => {
    const { result } = renderHook(() => useDraftLoader());

    expect(typeof result.current.loadDraft).toBe("function");
    expect(typeof result.current.isLoadingDraft).toBe("boolean");
  });

  it("loads a draft successfully and returns mapped form data", async () => {
    const mockDraftResponse = {
      data: { draftId: "draft123", caseType: "Support Ticket" },
      attachments: [{ attachmentId: "att1", fileName: "file.pdf" }],
    };
    const mockFormData = { basicInformation: { businessSector: "Geospatial" } };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapDraftResponseToFormData.mockReturnValue(mockFormData);

    const { result } = renderHook(() => useDraftLoader());

    const response = await result.current.loadDraft("draft123");

    expect(DraftsService.getDraftById).toHaveBeenCalledWith("draft123");
    expect(mockMapDraftResponseToFormData).toHaveBeenCalledWith(
      { ...mockDraftResponse.data, caseType: "Support Ticket" },
      mockDraftResponse.attachments
    );
    expect(response).toEqual({ success: true, error: null, data: mockFormData });
  });

  it("passes an empty array when the draft has no attachments", async () => {
    const mockDraftResponse = { data: { draftId: "draft123" }, attachments: [] };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapDraftResponseToFormData.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123");

    expect(mockMapDraftResponseToFormData).toHaveBeenCalledWith(
      { ...mockDraftResponse.data, caseType: "" },
      []
    );
  });

  it("passes all attachments when the draft has multiple", async () => {
    const attachments = [
      { attachmentId: "att1", fileName: "file1.pdf" },
      { attachmentId: "att2", fileName: "file2.pdf" },
    ];
    const mockDraftResponse = { data: { draftId: "draft123" }, attachments };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapDraftResponseToFormData.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123");

    expect(mockMapDraftResponseToFormData).toHaveBeenCalledWith(
      { ...mockDraftResponse.data, caseType: "" },
      attachments
    );
  });

  it("sets isLoadingDraft to true while loading and false when done", async () => {
    let resolve;
    const deferred = new Promise((res) => {
      resolve = res;
    });

    DraftsService.getDraftById.mockImplementation(() => deferred);
    mockMapDraftResponseToFormData.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());

    const loadPromise = result.current.loadDraft("draft123");

    await waitFor(() => expect(result.current.isLoadingDraft).toBe(true));

    resolve({ data: { draftId: "draft123" }, attachments: [] });
    await loadPromise;

    await waitFor(() => expect(result.current.isLoadingDraft).toBe(false));
  });

  it("throws and resets isLoadingDraft on API error", async () => {
    const loadError = new Error("Draft not found");
    DraftsService.getDraftById.mockRejectedValue(loadError);

    const { result } = renderHook(() => useDraftLoader());

    await expect(result.current.loadDraft("draft123")).rejects.toThrow("Draft not found");

    await waitFor(() => expect(result.current.isLoadingDraft).toBe(false));
  });

  it("resets isLoadingDraft even when the caller swallows the error", async () => {
    DraftsService.getDraftById.mockRejectedValue(new Error("Load failed"));

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123").catch(() => {});

    await waitFor(() => expect(result.current.isLoadingDraft).toBe(false));
  });
});
