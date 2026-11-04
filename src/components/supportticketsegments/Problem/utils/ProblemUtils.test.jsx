import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  useProblemForm as createProblemForm,
  partNumberMatchesOption,
  getAttachmentFooterText,
} from "./ProblemUtils";
import { getPartNumbers } from "../../../../services/ProductManagementServices/serialToPartService";
import { getProductDetails } from "../../../../services/ProductManagementServices/productService";
import { CASE_TYPES, CASE_TYPE_CONFIG } from "../../../../enums/caseTypes";
import {
  CIVIL_CONSTRUCTION_CORE_APPLICATIONS,
  SUPPORT_INDUSTRIES,
} from "../../../../enums/supportTicketEnum";
import { ATTACHMENT_FOOTER_TEXTS } from "../../../../enums/attachmentFooterEnum";

const SUPPORT_CASE_API_VALUE = CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET].apiValue;

vi.mock("../../../../services/ProductManagementServices/serialToPartService", () => ({
  getPartNumbers: vi.fn(),
}));
vi.mock("../../../../services/ProductManagementServices/productService", () => ({
  getProductDetails: vi.fn(),
}));

const buildFields = () => [
  { id: "subject", type: "textarea" },
  { id: "description", type: "textarea" },
  { id: "files", type: "fileupload" },
  { id: "serialNumber", type: "text" },
  { id: "partNumber", type: "autocomplete" },
  { id: "productName", type: "text" },
];

const makeValidationHelpers = () => ({
  setFieldError: vi.fn(),
  setFieldInfo: vi.fn(),
  clearFieldMessage: vi.fn(),
});

const setupForm = ({
  formValues = {},
  setFormValues = vi.fn(),
  send = vi.fn(),
  machineState = {},
  setters = {},
  fields = buildFields(),
  componentState: componentStateOverrides = {},
} = {}) => {
  const validationHelpers = makeValidationHelpers();
  const componentState = {
    formValues,
    partNumberOptions: setters.partNumberOptions || [],
    disabledFields: setters.disabledFields || {},
    loadingStates: setters.loadingStates || {},
    ...componentStateOverrides,
  };
  const stateSetters = {
    setFormValues,
    setPartNumberOptions: setters.setPartNumberOptions || vi.fn(),
    setDisabledFields: setters.setDisabledFields || vi.fn(),
    setLoadingStates: setters.setLoadingStates || vi.fn(),
  };
  const result = createProblemForm(
    componentState,
    stateSetters,
    machineState,
    send,
    fields,
    validationHelpers
  );
  return { ...result, validationHelpers, setFormValues, send, stateSetters };
};

const CASE_DATA_FIELD_PAIRS = [
  ["serialNumberOfTheGNSSReceiver", "gnssReceiverFirmwareVersion"],
  ["serialNumberOfTheTotalStation", "totalStationFirmwareVersion"],
  ["shortOrganizationName", "projectName"],
  ["machineManufacturer", "machineModel"],
  ["machineFactoryFitLevel", "machineSerialNumber"],
  ["machineType", "baseRoverSetup"],
  ["serialNumber", "partNumber"],
];

const buildPairedFields = () => CASE_DATA_FIELD_PAIRS.flat().map((id) => ({ id, type: "text" }));

const fieldById = (fields, id) => fields.find((field) => field.id === id);

describe("partNumberMatchesOption", () => {
  it("matches case-insensitively", () => {
    expect(partNumberMatchesOption([{ value: "ABC" }], "abc")).toBe(true);
    expect(partNumberMatchesOption([{ value: "ABC" }], "xyz")).toBe(false);
  });
});

