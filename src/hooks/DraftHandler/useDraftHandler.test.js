import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDraftHandler } from "./useDraftHandler";
import { DraftsService } from "../../services/CaseManagementServices/draftsService";
import { AttachmentService } from "../../services/AttachmentService/attachmentService";

vi.mock("../../services/CaseManagementServices/draftsService");
vi.mock("../../services/AttachmentService/attachmentService");

describe("useDraftHandler (shared)", () => {
  const mockFormData = {
    sectionA: { description: "Test issue" },
  };

  const sectionConfig = {
    attachmentSections: ["sectionA", "sectionB"],
    buildFileSections: (formData) => [
      {
        name: "sectionA",
        label: "Section A",
        files: formData.sectionA?.files || [],
      },
      ...(formData.sectionB?.files
        ? [
            {
              name: "sectionB",
              label: "Section B",
              files: formData.sectionB.files,
            },
          ]
        : []),
    ],
  };

  const renderDraftHandler = (formData = mockFormData, draftId = null, caseType = "Test Case") =>
    renderHook(() => useDraftHandler(formData, draftId, caseType, sectionConfig));

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("saveDraft", () => {
    it("creates a new draft when no draftId is provided", async () => {
      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });

      const { result } = renderDraftHandler();

      expect(result.current.isLoading).toBe(false);

      const response = await result.current.saveDraft();

      expect(DraftsService.createDraft).toHaveBeenCalledWith({
        caseType: "Test Case",
        draftData: mockFormData,
      });
      expect(response.data.draftId).toBe("draft123");
    });

    it("updates an existing draft when draftId is provided", async () => {
      DraftsService.updateDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });

      const { result } = renderDraftHandler(mockFormData, "draft123");

      await result.current.saveDraft();

      expect(DraftsService.updateDraft).toHaveBeenCalledWith({
        draftId: "draft123",
        caseType: "Test Case",
        draftData: mockFormData,
      });
    });

    it("uses the latest draftId when it changes without formData changing", async () => {
      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      DraftsService.updateDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });

      const { result, rerender } = renderHook(
        ({ formData, draftId, caseType }) =>
          useDraftHandler(formData, draftId, caseType, sectionConfig),
        {
          initialProps: {
            formData: mockFormData,
            draftId: null,
            caseType: "Test Case",
          },
        }
      );

      await result.current.saveDraft();
      expect(DraftsService.createDraft).toHaveBeenCalledTimes(1);

      rerender({
        formData: mockFormData,
        draftId: "draft123",
        caseType: "Test Case",
      });

      await result.current.saveDraft();

      expect(DraftsService.updateDraft).toHaveBeenCalledWith({
        draftId: "draft123",
        caseType: "Test Case",
        draftData: mockFormData,
      });
    });

    it("collects and deletes attachments from configured attachmentSections", async () => {
      const formDataWithDeleted = {
        ...mockFormData,
        sectionA: {
          ...mockFormData.sectionA,
          deletedAttachmentIds: ["att1", "att2"],
        },
        sectionB: {
          deletedAttachmentIds: ["att3"],
        },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.deleteAttachment.mockResolvedValue({ success: true });

      const { result } = renderDraftHandler(formDataWithDeleted);

      const response = await result.current.saveDraft();

      expect(AttachmentService.deleteAttachment).toHaveBeenCalledTimes(3);
      expect(response.successfullyDeletedIds).toHaveLength(3);
    });

    it("deduplicates deleted attachment ids across sections", async () => {
      const formDataWithDeleted = {
        sectionA: { deletedAttachmentIds: ["att1", "att2"] },
        sectionB: { deletedAttachmentIds: ["att2", "att3"] },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.deleteAttachment.mockResolvedValue({ success: true });

      const { result } = renderDraftHandler(formDataWithDeleted);

      await result.current.saveDraft();

      expect(AttachmentService.deleteAttachment).toHaveBeenCalledTimes(3);
    });

    it("throws when attachment deletions fail", async () => {
      const formDataWithDeleted = {
        ...mockFormData,
        sectionA: {
          deletedAttachmentIds: ["att1", "att2"],
        },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.deleteAttachment
        .mockResolvedValueOnce({ success: true })
        .mockRejectedValueOnce(new Error("Delete failed"));

      const { result } = renderDraftHandler(formDataWithDeleted);

      await expect(result.current.saveDraft()).rejects.toThrow("attachment(s) failed to delete");
    });

    it("uploads files from sections returned by buildFileSections", async () => {
      const file1 = new File(["content"], "test1.pdf", { type: "application/pdf" });
      const formDataWithFiles = {
        ...mockFormData,
        sectionA: { files: [file1] },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockResolvedValue(1);

      const { result } = renderDraftHandler(formDataWithFiles);

      const response = await result.current.saveDraft();

      expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith({
        draftId: "draft123",
        sectionName: "sectionA",
        sectionLabel: "Section A",
        files: [file1],
      });
      expect(response.filesUploaded.sectionA).toBe(1);
    });

    it("filters out invalid files before upload", async () => {
      const validFile = new File(["content"], "valid.pdf", { type: "application/pdf" });
      const emptyFile = new File([], "empty.pdf", { type: "application/pdf" });
      const formDataWithFiles = {
        ...mockFormData,
        sectionA: {
          files: [validFile, emptyFile, null, undefined],
        },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockResolvedValue(1);

      const { result } = renderDraftHandler(formDataWithFiles);

      await result.current.saveDraft();

      expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith(
        expect.objectContaining({
          files: [validFile],
        })
      );
    });

    it("handles file upload errors gracefully without failing the draft save", async () => {
      const file1 = new File(["content"], "test.pdf", { type: "application/pdf" });
      const formDataWithFiles = {
        ...mockFormData,
        sectionA: { files: [file1] },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockRejectedValue(new Error("Upload failed"));

      const { result } = renderDraftHandler(formDataWithFiles);

      const response = await result.current.saveDraft();

      expect(response.data.draftId).toBe("draft123");
    });

    it("sets error state on draft save failure", async () => {
      const saveError = new Error("Save failed");
      DraftsService.createDraft.mockRejectedValue(saveError);

      const { result } = renderDraftHandler();

      await expect(result.current.saveDraft()).rejects.toThrow("Save failed");

      await waitFor(() => {
        expect(result.current.error).toBe(saveError);
        expect(result.current.isLoading).toBe(false);
      });
    });

    it("calculates total files uploaded across sections", async () => {
      const file1 = new File(["content1"], "test1.pdf", { type: "application/pdf" });
      const file2 = new File(["content2"], "test2.pdf", { type: "application/pdf" });
      const formDataWithFiles = {
        ...mockFormData,
        sectionA: { files: [file1] },
        sectionB: { files: [file2] },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockResolvedValue(1);

      const { result } = renderDraftHandler(formDataWithFiles);

      const response = await result.current.saveDraft();

      expect(response.filesUploaded.total).toBe(2);
      expect(response.filesUploaded.sectionA).toBe(1);
      expect(response.filesUploaded.sectionB).toBe(1);
    });

    it("skips attachment work when sectionConfig is empty", async () => {
      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });

      const { result } = renderHook(() => useDraftHandler(mockFormData, null, "Test Case", {}));

      const response = await result.current.saveDraft();

      expect(AttachmentService.deleteAttachment).not.toHaveBeenCalled();
      expect(AttachmentService.uploadSectionFiles).not.toHaveBeenCalled();
      expect(response.filesUploaded).toEqual({ total: 0 });
      expect(response.successfullyDeletedIds).toEqual([]);
    });
  });

  describe("deleteDraft", () => {
    it("deletes a draft successfully", async () => {
      DraftsService.deleteDraft.mockResolvedValue({ success: true });

      const { result } = renderDraftHandler(mockFormData, "draft123");

      const response = await result.current.deleteDraft();

      expect(DraftsService.deleteDraft).toHaveBeenCalledWith("draft123");
      expect(response).toBe(true);
      expect(result.current.isLoading).toBe(false);
    });

    it("throws when no draftId is provided", async () => {
      const { result } = renderDraftHandler(mockFormData, null);

      await expect(result.current.deleteDraft()).rejects.toThrow(
        "No draft ID provided for deletion"
      );
    });

    it("throws when draftId is an empty string", async () => {
      const { result } = renderDraftHandler(mockFormData, "");

      await expect(result.current.deleteDraft()).rejects.toThrow(
        "No draft ID provided for deletion"
      );
    });

    it("sets error state on deletion failure", async () => {
      const deleteError = new Error("Delete failed");
      DraftsService.deleteDraft.mockRejectedValue(deleteError);

      const { result } = renderDraftHandler(mockFormData, "draft123");

      await expect(result.current.deleteDraft()).rejects.toThrow("Delete failed");

      await waitFor(() => {
        expect(result.current.error).toBe(deleteError);
        expect(result.current.isLoading).toBe(false);
      });
    });
  });

  describe("loading state", () => {
    it("sets loading to true during save", async () => {
      DraftsService.createDraft.mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ data: { draftId: "draft123" } }), 100)
          )
      );

      const { result } = renderDraftHandler();

      const savePromise = result.current.saveDraft();

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      await savePromise;
    });

    it("sets loading to true during delete", async () => {
      DraftsService.deleteDraft.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 100))
      );

      const { result } = renderDraftHandler(mockFormData, "draft123");

      const deletePromise = result.current.deleteDraft();

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      await deletePromise;
    });
  });
});
