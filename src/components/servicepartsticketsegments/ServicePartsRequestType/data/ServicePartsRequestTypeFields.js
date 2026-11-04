import { SERVICE_PARTS_REASON_OPTIONS } from "../../../../enums/servicePartsReasons";

export const servicePartsRequestTypeGridFields = [
  {
    id: "reason",
    label: "Reason",
    type: "select",
    options: SERVICE_PARTS_REASON_OPTIONS,
    iconForDropdown: true,
    section: "requestType",
    fullWidth: true,
  },
];

export const servicePartsRequestTypeSections = {
  requestType: {
    id: "requestType",
    title: "",
  },
};
