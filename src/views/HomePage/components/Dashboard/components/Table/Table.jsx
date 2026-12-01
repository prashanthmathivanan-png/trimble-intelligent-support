import { ModusWcTable } from "@trimble-oss/moduswebcomponents-react";
import "./Table.css";

const Table = ({ columns, data, onRowClick, density = "comfortable", pinFirstColumn = false }) => {
  return (
    <div className={`cases-table-wrapper ${pinFirstColumn ? "pin-first-column" : ""}`}>
      <ModusWcTable
        columns={columns}
        data={data}
        density={density}
        hover={true}
        sortable={true}
        onRowClick={onRowClick}
      />
    </div>
  );
};

export default Table;
