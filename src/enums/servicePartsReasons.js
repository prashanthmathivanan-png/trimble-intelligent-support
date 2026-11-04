/**
 * Service Parts Support request-reason options.
 * Backend catalog API is not ready yet — until that API comes we keep using
 * these fixed values and will switch to the API once it is available.
 */
export const SERVICE_PARTS_REASON_OPTIONS = [
  { value: "", label: "" },
  { value: "Service Part Inquiry", label: "Service Part Inquiry" },
  { value: "Service Parts I-store", label: "Service Parts I-store" },
  { value: "Service Price Inquiry", label: "Service Price Inquiry" },
  { value: "Service Part Order Status", label: "Service Part Order Status" },
];

/** Current + legacy draft values that mean Order Status. */
export const SERVICE_PARTS_ORDER_STATUS_REASONS = ["Service Part Order Status", "Order Status"];

export const isServicePartsOrderStatusReason = (reason) =>
  SERVICE_PARTS_ORDER_STATUS_REASONS.includes(String(reason || "").trim());
