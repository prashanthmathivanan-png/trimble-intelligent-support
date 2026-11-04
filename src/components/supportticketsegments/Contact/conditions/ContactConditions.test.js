import { describe, it, expect } from "vitest";
import { contactConditionMatrix } from "./ContactConditions";

describe("contactConditionMatrix", () => {
  it("defines a base rule requiring distribution partner and contact", () => {
    const baseRule = contactConditionMatrix.find((rule) => rule.ruleName === "Base Requirements");
    expect(baseRule).toBeDefined();
    expect(baseRule.then.require).toContain("distributionPartner");
    expect(baseRule.then.require).toContain("contact");
  });

  it("does not require technician fields", () => {
    const baseRule = contactConditionMatrix.find((rule) => rule.ruleName === "Base Requirements");
    expect(baseRule.then.require).not.toContain("technicianName");
    expect(baseRule.then.require).not.toContain("technicianEmail");
  });
});
