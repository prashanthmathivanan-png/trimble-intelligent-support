import { getAllCaseTypes } from "../../../../../enums/caseTypes";

// TODO - Remove this filterKey tweak or come up with a strategy to properly
// handle Service Support filter
const caseTypeOptions = getAllCaseTypes()
  .filter((ct) => ct.filterKey !== "repairAssistance" && ct.filterKey !== "servicePartsSupport")
  .map((ct) => ({
    key: ct.key,
    label:
      ct.filterKey === "administrativeAssistance"
        ? "Service Support"
        : ct.key === "rmaUpgrade"
          ? "RMA Upgrade"
          : ct.apiValue,
  }));

export const filterConfig = {
  requestType: {
    title: "Request Type",
    options: [...caseTypeOptions, { key: "draft", label: "Draft" }],
  },
  requested: {
    title: "Requested",
    options: [
      { key: "byOther", label: "By other" },
      { key: "byMe", label: "By me" },
    ],
  },
  status: {
    title: "Status",
    options: [
      { key: "new", label: "New" },
      { key: "inProgress", label: "In-Progress" },
      { key: "approved", label: "Approved" },
      { key: "rejected", label: "Rejected" },
      { key: "waitingOnCustomer", label: "Waiting On Customer" },
      { key: "escalated", label: "Escalated" },
      { key: "closed", label: "Closed" },
      { key: "authorized", label: "Authorized" },
      { key: "pendingParts", label: "Pending Parts" },
      { key: "repairComplete", label: "Repair Complete" },
      { key: "pending", label: "Pending" },
      { key: "reviewInProgress", label: "Review in progress" },
      { key: "solutionProvided", label: "Solution Provided" },
      { key: "expired", label: "Expired" },
      { key: "awaitingEstimateApproval", label: "Awaiting Estimate Approval" },
      { key: "needInfo", label: "Need Info" },
      { key: "resolved", label: "Resolved" },
      { key: "onHold", label: "On Hold" },
      { key: "waitingOnReturn", label: "Waiting on Return" },
    ],
  },
};

const initialRequestTypeFilters = getAllCaseTypes()
  .filter((ct) => ct.filterKey !== "repairAssistance" && ct.filterKey !== "servicePartsSupport")
  .reduce(
    (acc, ct) => {
      acc[ct.key] = true;
      return acc;
    },
    { draft: true }
  );

export const initialFilters = {
  requestType: initialRequestTypeFilters,
  requested: {
    byOther: true,
    byMe: true,
  },
  status: {
    new: true,
    inProgress: true,
    approved: true,
    rejected: true,
    waitingOnCustomer: true,
    escalated: true,
    closed: true,
    authorized: true,
    pendingParts: true,
    repairComplete: true,
    pending: true,
    reviewInProgress: true,
    solutionProvided: true,
    expired: true,
    awaitingEstimateApproval: true,
    needInfo: true,
    resolved: true,
    onHold: true,
    waitingOnReturn: true,
  },
};
