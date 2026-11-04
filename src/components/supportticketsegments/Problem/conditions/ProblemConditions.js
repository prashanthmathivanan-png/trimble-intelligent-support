import { CIVIL_CONSTRUCTION_CORE_APPLICATIONS } from "../../../../enums/supportTicketEnum";
import {
  INDUSTRIES_WITH_PRODUCT_SEARCH,
  INDUSTRIES_WITHOUT_LICENSING_ISSUE,
} from "../../../../domain/SupportTicket/businessRules";
import { isFieldValueProvided } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";

// Presence matcher: true when the field has a non-empty trimmed value.
const isProvided = (value) => isFieldValueProvided(value);

const resolveBusinessAreaOrCoreApplication = (formValues, formData) => {
  const candidates = [
    formValues?.businessArea,
    formValues?.coreApplication,
    formData?.basicInformation?.coreApplication,
  ];
  return candidates.find((candidate) => isProvided(candidate)) || "";
};

const CONDITIONAL_PROBLEM_FIELDS = [
  "machineManufacturer",
  "machineModel",
  "machineSerialNumber",
  "machineCondition",
  "machineFactoryFitLevel",
  "machineType",
  "baseRoverSetup",
  "worksManagerAccountName",
  "shortOrganizationName",
  "projectName",
  "trimbleSerialNumbersForAllAffectedDevices",
  "sourceOfDesignOrProjectData",
  "tidOrLicensedSerialNumber",
  "tbcVersionNumber",
  "serialNumberOfTheDataCollector",
  "siteworksVersionNumber",
  "serialNumberOfTheGNSSReceiver",
  "gnssReceiverFirmwareVersion",
  "serialNumberOfTheTotalStation",
  "totalStationFirmwareVersion",
  "productName",
  "partNumber",
  "serialNumber",
];

const TIS_ORIGIN = "TIS";

const LIMITED_CASE_VIEW_FIELDS = ["subject", "description"];

const isCaseDataWithoutBusinessArea = (value, formValues, formData) => {
  const isCaseData = value === true || formData?.isCaseData === true;
  if (!isCaseData) {
    return false;
  }
  return !isProvided(resolveBusinessAreaOrCoreApplication(formValues, formData));
};

const isCaseView = (formValues, formData) =>
  formValues?.isCaseData === true || formData?.isCaseData === true;

const resolveOrigin = (formValues, formData) =>
  formValues?.origin || formData?.origin || formData?.problem?.origin || "";

const isTransferredCase = (formValues, formData) =>
  formValues?.isCaseTransferred === true ||
  formData?.isCaseTransferred === true ||
  formData?.problem?.isCaseTransferred === true;

const isNonTisOriginCaseView = (formValues, formData) => {
  if (!isCaseView(formValues, formData)) {
    return false;
  }

  const origin = resolveOrigin(formValues, formData);
  return isProvided(origin) && origin !== TIS_ORIGIN;
};

const isTransferredTisCaseView = (formValues, formData) =>
  isCaseView(formValues, formData) &&
  resolveOrigin(formValues, formData) === TIS_ORIGIN &&
  isTransferredCase(formValues, formData);

export const isLimitedSupportCaseView = (_value, formValues, formData) =>
  isNonTisOriginCaseView(formValues, formData) ||
  isTransferredTisCaseView(formValues, formData) ||
  isCaseDataWithoutBusinessArea(formValues?.isCaseData, formValues, formData);

