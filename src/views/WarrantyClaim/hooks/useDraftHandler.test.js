import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDraftHandler } from "./useDraftHandler";
import { DraftsService } from "../../../services/CaseManagementServices/draftsService";
import { AttachmentService } from "../../../services/AttachmentService/attachmentService";

vi.mock("../../../services/CaseManagementServices/draftsService");
vi.mock("../../../services/AttachmentService/attachmentService");

describe("useDraftHandler", () => {
  const mockFormData = {
    productInformation: { serialNumber: "SN123" },
    problemDescription: { description: "Test issue" },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("saveDraft", () => {
    it("should create a new draft when no draftId provided", async () => {
      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });

      const { result } = renderHook(() => useDraftHandler(mockFormData, null));

      expect(result.current.isLoading).toBe(false);

      const savePromise = result.current.saveDraft();

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const response = await savePromise;

      expect(DraftsService.createDraft).toHaveBeenCalledWith({
        caseType: "Dealer Warranty Claim",
        draftData: mockFormData,
      });
      expect(response.data.draftId).toBe("draft123");
    });

    it("should update existing draft when draftId provided", async () => {
      DraftsService.updateDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });

      const { result } = renderHook(() =>
        useDraftHandler(mockFormData, "draft123"),
      );

      await result.current.saveDraft();

      expect(DraftsService.updateDraft).toHaveBeenCalledWith({
        draftId: "draft123",
        caseType: "Dealer Warranty Claim",
        draftData: mockFormData,
      });
    });

    it("should handle deleted attachments", async () => {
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

      const { result } = renderHook(() =>
        useDraftHandler(formDataWithDeleted, null),
      );

      const response = await result.current.saveDraft();

      expect(AttachmentService.deleteAttachment).toHaveBeenCalledTimes(3);
      expect(response.successfullyDeletedIds).toHaveLength(3);
    });

    it("should handle failed attachment deletions", async () => {
      const formDataWithDeleted = {
        ...mockFormData,
        problemDescription: {
          deletedAttachmentIds: ["att1", "att2"],
        },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.deleteAttachment
        .mockResolvedValueOnce({ success: true })
        .mockRejectedValueOnce(new Error("Delete failed"));

      const { result } = renderHook(() =>
        useDraftHandler(formDataWithDeleted, null),
      );

      await result.current.saveDraft();

      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining("failed to delete"),
        expect.any(Array),
      );
    });

    it("should upload files from problemDescription", async () => {
      const file1 = new File(["content"], "test1.pdf", {
        type: "application/pdf",
      });
      const formDataWithFiles = {
        ...mockFormData,
        problemDescription: {
          files: [file1],
        },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockResolvedValue(1);

      const { result } = renderHook(() =>
        useDraftHandler(formDataWithFiles, null),
      );

      const response = await result.current.saveDraft();

      expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith({
        draftId: "draft123",
        sectionName: "problemDescription",
        sectionLabel: "Problem Description",
        files: [file1],
      });
      expect(response.filesUploaded.problemDescription).toBe(1);
    });

    it("should upload files from expenses charges", async () => {
      const file1 = new File(["content"], "expense.pdf", {
        type: "application/pdf",
      });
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

      const { result } = renderHook(() =>
        useDraftHandler(formDataWithExpenses, null),
      );

      await result.current.saveDraft();

      expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledTimes(2);
      expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith({
        draftId: "draft123",
        sectionName: "expense0",
        sectionLabel: "Expense 1",
        files: [file1],
      });
    });

    it("should filter out invalid files", async () => {
      const validFile = new File(["content"], "valid.pdf", {
        type: "application/pdf",
      });
      const emptyFile = new File([], "empty.pdf", { type: "application/pdf" });

      const formDataWithFiles = {
        ...mockFormData,
        problemDescription: {
          files: [validFile, emptyFile, null, undefined],
        },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockResolvedValue(1);

      const { result } = renderHook(() =>
        useDraftHandler(formDataWithFiles, null),
      );

      await result.current.saveDraft();

      expect(AttachmentService.uploadSectionFiles).toHaveBeenCalledWith(
        expect.objectContaining({
          files: [validFile],
        }),
      );
    });

    it("should handle file upload errors gracefully", async () => {
      const file1 = new File(["content"], "test.pdf", {
        type: "application/pdf",
      });
      const formDataWithFiles = {
        ...mockFormData,
        problemDescription: { files: [file1] },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockRejectedValue(
        new Error("Upload failed"),
      );

      const { result } = renderHook(() =>
        useDraftHandler(formDataWithFiles, null),
      );

      const response = await result.current.saveDraft();

      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining("Error uploading"),
        expect.any(Error),
      );
      expect(response.data.draftId).toBe("draft123");
    });

    it("should set error state on draft save failure", async () => {
      const saveError = new Error("Save failed");
      DraftsService.createDraft.mockRejectedValue(saveError);

      const { result } = renderHook(() => useDraftHandler(mockFormData, null));

      await expect(result.current.saveDraft()).rejects.toThrow("Save failed");

      await waitFor(() => {
        expect(result.current.error).toBe(saveError);
        expect(result.current.isLoading).toBe(false);
      });
    });

    it("should calculate total files uploaded correctly", async () => {
      const file1 = new File(["content1"], "test1.pdf", {
        type: "application/pdf",
      });
      const file2 = new File(["content2"], "test2.pdf", {
        type: "application/pdf",
      });

      const formDataWithFiles = {
        ...mockFormData,
        problemDescription: { files: [file1, file2] },
      };

      DraftsService.createDraft.mockResolvedValue({
        data: { draftId: "draft123" },
      });
      AttachmentService.uploadSectionFiles.mockResolvedValue(2);

      const { result } = renderHook(() =>
        useDraftHandler(formDataWithFiles, null),
      );

      const response = await result.current.saveDraft();

      expect(response.filesUploaded.total).toBe(2);
      expect(response.filesUploaded.problemDescription).toBe(2);
    });
  });

  describe("deleteDraft", () => {
    it("should delete draft successfully", async () => {
      DraftsService.deleteDraft.mockResolvedValue({ success: true });

      const { result } = renderHook(() =>
        useDraftHandler(mockFormData, "draft123"),
      );

      const response = await result.current.deleteDraft();

      expect(DraftsService.deleteDraft).toHaveBeenCalledWith("draft123");
      expect(response).toBe(true);
      expect(result.current.isLoading).toBe(false);
    });

    it("should throw error when no draftId provided", async () => {
      const { result } = renderHook(() => useDraftHandler(mockFormData, null));

      await expect(result.current.deleteDraft()).rejects.toThrow(
        "No draft ID provided for deletion",
      );
    });

    it("should throw error when draftId is empty string", async () => {
      const { result } = renderHook(() => useDraftHandler(mockFormData, ""));

      await expect(result.current.deleteDraft()).rejects.toThrow(
        "No draft ID provided for deletion",
      );
    });

    it("should set error state on deletion failure", async () => {
      const deleteError = new Error("Delete failed");
      DraftsService.deleteDraft.mockRejectedValue(deleteError);

      const { result } = renderHook(() =>
        useDraftHandler(mockFormData, "draft123"),
      );

      await expect(result.current.deleteDraft()).rejects.toThrow(
        "Delete failed",
      );

      await waitFor(() => {
        expect(result.current.error).toBe(deleteError);
        expect(result.current.isLoading).toBe(false);
      });
    });
  });

  describe("loading state", () => {
    it("should set loading to true during save operation", async () => {
      DraftsService.createDraft.mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ data: { draftId: "draft123" } }), 100),
          ),
      );

      const { result } = renderHook(() => useDraftHandler(mockFormData, null));

      const savePromise = result.current.saveDraft();

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      await savePromise;
    });

    it("should set loading to true during delete operation", async () => {
      DraftsService.deleteDraft.mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ success: true }), 100),
          ),
      );

      const { result } = renderHook(() =>
        useDraftHandler(mockFormData, "draft123"),
      );

      const deletePromise = result.current.deleteDraft();

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      await deletePromise;
    });
  });
});