describe("getAttachmentFooterText", () => {
  it("returns no footer by default", () => {
    expect(getAttachmentFooterText()).toBe("");
    expect(getAttachmentFooterText("", "")).toBe("");
    expect(getAttachmentFooterText("Unknown App", "Unknown Sector")).toBe("");
  });

  it("returns the Civil Construction earthworks-family footer", () => {
    expect(
      getAttachmentFooterText(
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.EARTHWORKS,
        SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION
      )
    ).toBe(ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT);
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GCS900)).toBe(
      ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT
    );
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.WORKS_MANAGER)).toBe(
      ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT
    );
  });

  it("returns the Office Software footer", () => {
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.OFFICE_SOFTWARE)).toBe(
      ATTACHMENT_FOOTER_TEXTS.OFFICE_SOFTWARE
    );
  });

  it("returns the Field Software footer", () => {
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.FIELD_SOFTWARE)).toBe(
      ATTACHMENT_FOOTER_TEXTS.FIELD_SOFTWARE
    );
  });

  it("returns the hardware-family footer", () => {
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.DATA_COLLECTOR)).toBe(
      ATTACHMENT_FOOTER_TEXTS.HARDWARE
    );
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.TOTAL_STATION)).toBe(
      ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT
    );
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GNSS_RECEIVER)).toBe(
      ATTACHMENT_FOOTER_TEXTS.GNSS_RECEIVER
    );
    expect(getAttachmentFooterText(CIVIL_CONSTRUCTION_CORE_APPLICATIONS.LIFTING_SOLUTIONS)).toBe(
      ATTACHMENT_FOOTER_TEXTS.LIFTING_SOLUTIONS
    );
  });

  it("returns the sector footer for Building Construction and Geospatial", () => {
    expect(getAttachmentFooterText("", SUPPORT_INDUSTRIES.BCFS)).toBe(
      ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT
    );
    expect(getAttachmentFooterText("", SUPPORT_INDUSTRIES.GEOSPATIAL)).toBe(
      ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT
    );
  });

  it("returns the TAP sector footer", () => {
    expect(getAttachmentFooterText("", SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING)).toBe(
      ATTACHMENT_FOOTER_TEXTS.TAP
    );
  });

  it("prefers a core-application footer over a business-sector footer", () => {
    expect(
      getAttachmentFooterText(
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.OFFICE_SOFTWARE,
        SUPPORT_INDUSTRIES.GEOSPATIAL
      )
    ).toBe(ATTACHMENT_FOOTER_TEXTS.OFFICE_SOFTWARE);
  });
});

