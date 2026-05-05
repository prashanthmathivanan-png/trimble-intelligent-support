// Static field definitions - event handlers and dynamic data will be attached in the component
export const requestorGridFields = [
  // Row 1 - with extra gap below this row
  {
    id: "distributionPartner",
    label: "Distribution Partner",
    type: "text",
    required: true,
    iconForSearch: true,
  },
  {
    id: "contact",
    label: "Contact",
    type: "text",
    iconForSearch: true,
  },
  {
    id: "emptyRow1",
    label: "",
    type: "empty",
  },

  // Row 2 - Information display fields
  {
    id: "distributionPartnerInfo",
    label: "",
    type: "info",
    // value: "Distribution Partner Info will be displayed here"
  },
  {
    id: "contactInfo",
    label: "",
    type: "info",
    // value: "Contact Info will be displayed here"
  },
  {
    id: "emptyRow2",
    label: "",
    type: "empty",
  },

  // Row 3 - with extra gap below this row for potential large descriptions
  {
    id: "technicianName",
    label: "Technician Name",
    type: "autocomplete",
    required: true,
    iconForSearch: true,
  },
  {
    id: "technicianEmail",
    label: "Technician E-Mail",
    type: "autocomplete",
    required: true,
    iconForSearch: true,
  },
  {
    id: "emptyRow3",
    label: "",
    type: "empty",
  },
];
