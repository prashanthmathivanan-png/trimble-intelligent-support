// Static field definitions - event handlers and dynamic data will be attached in the component
export const problemDescriptionGridFields = [
  // Row 1
  {
    id: "requestReason",
    label: "Request Reason",
    type: "select",
    required: true,
    options: [{ label: "Part Failure", value: "Part Failure" }],
    iconForDropdown: true,
    extraGap: true,
  },
  { id: "empty1", type: "empty", extraGap: true },
  { id: "empty2", type: "empty", extraGap: true },

  // Row 2
  {
    id: "subject",
    label: "Subject",
    type: "textarea",
    required: true,
    rows: "3",
  },
  {
    id: "failureDescription",
    label: "Failure Description",
    type: "textarea",
    required: true,
    rows: "3",
  },
  {
    id: "repairDescription",
    label: "Repair Description",
    type: "textarea",
    required: false,
    rows: "3",
  },

  // Row 3 - with extra gap below
  {
    id: "symptom",
    label: "Symptom",
    type: "select",
    options: [],
    iconForDropdown: true,
    extraGap: true,
  },
  {
    id: "failure",
    label: "Failure",
    type: "select",
    options: [],
    iconForDropdown: true,
    extraGap: true,
  },
  // {
  //   id: "outOfBoxFailure",
  //   label: "Out of Box Failure",
  //   type: "checkbox",
  //   tooltip:
  //     "A brand-new item that fails to work correctly upon first use or was damaged when received",
  //   extraGap: true,
  // },
  { id: "empty3", type: "empty", extraGap: true },

  // Row 4 - file upload (spans full width)
  {
    id: "files",
    label: "Upload Files",
    type: "fileupload",
    acceptFileTypes: ".pdf,.jpg,.png,.doc",
    includeStateIcon: false,
    multiple: true,
    maxTotalFileSizeBytes: 50 * 1024 * 1024,
    maxFiles: 10,
    invalidFileTypeMessage: "File type not supported!!",
    successMessage: "",
    fullWidth: true,
  },
];
