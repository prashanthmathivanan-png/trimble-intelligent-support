import { attachmentFieldConfig } from "../../../ticketsegments/shared/attachments/attachmentFieldConfig";

export const upgradeProblemDescriptionGridFields = [
  {
    id: "subject",
    label: "Subject",
    type: "textarea",
    rows: "3",
    maxLength: 254,
    fullWidth: true,
    section: "problem",
  },
  {
    id: "failureDescription",
    label: "Description",
    type: "textarea",
    rows: "3",
    maxLength: 32000,
    fullWidth: true,
    section: "problem",
  },
  {
    id: "symptom",
    label: "Symptom",
    type: "select",
    options: [],
    iconForDropdown: true,
    section: "problem",
  },
  {
    id: "failure",
    label: "Failure",
    type: "select",
    options: [],
    iconForDropdown: true,
    section: "problem",
  },
  {
    id: "caseReferenceNumber",
    label: "Case Reference Number",
    type: "chipsInput",
    placeholder: "",
    chipLabelKey: "caseReference",
    fullWidth: true,
    section: "problem",
  },
  attachmentFieldConfig({
    section: "problem",
  }),
];

export const upgradeProblemDescriptionSections = {
  problem: {
    id: "problem",
    title: "Explain what your problem is",
  },
};
