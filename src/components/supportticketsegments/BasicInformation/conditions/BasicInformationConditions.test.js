import { describe, it, expect } from "vitest";
import { basicInformationConditionMatrix } from "./BasicInformationConditions";
import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";

const evaluate = (formValues, formData) =>
  evaluateConditionMatrix(basicInformationConditionMatrix, formValues, formData);

const basicSectionValues = (overrides = {}) => ({
  businessSector: "Civil Construction",
  coreApplication: "Earthworks",
  businessSectorValue: "",
  coreApplicationValue: "",
  catalogId: "",
  recordTypeId: "",
  ...overrides,
});

const expectFieldsHidden = (behaviors) => {
  expect(behaviors.businessSector.visible).toBe(false);
  expect(behaviors.businessSector.required).toBe(false);
  expect(behaviors.coreApplication.visible).toBe(false);
  expect(behaviors.coreApplication.required).toBe(false);
};

const expectFieldsRequired = (behaviors) => {
  expect(behaviors.businessSector.visible).toBe(true);
  expect(behaviors.businessSector.required).toBe(true);
  expect(behaviors.coreApplication.visible).toBe(true);
  expect(behaviors.coreApplication.required).toBe(true);
};

describe("basicInformationConditionMatrix", () => {
  it("defines a base rule requiring businessSector and coreApplication", () => {
    const baseRule = basicInformationConditionMatrix.find(
      (rule) => rule.ruleName === "Base Requirements"
    );
    expect(baseRule).toBeDefined();
    expect(baseRule.then.require).toEqual(["businessSector", "coreApplication"]);
  });

  it("defines a limited support case rule that hides businessSector and coreApplication", () => {
    const limitedRule = basicInformationConditionMatrix.find(
      (rule) => rule.ruleName === "Limited Support Case"
    );
    expect(limitedRule).toBeDefined();
    expect(limitedRule.then.hide).toEqual(["businessSector", "coreApplication"]);
  });

  it("requires businessSector and coreApplication for a new ticket", () => {
    expectFieldsRequired(evaluate(basicSectionValues(), { isCaseData: false }));
  });

  it("hides businessSector and coreApplication when case data has no business area", () => {
    const behaviors = evaluate(basicSectionValues({ businessSector: "", coreApplication: "" }), {
      isCaseData: true,
      origin: "TIS",
      basicInformation: {},
    });

    expectFieldsHidden(behaviors);
  });

  it("hides businessSector and coreApplication when a TIS case is transferred", () => {
    const behaviors = evaluate(basicSectionValues(), {
      isCaseData: true,
      isCaseTransferred: true,
      origin: "TIS",
      basicInformation: { coreApplication: "Earthworks" },
    });

    expectFieldsHidden(behaviors);
  });

  it("hides businessSector and coreApplication for any non-TIS origin case", () => {
    const behaviors = evaluate(basicSectionValues(), {
      isCaseData: true,
      origin: "Portal",
      basicInformation: { coreApplication: "Earthworks" },
    });

    expectFieldsHidden(behaviors);
  });

  it("keeps businessSector and coreApplication required for a TIS case that is not transferred", () => {
    const behaviors = evaluate(basicSectionValues(), {
      isCaseData: true,
      isCaseTransferred: false,
      origin: "TIS",
      basicInformation: { coreApplication: "Earthworks" },
    });

    expectFieldsRequired(behaviors);
  });

  it("keeps businessSector and coreApplication required when case data already has a business area", () => {
    const behaviors = evaluate(basicSectionValues(), {
      isCaseData: true,
      basicInformation: { coreApplication: "Earthworks" },
    });

    expectFieldsRequired(behaviors);
  });
});
