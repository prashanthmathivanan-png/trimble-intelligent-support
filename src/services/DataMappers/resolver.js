/**
 * Draft Mapper Resolver
 *
 * Selects the correct request/response mapper adapter based on caseType and recordType.
 * Prevents monolithic if-else chains; new case types register an adapter here.
 */
import { mapFormDataToDraftRequest, mapDraftResponseToFormData } from "./draftDataMapper";
import {
  mapServiceSupportFormToRequest,
  mapServiceSupportResponseToForm,
} from "./serviceSupportDraftMapper";
import {
  mapServicePartsSupportFormToRequest,
  mapServicePartsSupportResponseToForm,
} from "./ServicePartsSupportMappers/servicePartsSupportDraftMapper";
import {
  mapFormDataToDraftRequest as mapSupportTicketFormToRequest,
  mapDraftResponseToFormData as mapSupportTicketResponseToForm,
} from "./SupportMappers/supportTicketMapper";
import {
  mapRmaRepairDraftRequest,
  mapRmaRepairDraftResponseToFormData,
} from "./RmaMappers/repairMappers/rmaRepairDraftMapper";
import {
  mapRmaReplacementDraftRequest,
  mapRmaReplacementDraftResponseToFormData,
} from "./RmaMappers/replaceMappers/rmaReplacementDraftMapper";
import {
  mapRmaMisshipmentDraftRequest,
  mapRmaMisshipmentDraftResponseToFormData,
} from "./RmaMappers/misshipmentMappers/rmaMisshipmentDraftMapper";
import {
  mapRmaUpgradeDraftRequest,
  mapRmaUpgradeDraftResponseToFormData,
} from "./RmaMappers/upgradeMappers/rmaUpgradeDraftMapper";
import {
  mapRmaSalesReturnDraftRequest,
  mapRmaSalesReturnDraftResponseToFormData,
} from "./RmaMappers/salesReturnMappers/rmaSalesReturnDraftMapper";
import { CASE_TYPES, resolveCaseTypeConfig } from "../../enums/caseTypes";

const SERVICE_SUPPORT_API_VALUE = "Service Support Case";
const SERVICE_PARTS_SUPPORT_API_VALUE = "Service Parts Support";
const SUPPORT_CASE_API_VALUE = "Support Case";
const WARRANTY_API_VALUES = new Set(["Dealer Warranty Claim"]);

const RMA_DEFECTIVE_PART_REQUEST_MAPPERS = {
  [CASE_TYPES.RMA_REPAIR]: mapRmaRepairDraftRequest,
  [CASE_TYPES.RMA_REPLACEMENT]: mapRmaReplacementDraftRequest,
  [CASE_TYPES.RMA_UPGRADE]: mapRmaUpgradeDraftRequest,
  [CASE_TYPES.RMA_MISSHIPMENT]: mapRmaMisshipmentDraftRequest,
  [CASE_TYPES.RMA_SALES_RETURN]: mapRmaSalesReturnDraftRequest,
};

const RMA_DEFECTIVE_PART_RESPONSE_MAPPERS = {
  [CASE_TYPES.RMA_REPAIR]: mapRmaRepairDraftResponseToFormData,
  [CASE_TYPES.RMA_REPLACEMENT]: mapRmaReplacementDraftResponseToFormData,
  [CASE_TYPES.RMA_UPGRADE]: mapRmaUpgradeDraftResponseToFormData,
  [CASE_TYPES.RMA_MISSHIPMENT]: mapRmaMisshipmentDraftResponseToFormData,
  [CASE_TYPES.RMA_SALES_RETURN]: mapRmaSalesReturnDraftResponseToFormData,
};

const isServiceSupport = (caseType, _recordType) => caseType === SERVICE_SUPPORT_API_VALUE;

const isServicePartsSupport = (caseType) => caseType === SERVICE_PARTS_SUPPORT_API_VALUE;

const isSupportCase = (caseType) => caseType === SUPPORT_CASE_API_VALUE;

const isWarranty = (caseType) => WARRANTY_API_VALUES.has(caseType);

const normalizeCaseType = (caseType, recordType) => {
  const resolvedConfig = resolveCaseTypeConfig(caseType, recordType);
  return resolvedConfig?.apiValue || caseType;
};

/**
 * Returns the appropriate request mapper (UI formData -> API payload).
 * @param {string} caseType - API case type value from registry
 * @param {string} [recordType] - Optional subtype recordType
 * @returns {Function} Mapper function (formData) => requestBody
 */
export const getDraftRequestMapper = (caseType, recordType) => {
  const normalizedCaseType = normalizeCaseType(caseType, recordType);

  if (isServiceSupport(normalizedCaseType, recordType)) {
    return mapServiceSupportFormToRequest;
  }
  if (isServicePartsSupport(normalizedCaseType)) {
    return mapServicePartsSupportFormToRequest;
  }
  if (isSupportCase(normalizedCaseType)) {
    return mapSupportTicketFormToRequest;
  }
  if (RMA_DEFECTIVE_PART_REQUEST_MAPPERS[normalizedCaseType]) {
    return RMA_DEFECTIVE_PART_REQUEST_MAPPERS[normalizedCaseType];
  }
  if (isWarranty(normalizedCaseType)) {
    return mapFormDataToDraftRequest;
  }
  console.warn(
    `[DraftMapperResolver] Unknown caseType "${caseType}" (recordType="${recordType}"). Falling back to warranty mapper.`
  );
  return mapFormDataToDraftRequest;
};

/**
 * Returns the appropriate response mapper (API payload -> UI formData).
 * @param {string} caseType - API case type value from registry
 * @param {string} [recordType] - Optional subtype recordType
 * @returns {Function} Mapper function (draftData, attachments) => formData
 */
export const getDraftResponseMapper = (caseType, recordType) => {
  const normalizedCaseType = normalizeCaseType(caseType, recordType);

  if (isServiceSupport(normalizedCaseType, recordType)) {
    return mapServiceSupportResponseToForm;
  }
  if (isServicePartsSupport(normalizedCaseType)) {
    return mapServicePartsSupportResponseToForm;
  }
  if (isSupportCase(normalizedCaseType)) {
    return mapSupportTicketResponseToForm;
  }
  if (RMA_DEFECTIVE_PART_RESPONSE_MAPPERS[normalizedCaseType]) {
    return RMA_DEFECTIVE_PART_RESPONSE_MAPPERS[normalizedCaseType];
  }
  if (isWarranty(normalizedCaseType)) {
    return mapDraftResponseToFormData;
  }
  console.warn(
    `[DraftMapperResolver] Unknown caseType "${caseType}" (recordType="${recordType}"). Falling back to warranty mapper.`
  );
  return mapDraftResponseToFormData;
};
