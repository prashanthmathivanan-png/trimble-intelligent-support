/**
 * UI field allowlists for PDF export — sourced from the same grid field configs
 * that drive Ticket View sections, so logic-only ticketData keys are omitted.
 */

import {
  CASE_TYPES,
  isRmaMisshipmentCaseType,
  isRmaSalesReturnCaseType,
  isRmaUpgradeCaseType,
} from "../../../enums/caseTypes";
import { productInformationGridFields } from "../../../components/ticketsegments/ProductInformation/data/ProductInformationGridFields";
import { problemDescriptionGridFields } from "../../../components/ticketsegments/ProblemDescription/data/ProblemDescriptionGridFields";
import { requestorGridFields } from "../../../components/ticketsegments/Requestor/data/RequestorGridFields";
import { expensesGridFields } from "../../../components/ticketsegments/Expenses/data/ExpensesGridFields";
import { serviceProblemGridFields } from "../../../components/ticketsegments/ServiceProblem/data/ServiceProblemFields";
import { repairProductInfoGridFields } from "../../../components/ticketsegments/RepairProductInfo/data/RepairProductInfoFields";
import { repairProblemGridFields } from "../../../components/ticketsegments/RepairProblem/data/RepairProblemFields";
import { contactLookupFields } from "../../../components/ticketsegments/shared/contactLookup/contactLookupFields";
import { basicInformationGridFields } from "../../../components/supportticketsegments/BasicInformation/data/BasicInformationGridFields";
import { problemGridFields } from "../../../components/supportticketsegments/Problem/data/ProblemGridFields";
import { contactGridFields } from "../../../components/supportticketsegments/Contact/data/ContactGridFields";
import { rmaProductInformationGridFields } from "../../../components/rmasegments/RmaProductInformation/data/RmaProductInformationGridFields";
import { rmaCaseTypeGridFields } from "../../../components/rmasegments/RmaCaseType/data/RmaCaseTypeGridFields";
import { rmaProblemDescriptionGridFields } from "../../../components/rmasegments/RmaProblemDescription/data/RmaProblemDescriptionGridFields";
import { rmaMisshipmentProblemGridFields } from "../../../components/rmasegments/RmaMisshipmentProblem/data/RmaMisshipmentProblemGridFields";
import { upgradeProblemDescriptionGridFields } from "../../../components/rmasegments/UpgradeProblemDescription/data/UpgradeProblemDescriptionGridFields";
import { rmaSalesReturnProblemGridFields } from "../../../components/rmasegments/RmaSalesReturnProblem/data/RmaSalesReturnProblemGridFields";
import { rmaRequestorGridFields } from "../../../components/rmasegments/RmaRequestor/data/RmaRequestorGridFields";
import { rmaExpensesGridFields } from "../../../components/rmasegments/RmaExpenses/data/rmaExpensesGridFields";

/** Attachment / file controls are omitted from PDF export. */
const SKIP_UI_FIELD_TYPES = new Set(["file", "attachments"]);
const SKIP_UI_FIELD_IDS = new Set(["files", "attachments"]);

/** View-case badges / policy dates shown in Product Information UI but not as labeled grid inputs. */
const PRODUCT_VIEW_EXTRA_FIELDS = [
  { id: "serialNumberStatus", label: "Serial Number Status" },
  { id: "warrantyStartDate", label: "Warranty Start Date" },
  { id: "warrantyEndDate", label: "Warranty End Date" },
];

/**
 * Maps UI field ids to ticketData keys when the mapper uses a different name.
 * Values may be a single key or an ordered list of fallbacks.
 */
const FIELD_DATA_KEY_ALIASES = {
  serviceBulletin: ["serviceBulletinTable", "serviceBulletinExternalId"],
  serviceBulletins: ["serviceBulletins"],
  atlasCase: ["atlasCase", "atlasCaseNumber"],
  description: ["description", "failureDescription"],
  stepsToVerify: ["stepsToVerify", "stepsTakenToVerifyFailure"],
};

const FALLBACK_LABELS = {
  distributionPartnerInfo: "Distribution Partner Info",
  contactInfo: "Contact Info",
  technicianEmail: "Technician Email",
  policyType: "Policy Type",
  repairedProductDescription: "Repaired Product Description",
  returnAddressInfo: "Return Address",
};

/**
 * @param {Array<{ id?: string, label?: string, type?: string }>} fields
 * @param {Array<{ id: string, label?: string }>} [extras]
 */
