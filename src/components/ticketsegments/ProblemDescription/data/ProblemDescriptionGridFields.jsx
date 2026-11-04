import { REQUEST_REASONS } from "../../../../enums/requestReasons";
import { attachmentFieldConfig } from "../../shared/attachments/attachmentFieldConfig";

export const problemDescriptionGridFields = [
  // Section 1: What is your issue? (Request Reason + Date fields)
  // Note: required status is controlled by condition matrix
  {
    id: "requestReason",
    label: "Request Reason",
    type: "select",
    options: [{ label: "Part Failure", value: REQUEST_REASONS.PART_FAILURE }],
    iconForDropdown: true,
    fullWidth: true,
    section: "issue",
  },
  {
    id: "warrantyException",
    label: "Warranty Exception",
    type: "text",
    fullWidth: true,
    section: "issue",
    subsection: "other",
  },
  {
    id: "serialNumberForAssociatedPart",
    label: "Please provide the serial number that is covered under TPP Warranty",
    type: "text",
    placeholder: "Required to verify active TPP coverage for the main product.",
    fullWidth: true,
    section: "issue",
  },
  {
    id: "repairedProductPartNumber",
    label: "Repaired Product Part Number",
    type: "text",
    iconForSearch: true,
    fullWidth: true,
    section: "issue",
  },
  {
    id: "repairedProductDescription",
    label: "",
    type: "info",
    fullWidth: true,
    section: "issue",
  },
  {
    id: "serviceBulletin",
    label: "Service Bulletin",
    type: "tablewizard",
    hideRequiredIndicator: false,
    fullWidth: true,
    addButtonText: "Add Service Bulletins",
    showAddButton: true,
    showRowNumbers: true,
    allowDelete: true,
    alwaysEditable: false,
    minRows: 0,
    maxRows: null,
    useModal: true,
    customClass: "problem-description-service-bulletins-table",
    section: "issue",
  },

  // Section 2: Have you completed a repair in Atlas? (Radio + Date fields)
  {
    id: "atlasCaseNumber",
    label: "Atlas Case #",
    type: "autocomplete",
    iconForSearch: true,
    fullWidth: true,
    section: "repair",
  },

  // Section 3: Previous Repair History
  {
    id: "previousAtlasNumber",
    label: "Atlas Case # of the previous repair",
    type: "autocomplete",
    iconForSearch: true,
    section: "previousRepair",
  },
  {
    id: "datePreviousRepair",
    label: "Previous Repair Date",
    type: "date",
    section: "previousRepair",
  },

  // Section 4: Explain what your problem is (Text areas)
  {
    id: "subject",
    label: "Subject",
    type: "textarea",
    rows: "3",
    maxLength: 254,
    section: "explanation",
    subsection: "subject",
    fullWidth: true,
  },
  {
    id: "dateReceived",
    label: "Date Received",
    type: "date",
    section: "explanation",
    subsection: "dates",
  },
  {
    id: "dateRepaired",
    label: "Date Repaired/Serviced",
    type: "date",
    section: "explanation",
    subsection: "dates",
  },
  {
    id: "dateDelivered",
    label: "Date Returned",
    type: "date",
    section: "explanation",
    subsection: "dates",
  },
  {
    id: "failureDescription",
    label: "Failure Description",
    type: "textarea",
    rows: "6",
    maxLength: 32000,
    section: "explanation",
    subsection: "other",
  },
  {
    id: "repairDescription",
    label: "Repair Description",
    type: "textarea",
    rows: "6",
    maxLength: 32000,
    section: "explanation",
    subsection: "other",
  },
  {
    id: "symptom",
    label: "Symptom",
    type: "select",
    options: [],
    iconForDropdown: true,
    section: "explanation",
    subsection: "other",
  },
  {
    id: "failure",
    label: "Failure",
    type: "select",
    options: [],
    iconForDropdown: true,
    section: "explanation",
    subsection: "other",
  },
  {
    id: "reasonForApprovalRequest",
    label: "Reason for Approval Request",
    type: "textarea",
    rows: "6",
    section: "explanation",
    maxLength: 32000,
    subsection: "other",
    fullWidth: true,
  },
  {
    id: "approverName",
    label: "Trimble Contact / Approver Name",
    type: "text",
    section: "explanation",
    subsection: "other",
    fullWidth: true,
  },
  // Section : Case Reference (spans full width)
  {
    id: "caseReferenceNumber",
    label: "Case Reference Number",
    type: "chipsInput",
    placeholder: "",
    chipLabelKey: "caseReference",
    fullWidth: true,
    section: "explanation",
    subsection: "other",
  },
  attachmentFieldConfig({
    section: "explanation",
    subsection: "other",
  }),
];

// Section metadata for UI organization
export const problemDescriptionSections = {
  issue: {
    id: "issue",
    title: "What type of issue are we looking at?",
    description: null,
  },
  repair: {
    id: "repair",
    title: "Have you completed a repair in Atlas?",
    description: null,
  },
  previousRepair: {
    id: "previousRepair",
    title: "Previous Repair History",
    description: null,
  },
  explanation: {
    id: "explanation",
    title: "Explain what your problem is",
    description: null,
  },
};
