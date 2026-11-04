import { describe, it, expect } from "vitest";
import { createCaseFormActions } from "./caseFormActions";

const TEST_SECTIONS = ["sectionA", "sectionB", "sectionC"];

describe("caseFormActions", () => {
  it("should return an object with all expected action keys", () => {
    const actions = createCaseFormActions(TEST_SECTIONS);
    const expectedKeys = [
      "updateSectionStatus",
      "updateSectionData",
      "markSectionValid",
      "markSectionInvalid",
      "activateNextSection",
      "activateTargetSection",
      "setSubmissionError",
      "toggleSectionExpansion",
      "disableFollowingSections",
      "resetFlow",
      "resetDownstreamSections",
      "openModal",
      "closeModal",
      "setModalLoading",
      "setDraftId",
    ];
    expectedKeys.forEach((key) => {
      expect(actions).toHaveProperty(key);
    });
  });

  it("should create independent action sets for different sections arrays", () => {
    const actionsA = createCaseFormActions(["alpha", "beta"]);
    const actionsB = createCaseFormActions(["gamma", "delta", "epsilon"]);
    expect(actionsA).toBeDefined();
    expect(actionsB).toBeDefined();
    expect(actionsA).not.toBe(actionsB);
  });

  it("should handle a single-section array without errors", () => {
    const actions = createCaseFormActions(["onlySection"]);
    expect(actions).toBeDefined();
    expect(actions).toHaveProperty("resetFlow");
    expect(actions).toHaveProperty("activateNextSection");
  });

  it("should handle an empty sections array without errors", () => {
    const actions = createCaseFormActions([]);
    expect(actions).toBeDefined();
    expect(actions).toHaveProperty("resetFlow");
  });
});
