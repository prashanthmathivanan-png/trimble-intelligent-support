export const EXTERNAL_STATUS_BADGE_CLASS = {
  // Grey — New
  New: "status-badge-new",

  // Yellow — Draft
  Draft: "status-badge-waiting",

  // Green — Done
  Closed: "status-badge-closed",
  "Solution Provided": "status-badge-closed",
  Resolved: "status-badge-closed",

  // Red — Blocked
  Rejected: "status-badge-rejected",
  Expired: "status-badge-rejected",
  "Awaiting Estimate Approval": "status-badge-rejected",
  "Waiting On Customer": "status-badge-rejected",
  "Waiting on Return": "status-badge-rejected",
  "Waiting On Return": "status-badge-rejected",
  "Need Info": "status-badge-rejected",
  "Additional Info Required": "status-badge-rejected",
  "On Hold": "status-badge-rejected",

  // Blue — In progress
  "In-Progress": "status-badge-in-progress",
  "In Progress": "status-badge-in-progress",
  Open: "status-badge-in-progress",
  Authorized: "status-badge-in-progress",
  "Pending Parts": "status-badge-in-progress",
  "Repair Complete": "status-badge-in-progress",
  Pending: "status-badge-in-progress",
  Escalated: "status-badge-in-progress",
  "Review in progress": "status-badge-in-progress",
  Approved: "status-badge-approved",
};

export const getExternalStatusBadgeClass = (status) => {
  if (!status) return "status-badge-default";
  return EXTERNAL_STATUS_BADGE_CLASS[status] || "status-badge-default";
};
