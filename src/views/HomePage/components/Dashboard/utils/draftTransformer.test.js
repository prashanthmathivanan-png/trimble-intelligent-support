import { describe, it, expect } from "vitest";
import { transformDraftsToTableData } from "./draftTransformer";

describe("draftTransformer", () => {
  describe("transformDraftsToTableData", () => {
    it("should return empty array for non-array input", () => {
      expect(transformDraftsToTableData(null)).toEqual([]);
      expect(transformDraftsToTableData(undefined)).toEqual([]);
      expect(transformDraftsToTableData("string")).toEqual([]);
    });

    it("should return empty array for empty array", () => {
      expect(transformDraftsToTableData([])).toEqual([]);
    });

    it("should preserve caseType from draft", () => {
      const drafts = [
        {
          draftId: "draft-1",
          caseType: "Service Support Case",
          subject: "Test",
        },
      ];

      const result = transformDraftsToTableData(drafts);

      expect(result[0].caseType).toBe("Service Support Case");
    });

    it("should preserve recordType from draft", () => {
      const drafts = [
        {
          draftId: "draft-1",
          caseType: "Service Support Case",
          recordType: "Administrative Assistance",
          subject: "Test",
        },
      ];

      const result = transformDraftsToTableData(drafts);

      expect(result[0].recordType).toBe("Administrative Assistance");
    });

    it("should use routeType as recordType fallback for service support drafts", () => {
      const drafts = [
        {
          draftId: "draft-2",
          caseType: "Service Support Case",
          routeType: "Repair Assistance",
          subject: "Repair draft",
        },
      ];

      const result = transformDraftsToTableData(drafts);
      expect(result[0].recordType).toBe("Repair Assistance");
    });

    it("should use nested data.routeType as fallback when top-level routeType is missing", () => {
      const drafts = [
        {
          draftId: "draft-3",
          caseType: "Service Support Case",
          data: { routeType: "Repair Assistance" },
        },
      ];

      const result = transformDraftsToTableData(drafts);
      expect(result[0].recordType).toBe("Repair Assistance");
    });

    it("should default caseType and recordType to empty string when missing", () => {
      const drafts = [
        {
          draftId: "draft-1",
          subject: "Test",
        },
      ];

      const result = transformDraftsToTableData(drafts);

      expect(result[0].caseType).toBe("");
      expect(result[0].recordType).toBe("");
    });

    it("should not overwrite caseType/recordType with display requestType", () => {
      const drafts = [
        {
          draftId: "draft-1",
          caseType: "Service Support Case",
          recordType: "Administrative Assistance",
          subject: "Test",
        },
      ];

      const result = transformDraftsToTableData(drafts);

      expect(result[0].requestType).toBe("Draft");
      expect(result[0].caseType).toBe("Service Support Case");
      expect(result[0].recordType).toBe("Administrative Assistance");
    });

    it("should show Submitting... as requestType for submitting drafts", () => {
      const drafts = [
        {
          draftId: "draft-1",
          caseType: "Dealer Warranty Claim",
          submissionStatus: "submitting",
        },
      ];

      const result = transformDraftsToTableData(drafts);

      expect(result[0].requestType).toBe("Submitting...");
      expect(result[0].isSubmitting).toBe(true);
    });

    it("should transform basic draft fields correctly", () => {
      const drafts = [
        {
          draftId: "draft-1",
          caseType: "Dealer Warranty Claim",
          serialNumber: "SN123",
          partNumber: "PN456",
          requester: "test@example.com",
          subject: "Test Subject",
          updatedDate: "2026-07-15T10:00:00Z",
        },
      ];

      const result = transformDraftsToTableData(drafts);

      expect(result[0].draftId).toBe("draft-1");
      expect(result[0].caseNumber).toBe("--");
      expect(result[0].serialNumber).toBe("SN123");
      expect(result[0].partNumber).toBe("PN456");
      expect(result[0].contactEmail).toBe("test@example.com");
      expect(result[0].subject).toBe("Test Subject");
      expect(result[0].progress).toBe("draft");
      expect(result[0].status).toBe("--");
    });

    it("should use -- as default for missing optional fields", () => {
      const drafts = [{ draftId: "draft-1" }];

      const result = transformDraftsToTableData(drafts);

      expect(result[0].serialNumber).toBe("--");
      expect(result[0].partNumber).toBe("--");
      expect(result[0].contactEmail).toBe("--");
      expect(result[0].subject).toBe("--");
      expect(result[0].dateTime).toBe("--");
    });
  });
});
