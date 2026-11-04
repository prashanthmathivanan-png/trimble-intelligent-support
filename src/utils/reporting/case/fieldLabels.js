export const SKIP_FIELD_KEYS = new Set([
  "id",
  "customProductInformationTitle",
  "customProblemDescriptionTitle",
  "customRequestorTitle",
  "customExpensesTitle",
  "hideAttachmentSection",
  "serialized",
  "attachments",
  "bulletinIds",
  "accountRates",
  "isWarrantable",
  "warranty",
  "missingPrice",
  "isPartRecentlyPurchased",
  "isPartPickedFromBom",
  "apiPrice",
  "apiMsg",
  "syncStatus",
  "syncError",
  "meta",
  "contentType",
  "attachmentId",
  "sectionNumber",
  "partType",
  "partLabourHours",
  "additionalReimbursement",
  "additionalReimbursementAmount",
  "distributionPartnerAccountId",
  "distributionPartnerID",
  "files",
  "returnAddressUiMode",
  "returnAddressSelection",
  "addressId",
  "saveToAccountProfile",
]);

/** Expense-section scalars that duplicate table/resolution currency totals and should not print. */
export const EXPENSE_SKIP_SCALAR_KEYS = new Set(["totalLabor"]);

/** Numeric amount keys formatted with the case currency in expense tables. */
export const EXPENSE_CURRENCY_KEYS = new Set([
  "unitPrice",
  "totalPartCost",
  "labourChargePerHour",
  "adjustedAmount",
  "totalLaborCost",
  "price",
  "total",
]);

export const SECTION_TITLES = {
  productInformation: "Product Information",
  problemDescription: "Problem Description",
  requestor: "Requestor",
  expenses: "Expenses",
  serviceProblem: "Service Problem",
  serviceContact: "Service Contact",
  repairProductInfo: "Product Information",
  repairProblem: "Problem",
  basicInformation: "Basic Information",
  problem: "Problem",
  contact: "Contact",
  rmaProductInformation: "Product Information",
  rmaCaseType: "Case Type",
  rmaProblem: "Problem",
  rmaRequestor: "Requestor",
  rmaExpenses: "Expenses",
  resolution: "Resolution",
};

export const FIELD_LABELS = {
  serialNumber: "Serial Number",
  partNumber: "Part Number",
  productDescription: "Product Description",
  productName: "Product Name",
  salesOrderNumber: "Sales Order Number",
  salesOrder: "Sales Order",
  planType: "Plan Type",
  policyType: "Policy Type",
  policyNumber: "Policy Number",
  contractType: "Contract Type",
  businessArea: "Business Area",
  registrationStatus: "Registration Status",
  serialNumberStatus: "Serial Number Status",
  warrantyEndDate: "Warranty End Date",
  subject: "Subject",
  failureDescription: "Failure Description",
  dateReceived: "Date Received",
  dateRepaired: "Date Repaired",
  dateDelivered: "Date Delivered",
  requestReason: "Request Reason",
  failureCategory: "Failure Category",
  repairDescription: "Repair Description",
  symptom: "Symptom",
  failure: "Failure",
  atlasCaseNumber: "Atlas Case Number",
  previousAtlasNumber: "Previous Atlas Number",
  datePreviousRepair: "Date Previous Repair",
  technicalAnalysis: "Technical Analysis",
  stepsTakenToVerifyFailure: "Steps Taken to Verify Failure",
  failureVerified: "Failure Verified",
  pendingDevelopment: "Pending Development",
  priority: "Priority",
  technicianEmail: "Technician Email",
  technicianName: "Technician Name",
  contact: "Contact",
  contactInfo: "Contact Info",
  contactEmail: "Contact Email",
  distributionPartner: "Distribution Partner",
  distributionPartnerInfo: "Distribution Partner Info",
  partnerReferenceNumber: "Partner Reference Number",
  dateApprovedAndClosed: "Date Approved - Date Closed",
  additionalComments: "Additional Comments",
  totalParts: "Total Parts",
  totalLabor: "Total Labor",
  totalOtherCosts: "Total Other Costs",
  totalAmount: "Total Amount",
  isFieldServiceJob: "Field Service Job",
  caseReferenceNumber: "Case Reference Number",
  reasonForApprovalRequest: "Reason for Approval Request",
  approverName: "Approver Name",
  serviceBulletinExternalId: "Service Bulletin",
  otherServiceBulletins: "Other Service Bulletins",
  poNumber: "PO#",
  serviceCenter: "Service Center",
  formOfPayment: "Form of Payment",
};

/** Explicit display order for resolution amount summary fields. */
export const RESOLUTION_AMOUNT_FIELD_ORDER = [
  "totalParts",
  "totalOtherCosts",
  "totalLabor",
  "totalAmount",
];

/** Sections rendered before remaining case sections. */
export const PRIORITY_SECTION_KEYS = ["resolution", "expenses", "rmaExpenses"];

export const formatLabel = (key) => {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return String(key)
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase())
    .trim();
};
