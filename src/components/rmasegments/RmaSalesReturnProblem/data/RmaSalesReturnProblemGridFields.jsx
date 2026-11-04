import { attachmentFieldConfig } from "../../../ticketsegments/shared/attachments/attachmentFieldConfig";

export const rmaSalesReturnProblemGridFields = [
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
    id: "description",
    label: "Description",
    type: "textarea",
    rows: "3",
    maxLength: 32000,
    fullWidth: true,
    section: "problem",
  },
  {
    id: "quantity",
    label: "Quantity",
    type: "number",
    min: 1,
    section: "problem",
    fullWidth: true,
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

export const rmaSalesReturnProblemSections = {
  problem: {
    id: "problem",
    title: "Explain what your problem is",
  },
};
