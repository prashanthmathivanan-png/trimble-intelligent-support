export const CORE_APPLICATION_OPTIONS = [{ label: "", value: "" }];

export const basicInformationGridFields = [
  {
    id: "businessSector",
    label: "Business Sector",
    type: "select",
    options: CORE_APPLICATION_OPTIONS,
    iconForDropdown: true,
    section: "basic",
  },
  {
    id: "coreApplication",
    label: "Core Application",
    type: "select",
    options: CORE_APPLICATION_OPTIONS,
    iconForDropdown: true,
    section: "basic",
  },
];

// Section metadata for UI organization
export const basicInformationSections = {
  basic: {
    id: "basic",
    title: "Help us find your device on our database",
  },
};
