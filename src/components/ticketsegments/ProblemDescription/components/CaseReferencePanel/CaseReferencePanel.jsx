import { useCallback } from "react";
import CasesService from "../../../../../services/CaseManagementServices/casesService";
import ScrollPaginatedTable from "../../../../common/ScrollPaginatedTable/ScrollPaginatedTable";
import { convertDateFormat } from "../../../../../utils/DateUtils/dateUtils";

const PAGE_SIZE = 25;

const COLUMNS = [
  { id: "caseReference", header: "Case Reference", accessor: "caseReference" },
  {
    id: "mtpCaseReference",
    header: "MTP Case Reference",
    accessor: "mtpCaseReference",
  },
  { id: "requestType", header: "Request Type", accessor: "requestType" },
  { id: "status", header: "Status", accessor: "status" },
  { id: "serialNumber", header: "Serial Number", accessor: "serialNumber" },
  { id: "partNumber", header: "Part Number", accessor: "partNumber" },
  { id: "subject", header: "Subject", accessor: "subject" },
  { id: "contactEmail", header: "Contact Email", accessor: "contactEmail" },
  {
    id: "submittedDate",
    header: "Submitted Date",
    accessor: "submittedDate",
  },
];

const transformCaseReferenceData = (apiData) => {
  if (!Array.isArray(apiData)) return [];
  return apiData.map((caseRef) => ({
    id: caseRef.caseReferenceNumber || caseRef.id,
    caseReference: caseRef.caseReference ?? caseRef.caseReferenceNumber ?? "",
    mtpCaseReference: caseRef.mtpCaseReference ?? "",
    requestType: caseRef.requestType ?? "",
    status: caseRef.status ?? "",
    serialNumber: caseRef.serialNumber ?? "",
    partNumber: caseRef.partNumber ?? "",
    subject: caseRef.subject ?? "",
    contactEmail: caseRef.contactEmail ?? "",
    submittedDate:
      convertDateFormat(
        caseRef.submittedDate ?? caseRef.submittedAt ?? "",
        "dd month yyyy",
      ) ?? "",
  }));
};

const CaseReferencePanel = ({
  onClose,
  onMultiSelect,
  searchValue,
  initialSelectedRows = [],
}) => {
  const fetchData = useCallback(
    (params) => CasesService.getCaseReferenceNumbers(params),
    [],
  );

  return (
    <ScrollPaginatedTable
      panelId="case-reference-panel"
      title="Case Reference"
      columns={COLUMNS}
      fetchData={fetchData}
      transformData={transformCaseReferenceData}
      pageSize={PAGE_SIZE}
      selectable="multi"
      onMultiRowSelect={onMultiSelect}
      onClose={onClose}
      searchValue={searchValue}
      searchPlaceholder="Search"
      noResultsMessage="No case references found matching your search criteria."
      addButtonText="Add"
      cancelButtonText="Cancel"
      initialSelectedRows={initialSelectedRows}
    />
  );
};

export default CaseReferencePanel;