describe("useProblemForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("attaches handlers to subject, files, serialNumber, partNumber and productName", () => {
    const { fields } = setupForm();
    expect(fields.find((f) => f.id === "subject").onInput).toBeTypeOf("function");
    expect(fields.find((f) => f.id === "files").onFileSelect).toBeTypeOf("function");
    expect(fields.find((f) => f.id === "files").onDownload).toBeTypeOf("function");
    expect(fields.find((f) => f.id === "serialNumber").onEnterClick).toBeTypeOf("function");
    expect(fields.find((f) => f.id === "productName").onIconClick).toBeTypeOf("function");
  });

  it("sets no files footerText by default", () => {
    const { fields } = setupForm();
    expect(fields.find((f) => f.id === "files").footerText).toBe("");
  });

  it("sets files footerText from formValues coreApplication", () => {
    const { fields } = setupForm({
      formValues: { coreApplication: CIVIL_CONSTRUCTION_CORE_APPLICATIONS.FIELD_SOFTWARE },
    });
    expect(fields.find((f) => f.id === "files").footerText).toContain(
      "Trimble Siteworks Diagnostic Data"
    );
  });

  it("sets files footerText from basicInformation businessSector when coreApplication has no mapping", () => {
    const { fields } = setupForm({
      machineState: {
        context: {
          formData: {
            basicInformation: {
              businessSector: SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING,
            },
          },
        },
      },
    });
    expect(fields.find((f) => f.id === "files").footerText).toContain("50MB");
  });

  it("handleInputChange updates the named field", () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({ setFormValues });
    handlers.handleInputChange({ target: { name: "subject", value: "Broken screen" } });
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({})).toEqual({ subject: "Broken screen" });
  });

  it("wires serial typeahead suggestions onto inventory serial fields", () => {
    const searchSuggestions = vi.fn();
    const { fields, handlers, validationHelpers } = setupForm({
      fields: [
        ...buildFields(),
        { id: "serialNumberOfTheGNSSReceiver" },
        { id: "serialNumberOfTheTotalStation" },
        { id: "serialNumberOfTheDataCollector" },
      ],
      componentState: {
        serialTypeahead: {
          serialNumber: {
            items: [{ label: "SN1", value: "SN1::0" }],
            status: "ready",
            searchSuggestions,
            enterLockRef: { current: false },
          },
        },
      },
    });

    const serialField = fields.find((field) => field.id === "serialNumber");
    expect(serialField.items).toEqual([{ label: "SN1", value: "SN1::0" }]);
    expect(serialField["debounce-ms"]).toBe(0);
    expect(
      fields.find((field) => field.id === "serialNumberOfTheGNSSReceiver").onEnterClick
    ).toBeTypeOf("function");

    handlers.handleInputChange({ target: { name: "serialNumber", value: "SN1" } });
    expect(searchSuggestions).toHaveBeenCalledWith("SN1");
    expect(validationHelpers.setFieldInfo).toHaveBeenCalledWith(
      "serialNumber",
      "Press 'Enter' to validate the serial number"
    );
  });

  it("handleInputChange resets downstream validity for serialNumber", () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({ setFormValues });
    handlers.handleInputChange({ target: { name: "serialNumber", value: "SN1" } });
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({})).toEqual({
      serialNumber: "SN1",
      serialValidated: false,
      partNumber: "",
      partValidated: false,
    });
  });

  it("handleInputChange clears derived partNumber when an isolated serial is emptied", () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({ setFormValues });
    handlers.handleInputChange({
      target: { name: "serialNumberOfTheGNSSReceiver", value: "" },
    });
    const updater = setFormValues.mock.calls[0][0];
    expect(
      updater({
        serialNumberOfTheGNSSReceiver: "GNSS-1",
        serialNumberOfTheGNSSReceiverValidated: true,
        partNumber: "DERIVED-PN",
      })
    ).toEqual({
      serialNumberOfTheGNSSReceiver: "",
      serialNumberOfTheGNSSReceiverValidated: false,
      partNumber: "",
    });
  });

  it("isSerialFieldValid clears derived partNumber when the isolated serial is empty", async () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: {
        serialNumberOfTheDataCollector: "",
        partNumber: "DERIVED-PN",
      },
      setFormValues,
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector", "");

    expect(result).toBe(false);
    expect(getPartNumbers).not.toHaveBeenCalled();
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({ partNumber: "DERIVED-PN" })).toEqual({
      partNumber: "",
      serialNumberOfTheDataCollectorValidated: false,
    });
  });

  it("isSerialFieldValid treats whitespace-only directSerialValue as empty", async () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: {
        serialNumberOfTheDataCollector: "STALE-SN",
        partNumber: "DERIVED-PN",
      },
      setFormValues,
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector", "   ");

    expect(result).toBe(false);
    expect(getPartNumbers).not.toHaveBeenCalled();
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({ partNumber: "DERIVED-PN" })).toEqual({
      partNumber: "",
      serialNumberOfTheDataCollectorValidated: false,
    });
  });

  it("isSerialFieldValid falls back to trimmed formValues when directSerialValue is omitted", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const { handlers } = setupForm({
      formValues: { serialNumberOfTheDataCollector: "  DC-SN  " },
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector");

    expect(result).toBe(true);
    expect(getPartNumbers).toHaveBeenCalledWith("DC-SN");
    expect(getProductDetails).toHaveBeenCalledWith("DC-SN", "P1", SUPPORT_CASE_API_VALUE);
  });

  it("isSerialFieldValid treats whitespace-only formValues as empty when directSerialValue is omitted", async () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: {
        serialNumberOfTheDataCollector: "   ",
        partNumber: "DERIVED-PN",
      },
      setFormValues,
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector");

    expect(result).toBe(false);
    expect(getPartNumbers).not.toHaveBeenCalled();
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({ partNumber: "DERIVED-PN" })).toEqual({
      partNumber: "",
      serialNumberOfTheDataCollectorValidated: false,
    });
  });

  it("isSerialFieldValid trims directSerialValue before lookup", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const { handlers } = setupForm();

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector", "  DC-SN  ");

    expect(result).toBe(true);
    expect(getPartNumbers).toHaveBeenCalledWith("DC-SN");
    expect(getProductDetails).toHaveBeenCalledWith("DC-SN", "P1", SUPPORT_CASE_API_VALUE);
  });

  it("isSerialFieldValid replaces isolated serial with product-details canonical value", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockResolvedValue({
      data: { serialNumber: "  CANONICAL-DC  " },
    });
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: { serialNumberOfTheDataCollector: "dc-sn" },
      setFormValues,
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector", "dc-sn");

    expect(result).toBe(true);
    const validatedUpdater = setFormValues.mock.calls.find(
      ([updater]) =>
        typeof updater === "function" &&
        updater({}).serialNumberOfTheDataCollectorValidated === true
    );
    expect(validatedUpdater).toBeDefined();
    expect(validatedUpdater[0]({})).toMatchObject({
      partNumber: "P1",
      serialNumberOfTheDataCollector: "CANONICAL-DC",
      serialNumberOfTheDataCollectorValidated: true,
    });
  });

  it("isSerialFieldValid clears isolated serial when product details returns a blank canonical serial", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockResolvedValue({
      data: { serialNumber: "" },
    });
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: { serialNumberOfTheDataCollector: "DC-SN" },
      setFormValues,
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector", "DC-SN");

    expect(result).toBe(true);
    const validatedUpdater = setFormValues.mock.calls.find(
      ([updater]) =>
        typeof updater === "function" &&
        updater({}).serialNumberOfTheDataCollectorValidated === true
    );
    expect(validatedUpdater).toBeDefined();
    expect(validatedUpdater[0]({})).toMatchObject({
      partNumber: "P1",
      serialNumberOfTheDataCollector: "",
      serialNumberOfTheDataCollectorValidated: true,
    });
  });

  it("isSerialFieldValid marks isolated serial invalid when product details fails", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockRejectedValue({ message: "not found", statusCode: 404 });
    const setFormValues = vi.fn();
    const { handlers, validationHelpers } = setupForm({
      setFormValues,
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheTotalStation", "TS-SN");

    expect(result).toBe(false);
    expect(getProductDetails).toHaveBeenCalledWith("TS-SN", "P1", SUPPORT_CASE_API_VALUE);
    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "serialNumberOfTheTotalStation",
      "Serial number is not valid"
    );
    expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
    const invalidated = setFormValues.mock.calls.some(
      ([updater]) =>
        typeof updater === "function" &&
        updater({}).serialNumberOfTheTotalStationValidated === false
    );
    expect(invalidated).toBe(true);
  });

  it("isSerialFieldValid displays the product-details message for a 400 response", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockRejectedValue({
      message: "Serial number is not valid for Building Construction.",
      statusCode: 400,
    });
    const { handlers, validationHelpers } = setupForm();

    const result = await handlers.isSerialFieldValid("serialNumberOfTheTotalStation", "TS-SN");

    expect(result).toBe(false);
    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "serialNumberOfTheTotalStation",
      "Serial number is not valid for Building Construction."
    );
  });

  it("uses the Description guidance for isolated Civil Construction serial errors", async () => {
    const message =
      "Could not verify serial number. Please enter it in the ticket Description to submit your request.";
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockRejectedValue({ message: "Backend detail", statusCode: 503 });
    const { handlers, validationHelpers } = setupForm({
      formValues: {
        businessSector: SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION,
      },
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheTotalStation", "TS-SN");

    expect(result).toBe(false);
    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "serialNumberOfTheTotalStation",
      message
    );
  });

  it("uses the Description guidance when Civil Construction serial lookup fails", async () => {
    getPartNumbers.mockRejectedValue(new Error("Lookup unavailable"));
    const { handlers, validationHelpers } = setupForm({
      formValues: {
        businessSector: "",
      },
      machineState: {
        context: {
          formData: {
            basicInformation: { businessSector: SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION },
          },
        },
      },
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector", "DC-SN");

    expect(result).toBe(false);
    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "serialNumberOfTheDataCollector",
      "Could not verify serial number. Please enter it in the ticket Description to submit your request."
    );
  });

  it("uses the Description guidance when no product part matches a Civil Construction serial", async () => {
    getPartNumbers.mockResolvedValue([]);
    const { handlers, validationHelpers } = setupForm({
      formValues: {
        businessSector: SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION,
      },
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheGNSSReceiver", "GNSS-SN");

    expect(result).toBe(false);
    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "serialNumberOfTheGNSSReceiver",
      "Could not verify serial number. Please enter it in the ticket Description to submit your request."
    );
  });

  it("handleDraftSerialFieldBlur clears derived partNumber when the isolated serial is empty", async () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: { partNumber: "DERIVED-PN" },
      setFormValues,
    });

    const result = await handlers.handleDraftSerialFieldBlur("serialNumberOfTheTotalStation", "");

    expect(result).toBe(false);
    expect(getPartNumbers).not.toHaveBeenCalled();
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({ partNumber: "DERIVED-PN" })).toEqual({
      partNumber: "",
      serialNumberOfTheTotalStationValidated: false,
    });
  });

  it("handleFilesChange tracks removed draft attachments as deletedAttachmentIds", () => {
    const setFormValues = vi.fn();
    const { handlers } = setupForm({ setFormValues });
    handlers.handleFilesChange({ target: { name: "files", value: [] } });
    const updater = setFormValues.mock.calls[0][0];
    const result = updater({
      files: [{ attachmentId: "a1", fileName: "spec.pdf" }],
      deletedAttachmentIds: [],
    });
    expect(result.files).toEqual([]);
    expect(result.deletedAttachmentIds).toEqual(["a1"]);
  });

  it("handleSerialNumberBlur populates part options and marks serial valid", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }, { value: "P2" }]);
    const setPartNumberOptions = vi.fn();
    const setFormValues = vi.fn();
    const { handlers, validationHelpers } = setupForm({
      formValues: { serialNumber: "SN1" },
      setFormValues,
      setters: { setPartNumberOptions },
    });

    await handlers.handleSerialNumberBlur();

    expect(getPartNumbers).toHaveBeenCalledWith("SN1");
    expect(setPartNumberOptions).toHaveBeenCalledWith([{ value: "P1" }, { value: "P2" }]);
    expect(validationHelpers.setFieldError).not.toHaveBeenCalled();
    const setValid = setFormValues.mock.calls.some(
      ([updater]) => typeof updater === "function" && updater({}).serialValidated === true
    );
    expect(setValid).toBe(true);
  });

  it("handleSerialNumberBlur flags an error when no parts are found", async () => {
    getPartNumbers.mockResolvedValue([]);
    const { handlers, validationHelpers } = setupForm({
      formValues: { serialNumber: "BAD" },
    });

    await handlers.handleSerialNumberBlur();

    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "serialNumber",
      expect.stringContaining("No part numbers found")
    );
  });

  it("device serial validation does not mutate primary serial or part-number state", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const setFormValues = vi.fn();
    const setPartNumberOptions = vi.fn();
    const setDisabledFields = vi.fn();
    const setLoadingStates = vi.fn();
    const { handlers, validationHelpers } = setupForm({
      formValues: {
        serialNumber: "PRIMARY-SN",
        serialValidated: true,
        partNumber: "KEEP-ME",
        serialNumberOfTheDataCollector: "DC-SN",
      },
      setFormValues,
      setters: { setPartNumberOptions, setDisabledFields, setLoadingStates },
    });

    const result = await handlers.isSerialFieldValid("serialNumberOfTheDataCollector", "DC-SN");

    expect(result).toBe(true);
    expect(getPartNumbers).toHaveBeenCalledWith("DC-SN");
    expect(getProductDetails).toHaveBeenCalledWith("DC-SN", "P1", SUPPORT_CASE_API_VALUE);
    expect(setPartNumberOptions).not.toHaveBeenCalled();
    expect(setDisabledFields).not.toHaveBeenCalled();
    expect(validationHelpers.setFieldError).not.toHaveBeenCalledWith(
      "serialNumber",
      expect.anything()
    );
    expect(validationHelpers.clearFieldMessage).toHaveBeenCalledWith(
      "serialNumberOfTheDataCollector"
    );

    const validatedUpdater = setFormValues.mock.calls.find(
      ([updater]) =>
        typeof updater === "function" &&
        updater({}).serialNumberOfTheDataCollectorValidated === true
    );
    expect(validatedUpdater).toBeDefined();
    expect(validatedUpdater[0]({})).not.toHaveProperty("serialValidated");
    expect(validatedUpdater[0]({})).toHaveProperty("partNumber", "P1");

    expect(setLoadingStates).toHaveBeenCalledWith(expect.any(Function));
    const loadingStart = setLoadingStates.mock.calls[0][0]({});
    expect(loadingStart).toEqual({ serialNumberOfTheDataCollector: true });
    expect(loadingStart).not.toHaveProperty("serialNumber");
  });

  it("device serial validation marks the device field invalid without touching primary serial", async () => {
    getPartNumbers.mockResolvedValue([]);
    const setFormValues = vi.fn();
    const setPartNumberOptions = vi.fn();
    const setDisabledFields = vi.fn();
    const { handlers, validationHelpers } = setupForm({
      formValues: { serialValidated: true, partNumber: "KEEP-ME" },
      setFormValues,
      setters: { setPartNumberOptions, setDisabledFields },
    });

    await handlers.handleDraftSerialFieldBlur("serialNumberOfTheTotalStation", "BAD-SN");

    expect(setPartNumberOptions).not.toHaveBeenCalled();
    expect(setDisabledFields).not.toHaveBeenCalled();
    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "serialNumberOfTheTotalStation",
      "Serial number is not valid"
    );
    expect(validationHelpers.setFieldError).not.toHaveBeenCalledWith(
      "serialNumber",
      expect.anything()
    );

    const invalidated = setFormValues.mock.calls.some(
      ([updater]) =>
        typeof updater === "function" &&
        updater({}).serialNumberOfTheTotalStationValidated === false &&
        !("serialValidated" in updater({}))
    );
    expect(invalidated).toBe(true);
  });

  it("handleDraftSerialNumberBlur applies a matching draft part number", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }, { value: "P2" }]);
    const setFormValues = vi.fn();
    const { handlers, validationHelpers } = setupForm({ setFormValues });

    await handlers.handleDraftSerialNumberBlur("SN1", "P2");

    expect(getPartNumbers).toHaveBeenCalledWith("SN1");
    expect(validationHelpers.setFieldError).not.toHaveBeenCalled();
    const setPart = setFormValues.mock.calls.some(
      ([updater]) => typeof updater === "function" && updater({}).partNumber === "P2"
    );
    expect(setPart).toBe(true);
  });

  it("handleDraftSerialNumberBlur flags an error when the draft part is not in options", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    const { handlers, validationHelpers } = setupForm();

    await handlers.handleDraftSerialNumberBlur("SN1", "P9");

    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "partNumber",
      "Please provide a valid part number"
    );
  });

  it("handleDraftSerialNumberBlur skips part selection when no draft part is provided", async () => {
    getPartNumbers.mockResolvedValue([{ value: "P1" }]);
    const setFormValues = vi.fn();
    const { handlers, validationHelpers } = setupForm({ setFormValues });

    await handlers.handleDraftSerialNumberBlur("SN1", "");

    expect(validationHelpers.setFieldError).not.toHaveBeenCalled();
    const setPart = setFormValues.mock.calls.some(
      ([updater]) => typeof updater === "function" && updater({}).partNumber === "P1"
    );
    expect(setPart).toBe(false);
  });

  it("handleDraftSerialNumberBlur validates the part with the draft serial, not stale formValues", async () => {
    vi.useFakeTimers();
    getPartNumbers.mockResolvedValue([{ value: "P1" }, { value: "P2" }]);
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const { handlers } = setupForm({ formValues: {} });

    await handlers.handleDraftSerialNumberBlur("SN1", "P2");
    await vi.runAllTimersAsync();

    expect(getProductDetails).toHaveBeenCalledWith("SN1", "P2", SUPPORT_CASE_API_VALUE);
  });

  it("handleDraftSerialNumberBlur validates a part-only draft without a leftover serial", async () => {
    vi.useFakeTimers();
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const { handlers } = setupForm({
      formValues: { serialNumber: "STALE-SN", partNumber: "" },
    });

    await handlers.handleDraftSerialNumberBlur(undefined, "P-ONLY");
    await vi.runAllTimersAsync();

    expect(getPartNumbers).not.toHaveBeenCalled();
    expect(getProductDetails).toHaveBeenCalledWith("", "P-ONLY", SUPPORT_CASE_API_VALUE);
  });

  it("handlePartNumberBlur prefers serialNumber from the event over closed-over formValues", async () => {
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const { handlers } = setupForm({
      formValues: { serialNumber: "", partNumber: "" },
    });

    await handlers.handlePartNumberBlur({
      detail: { value: "P1", serialNumber: "SN-DRAFT" },
    });

    expect(getProductDetails).toHaveBeenCalledWith("SN-DRAFT", "P1", SUPPORT_CASE_API_VALUE);
  });

  it("handlePartNumberBlur uses an explicit empty event serial instead of formValues", async () => {
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const { handlers } = setupForm({
      formValues: { serialNumber: "STALE-SN", partNumber: "" },
    });

    await handlers.handlePartNumberBlur({
      detail: { value: "P-ONLY", serialNumber: undefined },
    });

    expect(getProductDetails).toHaveBeenCalledWith("", "P-ONLY", SUPPORT_CASE_API_VALUE);
  });

  it("handlePartNumberBlur validates the part and marks it valid on success", async () => {
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const setFormValues = vi.fn();
    const { handlers, validationHelpers } = setupForm({
      formValues: { serialNumber: "SN1", partNumber: "P1" },
      setFormValues,
    });

    await handlers.handlePartNumberBlur({ detail: { value: "P1" } });

    expect(getProductDetails).toHaveBeenCalledWith("SN1", "P1", SUPPORT_CASE_API_VALUE);
    expect(validationHelpers.clearFieldMessage).toHaveBeenCalledWith("partNumber");
    const setValid = setFormValues.mock.calls.some(
      ([updater]) => typeof updater === "function" && updater({}).partValidated === true
    );
    expect(setValid).toBe(true);
  });

  it("handlePartNumberBlur replaces serialNumber with the product-details canonical value", async () => {
    getProductDetails.mockResolvedValue({
      data: { id: "prod-1", serialNumber: "  CANONICAL-SN  " },
    });
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: { serialNumber: "sn1", partNumber: "P1" },
      setFormValues,
    });

    await handlers.handlePartNumberBlur({ detail: { value: "P1" } });

    const serialUpdater = setFormValues.mock.calls.find(
      ([updater]) =>
        typeof updater === "function" &&
        updater({ serialNumber: "sn1", partValidated: false }).serialNumber === "CANONICAL-SN"
    );
    expect(serialUpdater).toBeDefined();
    expect(serialUpdater[0]({ serialNumber: "sn1", partValidated: false })).toMatchObject({
      partValidated: true,
      serialNumber: "CANONICAL-SN",
    });
  });

  it("handlePartNumberBlur clears serialNumber when product details returns a blank canonical serial", async () => {
    getProductDetails.mockResolvedValue({
      data: { id: "prod-1", serialNumber: "   " },
    });
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: { serialNumber: "USER-SN", partNumber: "P1" },
      setFormValues,
    });

    await handlers.handlePartNumberBlur({ detail: { value: "P1" } });

    const serialUpdater = setFormValues.mock.calls.find(
      ([updater]) =>
        typeof updater === "function" &&
        updater({ serialNumber: "USER-SN", partValidated: false }).serialNumber === ""
    );
    expect(serialUpdater).toBeDefined();
    expect(serialUpdater[0]({ serialNumber: "USER-SN", partValidated: false })).toMatchObject({
      partValidated: true,
      serialNumber: "",
    });
  });

  it("handlePartNumberBlur keeps user serial when product details omits serialNumber", async () => {
    getProductDetails.mockResolvedValue({ data: { id: "prod-1" } });
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: { serialNumber: "USER-SN", partNumber: "P1" },
      setFormValues,
    });

    await handlers.handlePartNumberBlur({ detail: { value: "P1" } });

    const serialUpdater = setFormValues.mock.calls.find(
      ([updater]) =>
        typeof updater === "function" && updater({ serialNumber: "USER-SN" }).partValidated === true
    );
    expect(serialUpdater).toBeDefined();
    expect(serialUpdater[0]({ serialNumber: "USER-SN", partValidated: false })).toMatchObject({
      partValidated: true,
      serialNumber: "USER-SN",
    });
  });

  it("handlePartNumberBlur surfaces an inline error on validation failure", async () => {
    getProductDetails.mockRejectedValue({ message: "not found", statusCode: 404 });
    const { handlers, validationHelpers } = setupForm({
      formValues: { serialNumber: "SN1", partNumber: "P9" },
    });

    await handlers.handlePartNumberBlur({ detail: { value: "P9" } });

    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "partNumber",
      expect.stringContaining("No product found")
    );
  });

  it("handlePartNumberBlur displays the product-details message for a 400 response", async () => {
    getProductDetails.mockRejectedValue({
      message: "Part number is not valid for Building Construction.",
      statusCode: 400,
    });
    const { handlers, validationHelpers } = setupForm({
      formValues: { serialNumber: "SN1", partNumber: "P9" },
    });

    await handlers.handlePartNumberBlur({ detail: { value: "P9" } });

    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "partNumber",
      "Part number is not valid for Building Construction."
    );
  });

  it("handleOpenProductNameModal opens the productName panel and select sets the value", () => {
    const send = vi.fn();
    const setFormValues = vi.fn();
    const { handlers } = setupForm({
      formValues: { productName: "Existing" },
      setFormValues,
      send,
      machineState: {
        context: {
          formData: {
            basicInformation: { recordTypeId: "rt-geo" },
          },
        },
      },
    });

    handlers.handleOpenProductNameModal();

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "OPEN_MODAL",
        modal: "productName",
        data: { searchValue: "Existing", recordTypeId: "rt-geo" },
      })
    );

    const { modalHandlers } = send.mock.calls[0][0];
    modalHandlers.onSelect({
      name: "GPS Base Station",
      productNameLabel: "GPS Base Station",
      productNameValue: "GPS_BASE_STATION",
      productFamilyLabel: "GNSS",
      productFamilyValue: "GNSS",
    });
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({})).toEqual({
      productName: "GPS Base Station",
      productNameLabel: "GPS Base Station",
      productNameValue: "GPS_BASE_STATION",
      productFamilyLabel: "GNSS",
      productFamilyValue: "GNSS",
    });
    expect(send).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
  });

  describe("case-data paired fullWidth", () => {
    const withPartnerHidden = (hiddenId) =>
      buildPairedFields().map((field) => ({
        ...field,
        showWhen: field.id !== hiddenId,
      }));

    it.each(CASE_DATA_FIELD_PAIRS)(
      "expands %s to full width when isCaseData and partner %s is not shown",
      (fieldId, partnerId) => {
        const { fields } = setupForm({
          formValues: { isCaseData: true, [fieldId]: "present", [partnerId]: "" },
          fields: withPartnerHidden(partnerId),
        });

        expect(fieldById(fields, fieldId).fullWidth).toBe(true);
        expect(fieldById(fields, partnerId).fullWidth).toBe(false);
      }
    );

    it.each(CASE_DATA_FIELD_PAIRS)(
      "keeps %s half width when partner %s is shown with an empty string",
      (fieldId, partnerId) => {
        const { fields } = setupForm({
          formValues: { isCaseData: true, [partnerId]: "", [fieldId]: "present" },
          fields: buildPairedFields(),
        });

        expect(fieldById(fields, fieldId).fullWidth).toBe(false);
        expect(fieldById(fields, partnerId).fullWidth).toBe(false);
      }
    );

    it.each(CASE_DATA_FIELD_PAIRS)(
      "keeps %s and %s half width when both partner fields are shown",
      (fieldId, partnerId) => {
        const { fields } = setupForm({
          formValues: { isCaseData: true, [fieldId]: "left", [partnerId]: "right" },
          fields: buildPairedFields(),
        });

        expect(fieldById(fields, fieldId).fullWidth).toBe(false);
        expect(fieldById(fields, partnerId).fullWidth).toBe(false);
      }
    );

    it.each(CASE_DATA_FIELD_PAIRS)(
      "does not expand %s when not case data even if partner %s is hidden",
      (fieldId, partnerId) => {
        const { fields } = setupForm({
          formValues: { isCaseData: false },
          fields: withPartnerHidden(partnerId),
        });

        expect(fieldById(fields, fieldId).fullWidth).toBe(false);
        expect(fieldById(fields, partnerId).fullWidth).toBe(false);
      }
    );
  });
});