export const problemConditionMatrix = [
  {
    ruleName: "Base Requirements",
    description: "Subject and Description are always required",
    when: {},
    then: {
      require: ["subject", "description"],
      show: ["isLicensingIssue"],
      hide: CONDITIONAL_PROBLEM_FIELDS,
    },
  },
  {
    ruleName: "Serial Number provided",
    description:
      "Serial Number is optional, but once entered it must be validated against product-management before submission. Also, should be shown in the industries with product search",
    when: {
      serialNumber: isProvided,
      "basicInformation.businessSector": INDUSTRIES_WITH_PRODUCT_SEARCH,
    },
    then: {
      require: ["serialNumber"],
    },
  },
  {
    ruleName: "Part Number provided",
    description:
      "Part Number is optional, but once entered it must be validated against product-management before submission. Also, should be shown in the industries with product search. If serial number is not provided, part number is required if it is provided.",
    when: {
      partNumber: isProvided,
      serialNumber: "", // serial number is not provided
      "basicInformation.businessSector": INDUSTRIES_WITH_PRODUCT_SEARCH,
    },
    then: {
      require: ["partNumber"],
    },
  },
  {
    ruleName: "Part Number provided",
    description:
      "Part Number is optional, but once entered it must be validated against product-management before submission. Also, should be shown in the industries with product search. If serial number is provided, part number is required.",
    when: {
      serialNumber: isProvided,
      "basicInformation.businessSector": INDUSTRIES_WITH_PRODUCT_SEARCH,
    },
    then: {
      require: ["partNumber"],
    },
  },
  {
    ruleName: "Industries without Licensing Issue",
    description:
      "Hide 'Is Licensing Issue?' for industries where it is not applicable " +
      "(Trimble Advanced Positioning, Geospatial). " +
      "Source of truth: INDUSTRIES_WITHOUT_LICENSING_ISSUE in domain/SupportTicket/businessRules.",
    when: {
      "basicInformation.businessSector": INDUSTRIES_WITHOUT_LICENSING_ISSUE,
    },
    then: {
      hide: ["isLicensingIssue"],
    },
  },
  {
    ruleName: "Industries with Product Search",
    description:
      "Show the Product Name / Serial Number / Part Number search fields for industries " +
      "that support them (Geospatial today). " +
      "Source of truth: INDUSTRIES_WITH_PRODUCT_SEARCH in domain/SupportTicket/businessRules.",
    when: {
      "basicInformation.businessSector": INDUSTRIES_WITH_PRODUCT_SEARCH,
    },
    then: {
      show: ["productName", "partNumber", "serialNumber"],
    },
  },
  {
    ruleName: "Core Applications Earthworks, GCS900, Roadworks, Groundworks",
    description: "Machine details are required if the machine is known",
    when: {
      coreApplication: [
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.EARTHWORKS,
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GCS900,
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.ROADWORKS,
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GROUNDWORKS,
      ],
    },
    then: {
      show: [
        "machineManufacturer",
        "machineModel",
        "machineCondition",
        "machineFactoryFitLevel",
        "machineSerialNumber",
      ],
    },
  },
  {
    ruleName: "Core Applications TMC",
    description: "Machine type and base / rover setup are required if the coreApplication is TMC",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.TMC],
    },
    then: {
      show: ["machineType", "baseRoverSetup"],
    },
  },
  {
    ruleName: "Core Applications WorksManager",
    description:
      "WorksManager account name, short organization name, project name are required if the coreApplication is WorksManager",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.WORKS_MANAGER],
    },
    then: {
      show: [
        "worksManagerAccountName",
        "shortOrganizationName",
        "projectName",
        "trimbleSerialNumbersForAllAffectedDevices",
        "sourceOfDesignOrProjectData",
      ],
    },
  },
  {
    ruleName: "Core Applications Office Software",
    description:
      "TID / Licensed Serial Number and TBC Version Number are required if the coreApplication is Office Software",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.OFFICE_SOFTWARE],
    },
    then: {
      show: ["tidOrLicensedSerialNumber", "tbcVersionNumber"],
    },
  },
  {
    ruleName: "Core Applications Field Software",
    description:
      "Serial Number of the Data Collector and SiteWorks Version Number are required if the coreApplication is Field Software",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.FIELD_SOFTWARE],
    },
    then: {
      show: ["serialNumberOfTheDataCollector", "siteworksVersionNumber"],
    },
  },
  {
    ruleName: "Core Applications Data Collector",
    description:
      "Data Collector Serial Number is required if the coreApplication is Data Collector",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.DATA_COLLECTOR],
    },
    then: {
      show: ["serialNumberOfTheDataCollector"],
    },
  },
  {
    ruleName: "Core Applications Total Station",
    description:
      "Serial Number of the Total Station and Total Station Firmware Version are required if the coreApplication is Total Station",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.TOTAL_STATION],
    },
    then: {
      show: ["serialNumberOfTheTotalStation", "totalStationFirmwareVersion"],
    },
  },
  {
    ruleName: "Core Applications GNSS Receiver",
    description:
      "Serial Number of the GNSS Receiver and GNSS Receiver Firmware Version are required if the coreApplication is GNSS Receiver",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GNSS_RECEIVER],
    },
    then: {
      show: ["serialNumberOfTheGNSSReceiver", "gnssReceiverFirmwareVersion"],
    },
  },
  {
    ruleName: "Core Applications Lifting Solutions",
    description:
      "Trimble Serial Numbers for all affected devices are required if the coreApplication is Lifting Solutions",
    when: {
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.LIFTING_SOLUTIONS],
    },
    then: {
      show: ["trimbleSerialNumbersForAllAffectedDevices"],
    },
  },
  {
    ruleName: "Fields with Serial Number Validation",
    description:
      "Serial Number of the Data Collector is optional, but once entered it must be validated against product-management before submission. Also, should be shown only for the core applications Data Collector and Field Software",
    when: {
      serialNumberOfTheDataCollector: isProvided,
      coreApplication: [
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.DATA_COLLECTOR,
        CIVIL_CONSTRUCTION_CORE_APPLICATIONS.FIELD_SOFTWARE,
      ],
    },
    then: {
      require: ["serialNumberOfTheDataCollector"],
    },
  },
  {
    ruleName: "Fields with Serial Number Validation",
    description:
      "Serial Number of the Total Station is optional, but once entered it must be validated against product-management before submission. Also, should be shown only for the core application Total Station",
    when: {
      serialNumberOfTheTotalStation: isProvided,
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.TOTAL_STATION],
    },
    then: {
      require: ["serialNumberOfTheTotalStation"],
    },
  },
  {
    ruleName: "Fields with Serial Number Validation",
    description:
      "Serial Number of the GNSS Receiver is optional, but once entered it must be validated against product-management before submission. Also, should be shown only for the core application GNSS Receiver",
    when: {
      serialNumberOfTheGNSSReceiver: isProvided,
      coreApplication: [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GNSS_RECEIVER],
    },
    then: {
      require: ["serialNumberOfTheGNSSReceiver"],
    },
  },
  {
    ruleName: "Show Is Licensing Issue for Case Data",
    description: "Show the Is Licensing Issue field for case data only if the value is 'yes'",
    when: {
      isLicensingIssue: "yes",
      isCaseData: true,
    },
    then: {
      show: ["isLicensingIssue"],
    },
  },
  {
    ruleName: "Hide Attachments for Case Data",
    description: "Hide the files section for case data",
    when: {
      isCaseData: true,
    },
    then: {
      hide: ["files"],
    },
  },
  {
    ruleName: "Limited fields for fallback case view",
    description:
      "Show only subject and description, without requiring them, when the origin is not TIS, " +
      "when a TIS case is transferred, or when case data has no business area or core application. " +
      "Attachments stay hidden on ticket view.",
    when: {
      isCaseData: isLimitedSupportCaseView,
    },
    then: {
      show: LIMITED_CASE_VIEW_FIELDS,
      optional: LIMITED_CASE_VIEW_FIELDS,
      hide: ["isLicensingIssue", ...CONDITIONAL_PROBLEM_FIELDS],
    },
  },
];
