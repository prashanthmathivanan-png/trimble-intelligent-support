import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDraftLoader } from "./useDraftLoader";
import { DraftsService } from "../../../services/CaseManagementServices/draftsService";
import { getDraftResponseMapper } from "../../../services/DataMappers/resolver";

vi.mock("../../../services/CaseManagementServices/draftsService");
vi.mock("../../../services/DataMappers/resolver");

describe("useDraftLoader", () => {
  let mockMapper;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockMapper = vi.fn();
    getDraftResponseMapper.mockReturnValue(mockMapper);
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
      caseType: "Dealer Warranty Claim",
      attachments: [{ attachmentId: "att1", fileName: "file.pdf" }],
    };

    const mockFormData = {
      productInformation: { serialNumber: "SN123" },
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapper.mockReturnValue(mockFormData);

    const { result } = renderHook(() => useDraftLoader());

    const response = await result.current.loadDraft("draft123", {
      caseType: "Dealer Warranty Claim",
    });

    expect(DraftsService.getDraftById).toHaveBeenCalledWith("draft123");
    expect(getDraftResponseMapper).toHaveBeenCalledWith("Dealer Warranty Claim", "");
    expect(mockMapper).toHaveBeenCalledWith(
      { ...mockDraftResponse.data, caseType: "Dealer Warranty Claim" },
      mockDraftResponse.attachments
    );
    expect(response.success).toBe(true);
    expect(response.error).toBeNull();
    expect(response.data).toBe(mockFormData);
  });

  it("should resolve caseType from response when not provided", async () => {
    const mockDraftResponse = {
      data: { draftId: "draft123" },
      caseType: "Service Support Case",
      recordType: "Administrative Assistance",
      attachments: [],
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapper.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123");

    expect(getDraftResponseMapper).toHaveBeenCalledWith(
      "Service Support Case",
      "Administrative Assistance"
    );
  });

  it("should fall back to routeType when recordType is missing", async () => {
    const mockDraftResponse = {
      data: { draftId: "draft123", routeType: "Repair Assistance" },
      caseType: "Service Support Case",
      attachments: [],
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapper.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());
    await result.current.loadDraft("draft123");

    expect(getDraftResponseMapper).toHaveBeenCalledWith(
      "Service Support Case",
      "Repair Assistance"
    );
  });

  it("should prefer caller-provided caseType over response", async () => {
    const mockDraftResponse = {
      data: { draftId: "draft123", caseType: "ResponseCaseType" },
      caseType: "ResponseCaseType",
      attachments: [],
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapper.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123", {
      caseType: "Dealer Warranty Claim",
      recordType: "SomeRecordType",
    });

    expect(getDraftResponseMapper).toHaveBeenCalledWith("Dealer Warranty Claim", "SomeRecordType");
  });

  it("should set loading state during draft load", async () => {
    let resolvePromise;
    const deferredPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });

    DraftsService.getDraftById.mockImplementation(() => deferredPromise);
    mockMapper.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());

    expect(result.current.isLoadingDraft).toBe(false);

    const loadPromise = result.current.loadDraft("draft123");

    await waitFor(() => {
      expect(result.current.isLoadingDraft).toBe(true);
    });

    resolvePromise({
      data: { draftId: "draft123" },
      attachments: [],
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

    await expect(result.current.loadDraft("draft123")).rejects.toThrow("Draft not found");

    expect(result.current.isLoadingDraft).toBe(false);
  });

  it("should reset loading state on error", async () => {
    DraftsService.getDraftById.mockRejectedValue(new Error("Load failed"));

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123").catch(() => {});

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
    mockMapper.mockReturnValue(mockFormData);

    const { result } = renderHook(() => useDraftLoader());

    const response = await result.current.loadDraft("draft123");

    expect(mockMapper).toHaveBeenCalledWith({ ...mockDraftResponse.data, caseType: "" }, []);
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
    mockMapper.mockReturnValue(mockFormData);

    const { result } = renderHook(() => useDraftLoader());

    await result.current.loadDraft("draft123");

    expect(mockMapper).toHaveBeenCalledWith(
      { ...mockDraftResponse.data, caseType: "" },
      mockDraftResponse.attachments
    );
  });

  it("should return loadDraft function", () => {
    const { result } = renderHook(() => useDraftLoader());

    expect(typeof result.current.loadDraft).toBe("function");
  });

  it("uses prefetched draft response and skips draft API call", async () => {
    const prefetchedDraftResponse = {
      data: {
        draftId: "draft123",
        caseType: "Service Support Case",
        routeType: "Repair Assistance",
      },
      attachments: [{ attachmentId: "att-1", fileName: "x.pdf" }],
    };

    mockMapper.mockReturnValue({ repairProductInfo: { partNumber: "PN-1" } });

    const { result } = renderHook(() => useDraftLoader());

    const response = await result.current.loadDraft("draft123", {
      prefetchedDraftResponse,
    });

    expect(DraftsService.getDraftById).not.toHaveBeenCalled();
    expect(getDraftResponseMapper).toHaveBeenCalledWith(
      "Service Support Case",
      "Repair Assistance"
    );
    expect(response.success).toBe(true);
  });

  it("should return isLoadingDraft state", () => {
    const { result } = renderHook(() => useDraftLoader());

    expect(typeof result.current.isLoadingDraft).toBe("boolean");
  });

  it("falls back to record-level caseType when data.caseType is an empty string", async () => {
    // data.caseType = "" is falsy — must not win over draftResponse.caseType via ??.
    // The RMA mapper stores resolvedCaseType from draftData.caseType, so a draft can
    // reopen without its saved Repair/Replacement classification when this falls through.
    const mockDraftResponse = {
      data: { draftId: "rma-draft", caseType: "" },
      caseType: "RMA Repair",
      attachments: [],
    };

    DraftsService.getDraftById.mockResolvedValue(mockDraftResponse);
    mockMapper.mockReturnValue({});

    const { result } = renderHook(() => useDraftLoader());
    await result.current.loadDraft("rma-draft");

    expect(mockMapper).toHaveBeenCalledWith(
      expect.objectContaining({ caseType: "RMA Repair" }),
      []
    );
  });
});
