import { useCallback, useEffect, useState, useRef } from "react";
import SplitPanelSearchTable from "../../../../common/SplitPanelSearchTable/SplitPanelSearchTable";
import { getServiceBulletins } from "../../../../../services/ProductManagementServices/productService";
import {
  serviceBulletinsModalColumns,
  transformServiceBulletinsData,
} from "../../data/ServiceBulletinsTableConfig";
import "./ServiceBulletinsPanel.css";

/**
 * Service Bulletins Panel Component
 * Provides a panel for displaying and selecting service bulletins for a product
 * Designed to render in a split panel layout
 *
 * @param {Object} props
 * @param {Function} props.onClose - Callback when panel closes
 * @param {Function} props.onMultiSelect - Callback when bulletins are selected (multi-select mode)
 * @param {Function} props.onSelect - Callback when a bulletin is selected (single-select mode)
 * @param {string} props.partNumber - Product part number (required for API)
 * @param {string} props.serialNumber - Product serial number (optional for API)
 * @param {Array} props.currentTableData - Current bulletins already in the table (for pre-selection)
 * @param {boolean} props.triggeredLoading - Loading state triggered from parent
 * @param {"single"|"multi"} props.selectionMode - Selection mode for the panel
 */
const ServiceBulletinsPanel = ({
  onClose,
  onMultiSelect,
  onSelect,
  partNumber,
  serialNumber = null,
  currentTableData = [],
  triggeredLoading,
  selectionMode = "multi",
}) => {
  const [bulletins, setBulletins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tooltip, setTooltip] = useState({
    visible: false,
    title: "",
    content: "",
    x: 0,
    y: 0,
  });
  const bulletinsRef = useRef([]);

  // Keep ref in sync with bulletins
  useEffect(() => {
    bulletinsRef.current = bulletins;
  }, [bulletins]);

  useEffect(() => {
    const fetchBulletins = async () => {
      if (!partNumber) {
        setError("Part number is required to fetch service bulletins");
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const response = await getServiceBulletins(partNumber, serialNumber);

        if (response?.data) {
          const transformedData = transformServiceBulletinsData(response.data);
          setBulletins(transformedData);
        } else {
          setBulletins([]);
        }
      } catch (err) {
        setError(err.message || "Failed to fetch service bulletins");
        setBulletins([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBulletins();
  }, [partNumber, serialNumber]);

  useEffect(() => {
    if (bulletins.length === 0 || loading || triggeredLoading) return;

    const handleMouseOver = (e) => {
      const row = e.target.closest("tbody tr:not(.modus-wc-table-header-row)");
      if (!row) return;

      const rows = Array.from(
        row.parentElement.querySelectorAll("tr:not(.modus-wc-table-header-row)")
      );
      const rowIndex = rows.indexOf(row);

      const currentBulletins = bulletinsRef.current;
      if (rowIndex >= 0 && rowIndex < currentBulletins.length) {
        const bulletin = currentBulletins[rowIndex];
        setTooltip({
          visible: true,
          title: bulletin.summary ? "Bulletin Description" : "",
          content: bulletin.summary || "No additional details are available for this bulletin.",
          x: e.clientX + 20,
          y: e.clientY - 20,
        });
      }
    };

    const handleMouseMove = (e) => {
      const row = e.target.closest("tbody tr:not(.modus-wc-table-header-row)");
      if (!row) return;

      setTooltip((prev) => ({
        ...prev,
        x: e.clientX + 20,
        y: e.clientY - 20,
      }));
    };

    const handleMouseOut = (e) => {
      const row = e.target.closest("tbody tr:not(.modus-wc-table-header-row)");
      if (!row) return;

      const relatedTarget = e.relatedTarget;
      if (!relatedTarget || !row.contains(relatedTarget)) {
        setTooltip((prev) => ({ ...prev, visible: false }));
      }
    };

    const timeout = setTimeout(() => {
      const tableContainer = document.querySelector("#service-bulletins-panel");
      if (!tableContainer) return;

      const tbody = tableContainer.querySelector("tbody");
      if (tbody) {
        tbody.addEventListener("mouseover", handleMouseOver);
        tbody.addEventListener("mousemove", handleMouseMove);
        tbody.addEventListener("mouseout", handleMouseOut);
      }
    }, 200);

    return () => {
      clearTimeout(timeout);
      const tableContainer = document.querySelector("#service-bulletins-panel");
      if (tableContainer) {
        const tbody = tableContainer.querySelector("tbody");
        if (tbody) {
          tbody.removeEventListener("mouseover", handleMouseOver);
          tbody.removeEventListener("mousemove", handleMouseMove);
          tbody.removeEventListener("mouseout", handleMouseOut);
        }
      }
    };
  }, [bulletins.length, loading, triggeredLoading]); // Run when data is loaded

  const isSingleSelect = selectionMode === "single";

  const handleMultiRowSelect = useCallback(
    (selectedRows) => {
      if (onMultiSelect) {
        onMultiSelect(selectedRows);
      }
    },
    [onMultiSelect]
  );

  const handleRowSelect = useCallback(
    (selectedRow) => {
      if (onSelect) {
        onSelect(selectedRow);
        return;
      }

      if (onMultiSelect) {
        onMultiSelect([selectedRow]);
      }
    },
    [onSelect, onMultiSelect]
  );

  return (
    <>
      <div className="service-bulletins-panel-wrapper">
        <SplitPanelSearchTable
          panelId="service-bulletins-panel"
          title="Service Bulletins"
          onClose={onClose}
          onRowSelect={isSingleSelect ? handleRowSelect : undefined}
          onMultiRowSelect={isSingleSelect ? undefined : handleMultiRowSelect}
          columns={serviceBulletinsModalColumns}
          data={bulletins}
          loading={triggeredLoading || loading}
          error={error}
          noResultsMessage="No service bulletins found for this product."
          selectable={isSingleSelect ? "single" : "multi"}
          addButtonText={isSingleSelect ? undefined : "Add Selected Bulletins"}
          cancelButtonText="Cancel"
          hover={true}
          paginated={false}
          initialSelectedRows={isSingleSelect ? [] : currentTableData}
        />
      </div>
      {tooltip.visible && (
        <div
          className="service-bulletin-tooltip-fixed"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
          }}
        >
          {tooltip.title && <div className="service-bulletin-tooltip-title">{tooltip.title}</div>}
          <div className="service-bulletin-tooltip-content">{tooltip.content}</div>
        </div>
      )}
    </>
  );
};

export default ServiceBulletinsPanel;
