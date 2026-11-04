import { CASE_TYPES, CASE_TYPE_CONFIG, isRmaCaseType } from "../../enums/caseTypes";
import { mapCaseResponseToFormData } from "./caseDataMapper";
import {
  mapRmaCaseResponseToFormData,
  mapRmaUpgradeCaseResponseToFormData,
} from "./rmaCaseDataMapper";
import { mapServiceSupportCaseToViewData } from "./serviceSupportViewAdapter";
import { mapSupportTicketCaseToViewData } from "./SupportMappers/supportTicketViewAdapter";

const SUPPORT_CASE_API_VALUE = CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET]?.apiValue;

const parseCaseDataPayload = (rawData) => {
  if (!rawData) return {};
  if (typeof rawData === "object") return rawData;
  if (typeof rawData !== "string") return {};

  try {
    return JSON.parse(rawData);
  } catch {
    return {};
  }
};

const isServiceSupportCase = (caseType, caseData) => {
  const dataPayload = parseCaseDataPayload(caseData?.data);
  const routeType = dataPayload?.routeType || dataPayload?.recordType || "";

  return (
    caseType === CASE_TYPES.SERVICE_SUPPORT ||
    caseType === CASE_TYPES.ADMINISTRATIVE_ASSISTANCE ||
    caseType === CASE_TYPES.REPAIR_ASSISTANCE ||
    caseData?.caseType === CASE_TYPES.SERVICE_SUPPORT ||
    routeType === CASE_TYPES.ADMINISTRATIVE_ASSISTANCE ||
    routeType === CASE_TYPES.REPAIR_ASSISTANCE
  );
};

const isSupportTicketCase = (caseType, caseData) =>
  caseType === CASE_TYPES.SUPPORT_TICKET ||
  caseType === SUPPORT_CASE_API_VALUE ||
  caseData?.caseType === CASE_TYPES.SUPPORT_TICKET ||
  caseData?.caseType === SUPPORT_CASE_API_VALUE;

const isWarrantyClaimCase = (caseType, caseData) =>
  caseType === CASE_TYPES.DEALER_WARRANTY_CLAIM ||
  caseData?.caseType === CASE_TYPES.DEALER_WARRANTY_CLAIM;

const isRmaCase = (caseType, caseData) =>
  isRmaCaseType(caseType) || isRmaCaseType(caseData?.caseType);

const isRmaUpgradeCase = (caseType, caseData) =>
  caseType === CASE_TYPES.RMA_UPGRADE || caseData?.caseType === CASE_TYPES.RMA_UPGRADE;

export const mapCaseViewData = (caseData, caseType) => {
  if (isServiceSupportCase(caseType, caseData)) {
    return mapServiceSupportCaseToViewData(caseData, caseType);
  }

  if (isSupportTicketCase(caseType, caseData)) {
    return mapSupportTicketCaseToViewData(caseData);
  }

  if (isRmaUpgradeCase(caseType, caseData)) {
    return mapRmaUpgradeCaseResponseToFormData(caseData);
  }

  if (isRmaCase(caseType, caseData)) {
    return mapRmaCaseResponseToFormData(caseData);
  }

  if (isWarrantyClaimCase(caseType, caseData)) {
    return mapCaseResponseToFormData(caseData);
  }

  return mapCaseResponseToFormData(caseData);
};
