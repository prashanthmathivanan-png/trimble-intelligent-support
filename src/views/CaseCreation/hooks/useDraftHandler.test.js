import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDraftHandler } from "./useDraftHandler";
import { DraftsService } from "../../../services/CaseManagementServices/draftsService";
import { AttachmentService } from "../../../services/AttachmentService/attachmentService";
import { CASE_TYPES } from "../../../enums/caseTypes";

vi.mock("../../../services/CaseManagementServices/draftsService");
vi.mock("../../../services/AttachmentService/attachmentService");

describe("WarrantyClaim useDraftHandler", () => {
  const mockFormData = {
    productInformation: { serialNumber: "SN123" },
    problemDescription: { description: "Test issue" },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults caseType to Dealer Warranty Claim", async () => {
    DraftsService.createDraft.mockResolvedValue({
      data: { draftId: "draft123" },
    });

    const { result } = renderHook(() => useDraftHandler(mockFormData, null));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM,
      draftData: mockFormData,
    });
  });

  it("deletes attachments from problemDescription and expenses", async () => {
    const formDataWithDeleted = {
      ...mockFormData,
      problemDescription: {
        ...mockFormData.problemDescription,
        deletedAttachmentIds: ["att1", "att2"],
      },
      expenses: {
        deletedAttachmentIds: ["att3"],
      },
    };

    DraftsService.createDraft.mockResolvedValue({
      data: { draftId: "draft123" },
    });
    AttachmentService.deleteAttachment.mockResolvedValue({ success: true });

    const { result } = renderHook(() => useDraftHandler(formDataWithDeleted, null));

    let response;
    await act(async () => {
      response = await result.current.saveDraft();
    });

    expect(AttachmentService.deleteAttachment).toHaveBeenCalledTimes(3);
    expect(response.successfullyDeletedIds).toHaveLength(3);
  });

  it("uploads files from problemDescription", async () => {
    const file1 = new File(["content"], "test1.pdf", { type: "application/pdf" });
    const formDataWithFiles = {
      ...mockFormData,
      problemDescription: { files: [file1] },
    };

    DraftsService.createDraft.mockResolvedValue({
      data: { draftId: "draft123" },
    });
    AttachmentService.uploadSectionFiles.mockResolvedValue(1);

    const { result } = renderHook(() => useDraftHandler(formDataWithFiles, null));

    let response;
    await act(async () => {
      response = await result.current.saveDraft();
    });

    expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith({
      draftId: "draft123",
      sectionName: "problemDescription",
      sectionLabel: "Problem Description",
      files: [file1],
    });
    expect(response.filesUploaded.problemDescription).toBe(1);
  });

  it("uploads files from expenses chargesTable as per-charge sections", async () => {
    const file1 = new File(["content"], "expense.pdf", { type: "application/pdf" });
    const formDataWithExpenses = {
      ...mockFormData,
      expenses: {
        chargesTable: [
          { description: "Charge 1", attachments: [file1] },
          { description: "Charge 2", attachments: file1 },
        ],
      },
    };

    DraftsService.createDraft.mockResolvedValue({
      data: { draftId: "draft123" },
    });
    AttachmentService.uploadSectionFiles.mockResolvedValue(1);

    const { result } = renderHook(() => useDraftHandler(formDataWithExpenses, null));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledTimes(2);
    expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith({
      draftId: "draft123",
      sectionName: "expense0",
      sectionLabel: "Expense 1",
      files: [file1],
    });
    expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith({
      draftId: "draft123",
      sectionName: "expense1",
      sectionLabel: "Expense 2",
      files: [file1],
    });
  });
});

