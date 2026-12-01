import { CASE_TYPES } from "../../../../../enums/caseTypes";

export const CASE_REASONS_STORAGE_KEY_V1 = "tis.caseReasons.v1";
export const CASE_REASONS_STORAGE_KEY = "tis.caseReasons.v2";

export const MAX_CASE_REASON_SLOTS = 5;

export const SLOT_TYPES = {
  CATEGORY: "category",
  TICKET: "ticket",
  SINGLE: "single",
};

export const ICON_PLUS = "plus";
export const ICON_CLOSE = "close";

export const ICON_PENCIL = "pencil";
export const ICON_VISIBLE = "visibility-on";
export const ICON_HIDDEN = "visibility-off";
export const ICON_EXPAND_LESS = "expand-less";
export const ICON_EXPAND_MORE = "expand-more";

export const CASE_REASON_IDS = {
  SUPPORT: "support",
  RMA: "rma",
  MISSHIPMENT: "misshipment",
  WARRANTY_CLAIM: "warranty-claim",
};

export const CASE_REASONS = [
  {
    id: CASE_REASON_IDS.SUPPORT,
    label: "Support",
    tooltip: "Get help with technical, repair, administrative, or parts support",
    children: [
      {
        id: "technical-support",
        label: "Technical Support",
        tooltip: "Get technical assistance for Trimble hardware or software",
        path: "/support-request",
        caseType: CASE_TYPES.SUPPORT_TICKET,
      },
      {
        id: "repair-support",
        label: "Repair Support",
        tooltip: "Get help with hardware repairs and troubleshooting",
        path: "/repair-support",
        caseType: CASE_TYPES.REPAIR_ASSISTANCE,
      },
      {
        id: "admin-support",
        label: "Admin Support",
        tooltip: "Get help with warranty registration or service administration",
        path: "/service-admin-support",
        caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
      },
      {
        id: "tpp-support",
        label: "TPP Support",
        tooltip: "Get help with TPP warranty coverage",
      },
      {
        id: "service-part-support",
        label: "Service Part Support",
        tooltip: "Get help with service parts orders, shipments, or catalog questions",
        path: "/service-parts-support",
        caseType: CASE_TYPES.SERVICE_PARTS_SUPPORT,
        trackLabel: "Service Parts Support",
      },
    ],
  },
  {
    id: CASE_REASON_IDS.RMA,
    label: "RMA",
    tooltip: "Request an RMA for service, upgrade, or stock return",
    children: [
      {
        id: "service-request",
        label: "Service Request",
        tooltip: "Request service for repair or replacement",
        path: "/rma-request",
        caseType: CASE_TYPES.RMA_REPAIR,
      },
      {
        id: "tech-upgrade",
        label: "Tech Upgrade",
        tooltip: "Request a technology upgrade for an eligible product",
        path: "/rma-request",
        caseType: CASE_TYPES.RMA_UPGRADE,
      },
      {
        id: "inventory-stock-return",
        label: "Inventory / stock return",
        tooltip: "Return inventory or stock to Trimble",
        path: "/rma-request",
        caseType: CASE_TYPES.RMA_SALES_RETURN,
      },
    ],
  },
  {
    id: CASE_REASON_IDS.MISSHIPMENT,
    label: "Misshipment",
    tooltip: "Report an incorrect or unexpected item in your shipment",
    path: "/rma-request",
    caseType: CASE_TYPES.RMA_MISSHIPMENT,
  },
  {
    id: CASE_REASON_IDS.WARRANTY_CLAIM,
    label: "Warranty Claim",
    tooltip: "Submit a warranty claim for reimbursement of services or fees",
    path: "/warranty-claim-request",
    caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM,
  },
];