import { describe, it, expect } from "vitest";
import {
  problemDescriptionGridFields,
  problemDescriptionSections,
} from "./ProblemDescriptionGridFields";

describe("ProblemDescriptionGridFields", () => {
  describe("problemDescriptionGridFields", () => {
    it("should export an array of field definitions", () => {
      expect(Array.isArray(problemDescriptionGridFields)).toBe(true);
      expect(problemDescriptionGridFields.length).toBeGreaterThan(0);
    });

    it("should have all required properties for each field", () => {
      problemDescriptionGridFields.forEach((field) => {
        expect(field).toHaveProperty("id");
        expect(field).toHaveProperty("type");
        expect(field).toHaveProperty("section");
      });
    });

    it("should contain requestReason field in issue section", () => {
      const requestReasonField = problemDescriptionGridFields.find(
        (f) => f.id === "requestReason",
      );
      expect(requestReasonField).toBeDefined();
      expect(requestReasonField.type).toBe("select");
      expect(requestReasonField.section).toBe("issue");
      expect(requestReasonField.fullWidth).toBe(true);
      expect(requestReasonField.options).toEqual([
        { label: "Part Failure", value: "Part Failure" },
      ]);
    });

    it("should contain repair section fields", () => {
      const repairFields = problemDescriptionGridFields.filter(
        (f) => f.section === "repair",
      );
      expect(repairFields.length).toBeGreaterThan(0);

      const expectedRepairFields = ["atlasCaseNumber"];
      expectedRepairFields.forEach((fieldId) => {
        const field = repairFields.find((f) => f.id === fieldId);
        expect(field).toBeDefined();
      });
    });

    it("should have date fields with correct type", () => {
      const dateFields = ["dateReceived", "dateRepaired", "dateDelivered"];
      dateFields.forEach((fieldId) => {
        const field = problemDescriptionGridFields.find(
          (f) => f.id === fieldId,
        );
        expect(field).toBeDefined();
        expect(field.type).toBe("date");
        expect(field.section).toBe("explanation");
      });
    });

    it("should contain explanation section fields", () => {
      const explanationFields = problemDescriptionGridFields.filter(
        (f) => f.section === "explanation",
      );
      expect(explanationFields.length).toBeGreaterThan(0);

      const expectedFields = [
        "subject",
        "dateReceived",
        "dateRepaired",
        "dateDelivered",
        "symptom",
        "failure",
        "failureDescription",
        "repairDescription",
        "reasonForApprovalRequest",
        "approverName",
        "caseReferenceNumber",
        "files",
      ];
      expectedFields.forEach((fieldId) => {
        const field = explanationFields.find((f) => f.id === fieldId);
        expect(field).toBeDefined();
      });
    });

    it("should have caseReferenceNumber as chipsInput with full width", () => {
      const field = problemDescriptionGridFields.find(
        (f) => f.id === "caseReferenceNumber",
      );
      expect(field).toBeDefined();
      expect(field.type).toBe("chipsInput");
      expect(field.fullWidth).toBe(true);
      expect(field.section).toBe("explanation");
      expect(field.chipLabelKey).toBe("caseReference");
    });

    it("should have reasonForApprovalRequest as full width textarea", () => {
      const field = problemDescriptionGridFields.find(
        (f) => f.id === "reasonForApprovalRequest",
      );
      expect(field).toBeDefined();
      expect(field.type).toBe("textarea");
      expect(field.fullWidth).toBe(true);
      expect(field.maxLength).toBe(32000);
    });

    it("should have approverName as full width text field", () => {
      const field = problemDescriptionGridFields.find(
        (f) => f.id === "approverName",
      );
      expect(field).toBeDefined();
      expect(field.type).toBe("text");
      expect(field.fullWidth).toBe(true);
    });

    it("should have textarea fields with maxLength", () => {
      const subjectField = problemDescriptionGridFields.find(
        (f) => f.id === "subject",
      );
      expect(subjectField.type).toBe("textarea");
      expect(subjectField.maxLength).toBe(254);
      expect(subjectField.rows).toBe("3");

      const failureDescField = problemDescriptionGridFields.find(
        (f) => f.id === "failureDescription",
      );
      expect(failureDescField.type).toBe("textarea");
      expect(failureDescField.maxLength).toBe(32000);
      expect(failureDescField.rows).toBe("6");
    });

    it("should have file upload field with correct configuration", () => {
      const fileField = problemDescriptionGridFields.find(
        (f) => f.id === "files",
      );
      expect(fileField).toBeDefined();
      expect(fileField.type).toBe("fileupload");
      expect(fileField.multiple).toBe(true);
      expect(fileField.maxFiles).toBe(10);
      expect(fileField.maxTotalFileSizeBytes).toBe(50 * 1024 * 1024);
      expect(fileField.acceptFileTypes).toBe(".pdf,.jpg,.png,.doc");
    });

    it("should have select fields with iconForDropdown", () => {
      const selectFields = problemDescriptionGridFields.filter(
        (f) => f.type === "select",
      );
      selectFields.forEach((field) => {
        if (field.id !== "requestReason") {
          expect(field.iconForDropdown).toBe(true);
        }
      });
    });

    it("should have atlasCaseNumber as autocomplete with search icon", () => {
      const atlasField = problemDescriptionGridFields.find(
        (f) => f.id === "atlasCaseNumber",
      );
      expect(atlasField.type).toBe("autocomplete");
      expect(atlasField.iconForSearch).toBe(true);
      expect(atlasField.fullWidth).toBe(true);
    });
  });

  describe("problemDescriptionSections", () => {
    it("should export section metadata object", () => {
      expect(problemDescriptionSections).toBeDefined();
      expect(typeof problemDescriptionSections).toBe("object");
    });

    it("should contain issue section metadata", () => {
      expect(problemDescriptionSections.issue).toBeDefined();
      expect(problemDescriptionSections.issue.id).toBe("issue");
      expect(problemDescriptionSections.issue.title).toBe(
        "What type of issue are we looking at?",
      );
    });

    it("should contain repair section metadata", () => {
      expect(problemDescriptionSections.repair).toBeDefined();
      expect(problemDescriptionSections.repair.id).toBe("repair");
      expect(problemDescriptionSections.repair.title).toBe(
        "Have you completed a repair in Atlas?",
      );
    });

    it("should contain explanation section metadata", () => {
      expect(problemDescriptionSections.explanation).toBeDefined();
      expect(problemDescriptionSections.explanation.id).toBe("explanation");
      expect(problemDescriptionSections.explanation.title).toBe(
        "Explain what your problem is",
      );
    });

    it("should have all sections with required properties", () => {
      Object.values(problemDescriptionSections).forEach((section) => {
        expect(section).toHaveProperty("id");
        expect(section).toHaveProperty("title");
        expect(section).toHaveProperty("description");
      });
    });
  });
});
