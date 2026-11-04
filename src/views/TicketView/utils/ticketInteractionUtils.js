import { CASE_TYPES } from "../../../enums/caseTypes";

export const CASE_ORIGINS = {
  TIS: "TIS",
  MTP: "MTP",
  ATLAS: "Atlas",
};

/**
 * Comments and attachments are blocked for MTP on every case type.
 * Warranty claims additionally allow only TIS; other flows allow every origin except MTP.
 */
export const isTicketInteractionDisabled = (origin, caseType) => {
  if (origin === CASE_ORIGINS.MTP) {
    return true;
  }

  if (caseType === CASE_TYPES.DEALER_WARRANTY_CLAIM) {
    return origin !== CASE_ORIGINS.TIS && origin !== CASE_ORIGINS.ATLAS;
  }

  return false;
};
