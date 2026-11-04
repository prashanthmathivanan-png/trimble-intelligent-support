/**
 * Configuration for Service Bulletins Table in Problem Description section
 * This file defines the table columns and their rendering logic
 */

/**
 * Column definitions for the Service Bulletins table (displayed in the main table)
 * Columns: Service Bulletin#, Bulletin Overview
 */
export const getServiceBulletinsTableColumns = () => {
  return [
    {
      accessor: "serviceBulletinNumber",
      header: "Service Bulletin#",
      width: "150px",
      editable: false,
    },
    {
      accessor: "bulletinOverview",
      header: "Bulletin Overview",
      width: "300px",
      editable: false,
    },
  ];
};

/**
 * Column definitions for the Service Bulletins modal (search/selection panel)
 * Columns: Service Bulletin#, Bulletin Overview, Bulletin Type, Status, Expiry Date
 */
export const serviceBulletinsModalColumns = [
  {
    id: "serviceBulletinNumber",
    header: "Service Bulletin#",
    accessor: "serviceBulletinNumber",
    width: "150px",
  },
  {
    id: "bulletinOverview",
    header: "Bulletin Overview",
    accessor: "bulletinOverview",
    width: "300px",
  },
  {
    id: "bulletinType",
    header: "Bulletin Type",
    accessor: "bulletinType",
    width: "150px",
  },
  {
    id: "status",
    header: "Status",
    accessor: "status",
    width: "120px",
  },
  {
    id: "expiryDate",
    header: "Expiry Date",
    accessor: "expiryDate",
    width: "120px",
    cellRenderer: (value) => {
      if (!value) return "-";
      try {
        const date = new Date(value);
        if (isNaN(date.getTime())) return value;
        const day = date.getDate();
        const month = date.toLocaleString("default", { month: "long" });
        const year = date.getFullYear();
        return `${day} ${month} ${year}`;
      } catch {
        return value;
      }
    },
  },
];

/**
 * Resolves the bulletin description text from API-backed bulletin data.
 * @param {Object} bulletin - Bulletin row from the API or modal selection
 * @returns {string}
 */
export const getServiceBulletinDescription = (bulletin = {}) =>
  bulletin.summary ||
  bulletin.bulletinDescription ||
  bulletin.description ||
  bulletin.bulletinOverview ||
  bulletin.overview ||
  "";

/**
 * Transform selected service bulletins from modal to table rows
 * Maps from API structure to table format
 * @param {Array} selectedBulletins - Bulletins selected from the modal
 * @returns {Array} Transformed bulletins for table display
 */
export const transformServiceBulletinsFromModal = (selectedBulletins) => {
  return selectedBulletins
    .filter((bulletin) => bulletin.id || bulletin.serviceBulletinNumber)
    .map((bulletin) => ({
      id: bulletin.id || bulletin.serviceBulletinNumber,
      serviceBulletinNumber: bulletin.serviceBulletinNumber || "",
      bulletinOverview: bulletin.bulletinOverview || bulletin.overview || "",
      bulletinType: bulletin.bulletinType || bulletin.type || "",
      status: bulletin.status || "",
      expiryDate: bulletin.expiryDate || "",
      summary: bulletin.summary || "",
    }));
};

/**
 * Transform API service bulletins data to table row format
 * Maps API response structure to internal format
 * @param {Array} apiData - Raw API response data (serviceBulletins array)
 * @returns {Array} Formatted table rows
 */
export const transformServiceBulletinsData = (apiData) => {
  if (!apiData || !Array.isArray(apiData)) {
    return [];
  }

  return apiData
    .filter((bulletin) => bulletin.serviceBulletinNumber)
    .map((bulletin) => ({
      id: bulletin.serviceBulletinNumber,
      serviceBulletinNumber: bulletin.serviceBulletinNumber,
      bulletinOverview: bulletin.bulletinOverview || bulletin.overview || "",
      bulletinType: bulletin.bulletinType || bulletin.type || "",
      status: bulletin.status || "",
      expiryDate: bulletin.expiryDate || "",
      summary: bulletin.summary || "",
    }));
};

export const serviceBulletinsTableColumns = getServiceBulletinsTableColumns();
