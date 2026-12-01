import { useState } from "react";
import { ModusWcButton, ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import "./ColumnsDropdown.css";

const LOCKED_COLUMN_ID = "caseNumber";

const ColumnsDropdown = ({
  isOpen,
  onClose,
  allColumns,
  prefs,
  isCustomized,
  onToggleColumn,
  onMoveColumn,
  onSetDensity,
  onSetPinFirstColumn,
  onSetShowAnalytics,
  onReset,
  onSaveView,
  onApplyView,
  onDeleteView,
}) => {
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [viewName, setViewName] = useState("");

  if (!isOpen) return null;

  const byId = new Map(allColumns.map((c) => [c.id, c]));

  const handleSave = () => {
    const name = viewName.trim();
    if (!name) return;
    onSaveView(name);
    setViewName("");
  };

  return (
    <>
      <div className="columns-dropdown-overlay" onClick={onClose} />
      <div className="columns-dropdown" role="dialog" aria-label="Customize table">
        <div className="columns-section">
          <div className="columns-section-header">
            <span className="columns-heading">Saved views</span>
          </div>
          {prefs.views.length === 0 && (
            <span className="columns-helper">No saved views yet</span>
          )}
          {prefs.views.map((view) => (
            <div
              key={view.id}
              className={`columns-view-row ${prefs.activeViewId === view.id ? "active" : ""}`}
            >
              <button
                type="button"
                className="columns-view-apply"
                onClick={() => {
                  onApplyView(view);
                  onClose();
                }}
              >
                {prefs.activeViewId === view.id && <ModusWcIcon name="check" size="xs" />}
                <span>{view.name}</span>
              </button>
              <button
                type="button"
                className="columns-icon-btn"
                aria-label={`Delete view ${view.name}`}
                onClick={() => onDeleteView(view.id)}
              >
                <ModusWcIcon name="delete" size="xs" />
              </button>
            </div>
          ))}
          <div className="columns-save-view">
            <input
              className="columns-input"
              placeholder="Save current setup as view…"
              value={viewName}
              onChange={(e) => setViewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
              maxLength={40}
            />
            <ModusWcButton size="sm" color="primary" disabled={!viewName.trim()} onClick={handleSave}>
              Save
            </ModusWcButton>
          </div>
        </div>

        <div className="columns-section">
          <div className="columns-section-header">
            <span className="columns-heading">Columns</span>
            <span className="columns-helper">Drag to reorder</span>
          </div>
          <div className="columns-list">
            {prefs.columnOrder.map((id) => {
              const col = byId.get(id);
              if (!col) return null;
              const locked = id === LOCKED_COLUMN_ID;
              const checked = !prefs.hiddenColumns.includes(id);
              return (
                <div
                  key={id}
                  className={`columns-row ${dragId === id ? "dragging" : ""} ${
                    overId === id && dragId !== id ? "drag-over" : ""
                  }`}
                  draggable
                  onDragStart={() => setDragId(id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverId(id);
                  }}
                  onDrop={() => {
                    if (dragId) onMoveColumn(dragId, id);
                    setDragId(null);
                    setOverId(null);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverId(null);
                  }}
                >
                  <span className="columns-grip" aria-hidden="true">
                    ⋮⋮
                  </span>
                  <label className="columns-label">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={locked}
                      onChange={() => onToggleColumn(id)}
                    />
                    <span>{col.header}</span>
                  </label>
                </div>
              );
            })}
          </div>
        </div>

        <div className="columns-section columns-options">
          <div className="columns-option-row">
            <span className="columns-text">Row density</span>
            <div className="columns-segmented">
              {["compact", "comfortable"].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={prefs.density === d ? "selected" : ""}
                  onClick={() => onSetDensity(d)}
                >
                  {d === "compact" ? "Compact" : "Comfortable"}
                </button>
              ))}
            </div>
          </div>
          <label className="columns-option-row columns-label">
            <span className="columns-text">Show analytics</span>
            <input
              type="checkbox"
              checked={prefs.showAnalytics !== false}
              onChange={(e) => onSetShowAnalytics(e.target.checked)}
            />
          </label>
          <label className="columns-option-row columns-label">
            <span className="columns-text">Pin first column</span>
            <input
              type="checkbox"
              checked={prefs.pinFirstColumn}
              onChange={(e) => onSetPinFirstColumn(e.target.checked)}
            />
          </label>
        </div>

        <div className="columns-footer">
          <span className="columns-helper">{isCustomized ? "Customized layout" : "Default layout"}</span>
          <button type="button" className="columns-reset" disabled={!isCustomized} onClick={onReset}>
            Reset to default
          </button>
        </div>
      </div>
    </>
  );
};

export default ColumnsDropdown;