export const buildUiFieldRegistry = (fields = [], extras = []) => {
  const orderedIds = [];
  const labels = {};
  const seen = new Set();

  const pushField = (field) => {
    if (!field?.id || SKIP_UI_FIELD_IDS.has(field.id) || SKIP_UI_FIELD_TYPES.has(field.type)) {
      return;
    }
    if (seen.has(field.id)) return;
    seen.add(field.id);
    orderedIds.push(field.id);
    if (field.label) {
      labels[field.id] = field.label;
    } else if (FALLBACK_LABELS[field.id]) {
      labels[field.id] = FALLBACK_LABELS[field.id];
    }
  };

  fields.forEach(pushField);
  extras.forEach(pushField);

  return {
    orderedIds,
    labels,
    idSet: new Set(orderedIds),
  };
};

const SECTION_FIELD_REGISTRIES = {
  productInformation: buildUiFieldRegistry(productInformationGridFields, PRODUCT_VIEW_EXTRA_FIELDS),
  problemDescription: buildUiFieldRegistry(problemDescriptionGridFields),
  requestor: buildUiFieldRegistry(requestorGridFields),
  expenses: buildUiFieldRegistry(expensesGridFields),
  serviceProblem: buildUiFieldRegistry(serviceProblemGridFields),
  serviceContact: buildUiFieldRegistry(contactLookupFields("contact")),
  repairProductInfo: buildUiFieldRegistry(repairProductInfoGridFields, PRODUCT_VIEW_EXTRA_FIELDS),
  repairProblem: buildUiFieldRegistry(repairProblemGridFields),
  basicInformation: buildUiFieldRegistry(basicInformationGridFields),
  problem: buildUiFieldRegistry(problemGridFields),
  contact: buildUiFieldRegistry(contactGridFields),
  rmaProductInformation: buildUiFieldRegistry(
    rmaProductInformationGridFields,
    PRODUCT_VIEW_EXTRA_FIELDS
  ),
  rmaCaseType: buildUiFieldRegistry(rmaCaseTypeGridFields),
  rmaRequestor: buildUiFieldRegistry(rmaRequestorGridFields),
  rmaExpenses: buildUiFieldRegistry(rmaExpensesGridFields),
};

const RMA_PROBLEM_REGISTRIES = {
  [CASE_TYPES.RMA_REPAIR]: buildUiFieldRegistry(rmaProblemDescriptionGridFields),
  [CASE_TYPES.RMA_REPLACEMENT]: buildUiFieldRegistry(rmaProblemDescriptionGridFields),
  [CASE_TYPES.RMA_MISSHIPMENT]: buildUiFieldRegistry(rmaMisshipmentProblemGridFields),
  [CASE_TYPES.RMA_SALES_RETURN]: buildUiFieldRegistry(rmaSalesReturnProblemGridFields),
  [CASE_TYPES.RMA_UPGRADE]: buildUiFieldRegistry(upgradeProblemDescriptionGridFields),
};

/**
 * @param {string} sectionKey
 * @param {string} [caseType]
 * @returns {{ orderedIds: string[], labels: Record<string, string>, idSet: Set<string> } | null}
 */
export const getUiFieldsForSection = (sectionKey, caseType = "") => {
  if (sectionKey === "rmaProblem") {
    if (isRmaUpgradeCaseType(caseType)) {
      return RMA_PROBLEM_REGISTRIES[CASE_TYPES.RMA_UPGRADE];
    }
    if (isRmaMisshipmentCaseType(caseType)) {
      return RMA_PROBLEM_REGISTRIES[CASE_TYPES.RMA_MISSHIPMENT];
    }
    if (isRmaSalesReturnCaseType(caseType)) {
      return RMA_PROBLEM_REGISTRIES[CASE_TYPES.RMA_SALES_RETURN];
    }
    if (caseType === CASE_TYPES.RMA_REPLACEMENT) {
      return RMA_PROBLEM_REGISTRIES[CASE_TYPES.RMA_REPLACEMENT];
    }
    return RMA_PROBLEM_REGISTRIES[CASE_TYPES.RMA_REPAIR];
  }

  return SECTION_FIELD_REGISTRIES[sectionKey] || null;
};

/**
 * Resolves the ticketData value for a UI field id (including mapper aliases).
 * @param {object} sectionData
 * @param {string} fieldId
 * @returns {{ key: string, value: * } | null}
 */
export const resolveUiFieldValue = (sectionData = {}, fieldId) => {
  const candidates = FIELD_DATA_KEY_ALIASES[fieldId] || [fieldId];
  for (const key of candidates) {
    if (Object.prototype.hasOwnProperty.call(sectionData, key) && sectionData[key] != null) {
      return { key, value: sectionData[key] };
    }
  }
  return null;
};
