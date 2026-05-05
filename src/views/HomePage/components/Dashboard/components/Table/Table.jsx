import { ModusWcTable } from "@trimble-oss/moduswebcomponents-react";
import "./Table.css";

const Table = ({ columns, data, onRowClick }) => {
  return (
    <div className="cases-table-wrapper">
      <ModusWcTable
        columns={columns}
        data={data}
        hover={true}
        sortable={true}
        onRowClick={onRowClick}
      />
    </div>
  );
};

export default Table;
