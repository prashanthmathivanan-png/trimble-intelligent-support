import { CIVIL_CONSTRUCTION_CORE_APPLICATIONS, SUPPORT_INDUSTRIES } from "./supportTicketEnum";

export const ATTACHMENT_FOOTER_TEXTS = {
  SITE_AND_SNAPSHOT:
    "*Make sure you provide one or more of the following - Screenshots of any error messages, Site and equipment setup photos, A system snapshot taken immediately after the issue occurs or Videos demonstrating the problem.",
  OFFICE_SOFTWARE:
    "*Make sure you provide one or more of the following - Screenshots of any error messages, TBC Project archive, Videos demonstrating the problem.",
  FIELD_SOFTWARE:
    "*Make sure you provide one or more of the following - Screenshots of any error messages, TBC Project archive, Zipped copy of the Trimble Siteworks Diagnostic Data folder, Videos demonstrating the problem.",
  HARDWARE:
    "* Please provide one or more of the following - screenshots of any error messages or videos demonstrating the problem.",
  LIFTING_SOLUTIONS:
    "* Please provide one or more of the following - Screenshots of any error messages, Site or equipment setup photos, Videos demonstrating the problem, Zsnaps, TIM logs, or other relevant log files.",
  TAP: "*For larger file sizes > 50MB please let us know and we can arrange alternate transfer methods",
  GNSS_RECEIVER:
    "* Please provide one or more of the following - screenshots of any error messages, site and equipment setup photos, videos demonstrating the problem, GNSS receiver clone files or T04 files",
};

export const ATTACHMENT_FOOTER_BY_CORE_APPLICATION = {
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.EARTHWORKS]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GCS900]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.ROADWORKS]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.TMC]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GROUNDWORKS]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.WORKS_MANAGER]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.OFFICE_SOFTWARE]: ATTACHMENT_FOOTER_TEXTS.OFFICE_SOFTWARE,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.FIELD_SOFTWARE]: ATTACHMENT_FOOTER_TEXTS.FIELD_SOFTWARE,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.DATA_COLLECTOR]: ATTACHMENT_FOOTER_TEXTS.HARDWARE,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.TOTAL_STATION]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.GNSS_RECEIVER]: ATTACHMENT_FOOTER_TEXTS.GNSS_RECEIVER,
  [CIVIL_CONSTRUCTION_CORE_APPLICATIONS.LIFTING_SOLUTIONS]:
    ATTACHMENT_FOOTER_TEXTS.LIFTING_SOLUTIONS,
};

export const ATTACHMENT_FOOTER_BY_BUSINESS_SECTOR = {
  [SUPPORT_INDUSTRIES.BCFS]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [SUPPORT_INDUSTRIES.GEOSPATIAL]: ATTACHMENT_FOOTER_TEXTS.SITE_AND_SNAPSHOT,
  [SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING]: ATTACHMENT_FOOTER_TEXTS.TAP,
};
