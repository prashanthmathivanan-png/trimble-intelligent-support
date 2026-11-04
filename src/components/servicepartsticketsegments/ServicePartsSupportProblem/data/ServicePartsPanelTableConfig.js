/**
 * Column config for Service Parts Support "Add Parts" panel.
 */
export const servicePartsPanelColumns = [
  {
    id: "partNumber",
    header: "Part Number",
    accessor: "partNumber",
    width: "140px",
  },
  {
    id: "partDescription",
    header: "Description",
    accessor: "partDescription",
    width: "280px",
  },
  {
    id: "globalBusinessArea",
    header: "GS Business Area",
    accessor: "globalBusinessArea",
    width: "140px",
  },
  {
    id: "businessArea",
    header: "Business Area",
    accessor: "businessArea",
    width: "120px",
  },
  {
    id: "partLabourHours",
    header: "Part Labor Hours",
    accessor: "partLabourHours",
    width: "120px",
    cellRenderer: (value) => (value ? String(value) : "-"),
  },
  {
    id: "partType",
    header: "Part Type",
    accessor: "partType",
    width: "120px",
    cellRenderer: (value) => (value ? String(value) : "-"),
  },
  {
    id: "partReturn",
    header: "Part Return",
    accessor: "partReturn",
    width: "100px",
    cellRenderer: (value) => (value ? String(value) : "-"),
  },
  {
    id: "serviceType",
    header: "Service Type",
    accessor: "serviceType",
    width: "100px",
    cellRenderer: (value) => (value ? String(value) : "-"),
  },
  {
    id: "accessory",
    header: "Accessory",
    accessor: "accessory",
    width: "100px",
    cellRenderer: (value) => (value ? String(value) : "-"),
  },
  {
    id: "isMultiPack",
    header: "Is MultiPack",
    accessor: "isMultiPack",
    width: "100px",
    cellRenderer: (value) => (value ? "Is MultiPack" : "No"),
  },
  {
    id: "multiPackQuantity",
    header: "MultiPack Qty",
    accessor: "multiPackQuantity",
    width: "100px",
  },
];

/**
 * Map API service-parts rows into table/chip shape.
 * @param {Array} apiData
 * @returns {Array}
 */
export const transformServicePartsCatalogData = (apiData = []) =>
  (Array.isArray(apiData) ? apiData : [])
    .map((part) => {
      const partNumber = part.servicePartNumber || part.partNumber || "";
      const isMultiPack = Boolean(part.isMultiPack);
      const multiPackQuantity = part.multiPackQuantity;

      return {
        id: partNumber,
        partNumber,
        partDescription: part.partDescription || "",
        partType: part.partType || "",
        businessArea: part.businessArea || "",
        globalBusinessArea: part.globalBusinessArea || "",
        partLabourHours: part.labourHours ?? part.partLabourHours ?? "",
        partReturn: part.partReturn || "",
        serviceType: part.serviceType || "",
        accessory: part.accessory || "",
        isMultiPack,
        multiPackQuantity,
      };
    })
    .filter((part) => Boolean(part.partNumber));
