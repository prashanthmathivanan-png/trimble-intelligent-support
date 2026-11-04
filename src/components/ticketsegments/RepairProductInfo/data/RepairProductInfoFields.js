import { productInformationGridFields } from "../../ProductInformation/data/ProductInformationGridFields";

const INCLUDED_SECTIONS = new Set(["search", "details", "warranty"]);

export const repairProductInfoGridFields = productInformationGridFields.filter((field) =>
  INCLUDED_SECTIONS.has(field.section)
);

export const repairProductInfoSections = {
  search: {
    id: "search",
    title: "Please provide either a Serial Number or a Part Number to continue",
  },
  details: {
    id: "details",
    title: "Product Information",
  },
  warranty: {
    id: "warranty",
    title: "Warranty Information",
  },
};