describe("RMA useDraftHandler case-type flip", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("saves the draft with the static caseType when no DOA flip has occurred", async () => {
    DraftsService.createDraft.mockResolvedValue({ data: { draftId: "rma-draft-1" } });

    const formData = {
      rmaProductInformation: { partNumber: "PN-1" },
      rmaCaseType: { outOfBoxFailure: false },
    };

    const { result } = renderHook(() => useDraftHandler(formData, null, CASE_TYPES.RMA_REPAIR));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.RMA_REPAIR,
      draftData: formData,
    });
  });

  it("saves the draft against the DOA-resolved caseType, not the static one the form opened with", async () => {
    DraftsService.updateDraft.mockResolvedValue({});

    const formData = {
      rmaProductInformation: {
        partNumber: "PN-1",
        resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
      },
      rmaCaseType: { outOfBoxFailure: true, doaFlipped: true },
    };

    const { result } = renderHook(() =>
      useDraftHandler(formData, "draft-42", CASE_TYPES.RMA_REPAIR)
    );

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.updateDraft).toHaveBeenCalledWith({
      draftId: "draft-42",
      caseType: CASE_TYPES.RMA_REPLACEMENT,
      draftData: formData,
    });
  });

  it("does not apply the caseType-flip logic to non-RMA case types", async () => {
    DraftsService.createDraft.mockResolvedValue({ data: { draftId: "warranty-draft-1" } });

    const formData = {
      productInformation: { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
    };

    const { result } = renderHook(() =>
      useDraftHandler(formData, null, CASE_TYPES.DEALER_WARRANTY_CLAIM)
    );

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM,
      draftData: formData,
    });
  });

  it("saves against the selected Misshipment type instead of the route Repair type", async () => {
    DraftsService.createDraft.mockResolvedValue({ data: { draftId: "rma-draft-2" } });

    const formData = {
      rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
      rmaCaseType: {
        selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
        resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
      },
    };

    const { result } = renderHook(() => useDraftHandler(formData, null, CASE_TYPES.RMA_REPAIR));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.RMA_MISSHIPMENT,
      draftData: formData,
    });
  });

  it("saves against the selected Sales Return type instead of the route Repair type", async () => {
    DraftsService.createDraft.mockResolvedValue({ data: { draftId: "rma-draft-4" } });

    const formData = {
      rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN },
      rmaCaseType: {
        selectedCaseType: CASE_TYPES.RMA_SALES_RETURN,
        resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
      },
    };

    const { result } = renderHook(() => useDraftHandler(formData, null, CASE_TYPES.RMA_REPAIR));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.RMA_SALES_RETURN,
      draftData: formData,
    });
  });

  it("saves against the selected Replacement type before DOA fills resolvedCaseType", async () => {
    DraftsService.updateDraft.mockResolvedValue({});

    const formData = {
      rmaProductInformation: { resolvedCaseType: "" },
      rmaCaseType: {
        selectedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        resolvedCaseType: "",
      },
    };

    const { result } = renderHook(() =>
      useDraftHandler(formData, "draft-43", CASE_TYPES.RMA_REPAIR)
    );

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.updateDraft).toHaveBeenCalledWith({
      draftId: "draft-43",
      caseType: CASE_TYPES.RMA_REPLACEMENT,
      draftData: formData,
    });
  });

  it("uses rmaProductInformation when rmaCaseType.resolvedCaseType is blank during hydration", async () => {
    DraftsService.createDraft.mockResolvedValue({ data: { draftId: "rma-draft-3" } });

    const formData = {
      rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
      rmaCaseType: { resolvedCaseType: "" },
    };

    const { result } = renderHook(() => useDraftHandler(formData, null, CASE_TYPES.RMA_REPAIR));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.RMA_MISSHIPMENT,
      draftData: formData,
    });
  });

  it("canonicalizes the Misshipment alias before persisting the draft", async () => {
    DraftsService.createDraft.mockResolvedValue({ data: { draftId: "rma-draft-4" } });

    const formData = {
      rmaCaseType: {
        selectedCaseType: "RMA Mis-Shipment",
        resolvedCaseType: "RMA Mis-Shipment",
      },
    };

    const { result } = renderHook(() => useDraftHandler(formData, null, CASE_TYPES.RMA_REPAIR));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.RMA_MISSHIPMENT,
      draftData: formData,
    });
  });

  it("does not force Upgrade when route opened as Upgrade but user switched to Repair", async () => {
    DraftsService.updateDraft.mockResolvedValue({});

    const formData = {
      productInformation: { resolvedCaseType: "" },
      rmaCaseType: {
        selectedCaseType: CASE_TYPES.RMA_REPAIR,
        resolvedCaseType: "",
      },
    };

    const { result } = renderHook(() =>
      useDraftHandler(formData, "draft-44", CASE_TYPES.RMA_UPGRADE)
    );

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.updateDraft).toHaveBeenCalledWith({
      draftId: "draft-44",
      caseType: CASE_TYPES.RMA_REPAIR,
      draftData: formData,
    });
  });

  it("persists Upgrade when the current RMA selection is still Upgrade", async () => {
    DraftsService.createDraft.mockResolvedValue({ data: { draftId: "rma-draft-upgrade-1" } });

    const formData = {
      productInformation: { resolvedCaseType: CASE_TYPES.RMA_UPGRADE },
      rmaCaseType: {
        selectedCaseType: CASE_TYPES.RMA_UPGRADE,
        resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
      },
    };

    const { result } = renderHook(() => useDraftHandler(formData, null, CASE_TYPES.RMA_UPGRADE));

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(DraftsService.createDraft).toHaveBeenCalledWith({
      caseType: CASE_TYPES.RMA_UPGRADE,
      draftData: formData,
    });
  });
});
