import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDraftLoader } from "./useDraftLoader";
import { DraftsService } from "../../../services/CaseManagementServices/draftsService";
import { mapDraftResponseToFormData } from "../../../services/DataMappers/draftDataMapper";

vi.mock("../../../services/CaseManagementServices/draftsService");
vi.mock("../../../services/DataMappers/draftDataMapper");

describe("useDraftLoader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should initialize with isLoadingDraft as false", () => {
    const { result } = renderHook(() => useDraftLoader());

    expect(result.current.isLoadingDraft).toBe(false);
  });

  it("should load draft successfully", async () => {
    const mockDraftResponse = {
      data: {
        draftId: "draft123",
        caseType: "Dealer Warranty Claim",
      },
      attachments: [{ attachmentId: "att1", fileName: "file.pdf" }],
    };

    const mockFormData = {
      productInformation: { serialNumber: "SN123" },
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mapDraftResponseToFormData.mockReturnValue(mockFormData);

    const { result } = renderHook(() => useDraftLoader());

    const response = await result.current.loadDraft("draft123");

    expect(DraftsService.getDraftById).toHaveBeenCalledWith("draft123");
    expect(mapDraftResponseToFormData).toHaveBeenCalledWith(
      mockDraftResponse.data,
      mockDraftResponse.attachments,
    );
    expect(response.success).toBe(true);
    expect(response.error).toBeNull();
    expect(response.data).toBe(mockFormData);
  });

  it("should set loading state during draft load", async () => {
    DraftsService.getDraftById.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                data: { draftId: "draft123" },
                attachments: [],
              }),
            100,
          ),
        ),
    );
    mapDraftResponseToFormData.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());

    const loadPromise = result.current.loadDraft("draft123");

    await waitFor(() => {
      expect(result.current.isLoadingDraft).toBe(true);
    });

    await loadPromise;

    await waitFor(() => {
      expect(result.current.isLoadingDraft).toBe(false);
    });
  });

  it("should handle draft loading error", async () => {
    const loadError = new Error("Draft not found");
    DraftsService.getDraftById.mockRejectedValue(loadError);

    const { result } = renderHook(() => useDraftLoader());

    await expect(result.current.loadDraft("draft123")).rejects.toThrow(
      "Draft not found",
    );

    expect(console.error).toHaveBeenCalledWith(
      "Draft Loading Failed:",
      "Draft not found",
    );
    expect(result.current.isLoadingDraft).toBe(false);
  });

  it("should reset loading state on error", async () => {
    DraftsService.getDraftById.mockRejectedValue(new Error("Load failed"));

    const { result } = renderHook(() => useDraftLoader());

    try {
      await result.current.loadDraft("draft123");
    } catch (error) {
      // Expected error
    }

    await waitFor(() => {
      expect(result.current.isLoadingDraft).toBe(false);
    });
  });

  it("should handle draft with no attachments", async () => {
    const mockDraftResponse = {
      data: { draftId: "draft123" },
      attachments: [],
    };

    const mockFormData = {
      productInformation: { serialNumber: "SN123" },
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mapDraftResponseToFormData.mockReturnValue(mockFormData);

    const { result } = renderHook(() => useDraftLoader());

    const response = await result.current.loadDraft("draft123");

    expect(mapDraftResponseToFormData).toHaveBeenCalledWith(
      mockDraftResponse.data,
      [],
    );
    expect(response.success).toBe(true);
  });

  it("should handle draft with multiple attachments", async () => {
    const mockDraftResponse = {
      data: { draftId: "draft123" },
      attachments: [
        { attachmentId: "att1", fileName: "file1.pdf" },
        { attachmentId: "att2", fileName: "file2.pdf" },
      ],
    };

    const mockFormData = {
      productInformation: { serialNumber: "SN123" },
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mapDraftResponseToFormData.mockReturnValue(mockFormData);

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123");

    expect(mapDraftResponseToFormData).toHaveBeenCalledWith(
      mockDraftResponse.data,
      mockDraftResponse.attachments,
    );
  });

  it("should return loadDraft function", () => {
    const { result } = renderHook(() => useDraftLoader());

    expect(typeof result.current.loadDraft).toBe("function");
  });

  it("should return isLoadingDraft state", () => {
    const { result } = renderHook(() => useDraftLoader());

    expect(typeof result.current.isLoadingDraft).toBe("boolean");
  });
});
