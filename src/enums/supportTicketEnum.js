export const SUPPORT_INDUSTRIES = {
  CIVIL_CONSTRUCTION: "Civil Construction",
  GEOSPATIAL: "Geospatial",
  TRIMBLE_ADVANCED_POSITIONING: "Trimble Advanced Positioning",
  BCFS: "Building Construction",
};

export const CIVIL_CONSTRUCTION_CORE_APPLICATIONS = {
  EARTHWORKS: "Earthworks",
  GCS900: "GCS900",
  ROADWORKS: "Roadworks",
  GROUNDWORKS: "Groundworks",
  TMC: "TMC",
  WORKS_MANAGER: "WorksManager",
  OFFICE_SOFTWARE: "Trimble Business Center",
  FIELD_SOFTWARE: "Siteworks",
  DATA_COLLECTOR: "Data Collector",
  TOTAL_STATION: "Total Station",
  GNSS_RECEIVER: "GNSS Receiver",
  LIFTING_SOLUTIONS: "Lifting Solutions",
};

export const TRIMBLE_ADVANCED_POSITIONING_CORE_APPLICATIONS = {
  TAP_REALTIME_NETWORKS: "Realtime Networks",
};

export const GEOSPATIAL_CORE_APPLICATIONS = {
  SURVEY: "Survey",
  SPECTRA_GEOSPATIAL: "Spectra Geospatial",
  MGIS: "MGIS",
  MONITORING: "Monitoring",
  MOBILE_MAPPING: "Mobile Mapping",
  GEOSPATIAL_LICENSING: "Geospatial Licensing",
  FORENSICS: "Forensics",
};

export const BCFS_CORE_APPLICATIONS = {
  BCFS: "BCFS",
};

const createOptionFromValue = (value) => ({ label: value, value });

const createCoreApplicationOptions = (coreApplications) =>
  Object.values(coreApplications).map(createOptionFromValue);

export const BUSINESS_SECTOR_OPTIONS = [
  { label: "", value: "" },
  ...Object.values(SUPPORT_INDUSTRIES).map(createOptionFromValue),
];

export const CIVIL_CONSTRUCTION_CORE_APPLICATION_OPTIONS = createCoreApplicationOptions(
  CIVIL_CONSTRUCTION_CORE_APPLICATIONS
);

export const TRIMBLE_ADVANCED_POSITIONING_CORE_APPLICATION_OPTIONS = createCoreApplicationOptions(
  TRIMBLE_ADVANCED_POSITIONING_CORE_APPLICATIONS
);

export const GEOSPATIAL_CORE_APPLICATION_OPTIONS = createCoreApplicationOptions(
  GEOSPATIAL_CORE_APPLICATIONS
);

export const BCFS_CORE_APPLICATION_OPTIONS = createCoreApplicationOptions(BCFS_CORE_APPLICATIONS);
