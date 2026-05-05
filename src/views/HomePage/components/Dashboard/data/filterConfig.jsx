export const filterConfig = {
  requestType: {
    title: "Request Type",
    options: [
      { key: "warrantyClaim", label: "Warranty Claim" },
      { key: "draft", label: "Draft" },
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
    ],
  },
  requested: {
    title: "Requested",
    options: [
      { key: "byOther", label: "By other" },
      { key: "byMe", label: "By me" },
    ],
  },
};

export const initialFilters = {
  requestType: {
    warrantyClaim: true,
    draft: true,
  },
  status: {
    new: true,
    inProgress: true,
    approved: true,
    rejected: true,
    waitingOnCustomer: true,
    escalated: true,
    closed: true,
  },
  requested: {
    byOther: true,
    byMe: true,
  },
};
