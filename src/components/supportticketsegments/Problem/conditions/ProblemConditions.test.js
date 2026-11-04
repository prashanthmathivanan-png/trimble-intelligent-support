import { describe, it, expect } from "vitest";
import { problemConditionMatrix } from "./ProblemConditions";
import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import { SUPPORT_INDUSTRIES } from "../../../../enums/supportTicketEnum";

const PRODUCT_SEARCH_FORM_DATA = {
  basicInformation: { businessSector: SUPPORT_INDUSTRIES.GEOSPATIAL },
};

describe("problemConditionMatrix", () => {
  it("defines a base rule requiring subject and description", () => {
    const baseRule = problemConditionMatrix.find((rule) => rule.ruleName === "Base Requirements");
    expect(baseRule).toBeDefined();
    expect(baseRule.then.require).toEqual(["subject", "description"]);
  });

  it("does not require serialNumber or partNumber when they are empty", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      { subject: "x", description: "y", serialNumber: "", partNumber: "" },
      PRODUCT_SEARCH_FORM_DATA
    );
    expect(behaviors.serialNumber?.required).toBeFalsy();
    expect(behaviors.partNumber?.required).toBeFalsy();
  });

  it("does not require serialNumber or partNumber when a value is entered outside product-search industries", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      { subject: "x", description: "y", serialNumber: "SN123", partNumber: "PN999" },
      { basicInformation: { businessSector: SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION } }
    );
    expect(behaviors.serialNumber?.required).toBeFalsy();
    expect(behaviors.partNumber?.required).toBeFalsy();
  });

  it("requires serialNumber once a value is entered in a product-search industry", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      { subject: "x", description: "y", serialNumber: "SN123", partNumber: "" },
      PRODUCT_SEARCH_FORM_DATA
    );
    expect(behaviors.serialNumber.required).toBe(true);
  });

  describe("Part Number provided", () => {
    it("requires partNumber when it is entered and serial number is empty", () => {
      const behaviors = evaluateConditionMatrix(
        problemConditionMatrix,
        { subject: "x", description: "y", serialNumber: "", partNumber: "PN999" },
        PRODUCT_SEARCH_FORM_DATA
      );
      expect(behaviors.partNumber.required).toBe(true);
      expect(behaviors.serialNumber?.required).toBeFalsy();
    });

    it("requires partNumber when a serial number is provided", () => {
      const behaviors = evaluateConditionMatrix(
        problemConditionMatrix,
        { subject: "x", description: "y", serialNumber: "SN123", partNumber: "" },
        PRODUCT_SEARCH_FORM_DATA
      );
      expect(behaviors.partNumber.required).toBe(true);
    });

    it("requires partNumber when both serial number and part number are provided", () => {
      const behaviors = evaluateConditionMatrix(
        problemConditionMatrix,
        { subject: "x", description: "y", serialNumber: "SN123", partNumber: "PN999" },
        PRODUCT_SEARCH_FORM_DATA
      );
      expect(behaviors.partNumber.required).toBe(true);
      expect(behaviors.serialNumber.required).toBe(true);
    });
  });

  it("shows only subject and description without requiring them when case data has no business area", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      {
        isCaseData: true,
        origin: "TIS",
        subject: "GPS drift",
        description: "Receiver loses lock",
        machineManufacturer: "Caterpillar",
        machineModel: "",
        tbcVersionNumber: "5.80",
        serialNumberOfTheDataCollector: "   ",
        trimbleSerialNumbersForAllAffectedDevices: ["SN-1"],
        isLicensingIssue: "yes",
      },
      { basicInformation: {}, origin: "TIS" }
    );

    expect(behaviors.subject.visible).toBe(true);
    expect(behaviors.subject.required).toBe(false);
    expect(behaviors.description.visible).toBe(true);
    expect(behaviors.description.required).toBe(false);
    expect(behaviors.files.visible).toBe(false);
    expect(behaviors.machineManufacturer.visible).toBe(false);
    expect(behaviors.tbcVersionNumber.visible).toBe(false);
    expect(behaviors.trimbleSerialNumbersForAllAffectedDevices.visible).toBe(false);
    expect(behaviors.isLicensingIssue.visible).toBe(false);
  });

  it("shows only subject and description without requiring them when a TIS case is transferred", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      {
        isCaseData: true,
        isCaseTransferred: true,
        origin: "TIS",
        coreApplication: "Earthworks",
        subject: "",
        description: "",
        machineManufacturer: "Caterpillar",
        isLicensingIssue: "yes",
      },
      {
        basicInformation: { coreApplication: "Earthworks" },
        isCaseTransferred: true,
        origin: "TIS",
      }
    );

    expect(behaviors.subject.visible).toBe(true);
    expect(behaviors.subject.required).toBe(false);
    expect(behaviors.description.required).toBe(false);
    expect(behaviors.files.visible).toBe(false);
    expect(behaviors.machineManufacturer.visible).toBe(false);
    expect(behaviors.isLicensingIssue.visible).toBe(false);
  });

  it("uses the fallback view for any non-TIS origin", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      {
        isCaseData: true,
        origin: "Portal",
        coreApplication: "Earthworks",
        subject: "GPS drift",
        description: "Receiver loses lock",
        machineManufacturer: "Caterpillar",
        isLicensingIssue: "yes",
      },
      { basicInformation: { coreApplication: "Earthworks" }, origin: "Portal" }
    );

    expect(behaviors.subject.visible).toBe(true);
    expect(behaviors.subject.required).toBe(false);
    expect(behaviors.description.visible).toBe(true);
    expect(behaviors.description.required).toBe(false);
    expect(behaviors.files.visible).toBe(false);
    expect(behaviors.machineManufacturer.visible).toBe(false);
    expect(behaviors.isLicensingIssue.visible).toBe(false);
  });

  it("keeps the full problem view for a TIS case that is not transferred", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      {
        isCaseData: true,
        origin: "TIS",
        isCaseTransferred: false,
        coreApplication: "Earthworks",
        subject: "GPS drift",
        description: "Receiver loses lock",
        machineManufacturer: "Caterpillar",
      },
      { basicInformation: { coreApplication: "Earthworks" }, origin: "TIS" }
    );

    expect(behaviors.subject.required).toBe(true);
    expect(behaviors.description.required).toBe(true);
    expect(behaviors.files.visible).toBe(false);
    expect(behaviors.machineManufacturer.visible).toBe(true);
  });

  it("keeps attachments visible outside ticket view", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      { isCaseData: false, subject: "x", description: "y" },
      {}
    );

    expect(behaviors.files?.visible).not.toBe(false);
    expect(behaviors.subject.required).toBe(true);
    expect(behaviors.description.required).toBe(true);
  });

  it("keeps core-application fields when case data already has a business area", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      {
        isCaseData: true,
        coreApplication: "Earthworks",
        subject: "GPS drift",
        description: "Receiver loses lock",
        tbcVersionNumber: "5.80",
        machineManufacturer: "Caterpillar",
      },
      { basicInformation: { coreApplication: "Earthworks" } }
    );

    expect(behaviors.machineManufacturer.visible).toBe(true);
    expect(behaviors.tbcVersionNumber.visible).toBe(false);
  });

  it("hides files for case data that has a business area", () => {
    const behaviors = evaluateConditionMatrix(
      problemConditionMatrix,
      { isCaseData: true, subject: "x", description: "y", coreApplication: "Earthworks" },
      { basicInformation: { coreApplication: "Earthworks" } }
    );

    expect(behaviors.files.visible).toBe(false);
    expect(behaviors.subject.required).toBe(true);
    expect(behaviors.description.required).toBe(true);
  });

  it("keeps isLicensingIssue visible for case data that has a business area", () => {
    const shown = evaluateConditionMatrix(
      problemConditionMatrix,
      {
        isCaseData: true,
        isLicensingIssue: "yes",
        coreApplication: "Survey",
        subject: "License expired",
        description: "Cannot activate",
      },
      { basicInformation: { coreApplication: "Survey" } }
    );
    expect(shown.isLicensingIssue.visible).toBe(true);

    const shownWhenNo = evaluateConditionMatrix(
      problemConditionMatrix,
      {
        isCaseData: true,
        isLicensingIssue: "no",
        coreApplication: "Survey",
        subject: "License expired",
        description: "Cannot activate",
      },
      { basicInformation: { coreApplication: "Survey" } }
    );
    expect(shownWhenNo.isLicensingIssue.visible).toBe(true);
  });
});
