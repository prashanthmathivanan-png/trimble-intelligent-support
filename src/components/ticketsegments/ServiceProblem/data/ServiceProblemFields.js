import { attachmentFieldConfig } from "../../shared/attachments/attachmentFieldConfig";

export const serviceProblemGridFields = [
  {
    id: "subject",
    label: "Subject",
    type: "textarea",
    section: "problem",
    fullWidth: true,
    maxLength: 255,
    rows: 3,
  },
  {
    id: "description",
    label: "Description",
    type: "textarea",
    section: "problem",
    fullWidth: true,
    maxLength: 32000,
    rows: 3,
  },
  {
    id: "stepsToVerify",
    label: "Steps taken to verify the failure",
    type: "textarea",
    section: "problem",
    fullWidth: true,
    maxLength: 255,
    rows: 3,
  },
  {
    id: "serialNumber",
    label: "Serial Number",
    type: "autocomplete",
    iconForSearch: true,
    section: "identifiers",
    maxLength: 255,
  },
  {
    id: "partNumber",
    label: "Part Number/Service Part Number",
    type: "autocomplete",
    iconForSearch: true,
    section: "identifiers",
    maxLength: 255,
  },
  {
    id: "caseReferenceNumber",
    label: "Case Reference Number",
    type: "chipsInput",
    chipLabelKey: "caseReference",
    fullWidth: true,
    section: "identifiers",
  },
  attachmentFieldConfig({ section: "attachments" }),
];

export const serviceProblemSections = {
  problem: { id: "problem", title: "Problem Details" },
  identifiers: { id: "identifiers", title: "" },
  attachments: { id: "attachments", title: "" },
};
