import { useState, useEffect } from "react";
import { ModusWcButton } from "@trimble-oss/moduswebcomponents-react";
import CaseReasonSlotPicker from "./CaseReasonSlotPicker";
import { ICON_PLUS, MAX_CASE_REASON_SLOTS, SLOT_TYPES } from "./data/caseReasons";
import HeroIcon from "./HeroIcon";
import HeroReasonPill from "./HeroReasonPill";
import { getOrderedSlotEntries } from "./utils/caseReasonsUtils";

const CaseReasonsCustomizer = ({
  config,
  draggedReasonId,
  canSave,
  onToggleVisibility,
  onMoveReasonTo,
  onMoveReasonBy,
  onDraggedReasonIdChange,
  onAddSlot,
  onRemoveSlot,
  onCancel,
  onSave,
  onResetToDefault,
  isDefault = true,
}) => {
  const [dropTargetId, setDropTargetId] = useState(null);
  const [isPickerOpen, setPickerOpen] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const slotEntries = getOrderedSlotEntries(config);
  const canAddSlot = config.slots.length < MAX_CASE_REASON_SLOTS;

  useEffect(() => {
    if (!resetMessage) return undefined;
    const timer = setTimeout(() => setResetMessage(""), 2200);
    return () => clearTimeout(timer);
  }, [resetMessage]);

  const handleReset = () => {
    onResetToDefault?.();
    setResetMessage("Restored default ticket buttons");
  };

  const handleDragStart = (event, reasonId) => {
    onDraggedReasonIdChange(reasonId);
    const pill = event.currentTarget.querySelector(".hero-reason-pill");
    if (pill && event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", reasonId);
      const rect = pill.getBoundingClientRect();
      event.dataTransfer.setDragImage(pill, rect.width / 2, rect.height / 2);
    }
  };

  const handleDrop = (targetId) => {
    if (!draggedReasonId) {
      return;
    }
    onMoveReasonTo(draggedReasonId, targetId);
    onDraggedReasonIdChange(null);
    setDropTargetId(null);
  };

  const handleReasonKeyDown = (event, reasonId) => {
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      onMoveReasonBy(reasonId, -1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      onMoveReasonBy(reasonId, 1);
    }
  };

  return (
    <>
      <div className="hero-customize-chips" role="list" data-testid="hero-customize-chips">
        {slotEntries.map(({ slot, reason }, index) => {
          const slotVisible =
            slot.type === SLOT_TYPES.TICKET
              ? config.visibility[reason.id] !== false
              : config.visibility[reason.id] !== false;
          const reasonVisible = slotVisible;
          const isDragging = draggedReasonId === reason.id;
          const isDropTarget = dropTargetId === reason.id && draggedReasonId !== reason.id;
          const hasChildren =
            slot.type === SLOT_TYPES.CATEGORY && Boolean(reason.children?.length);
          const pillVariant = reasonVisible ? "accent" : "muted";

          return (
            <div
              className={`hero-customize-group ${hasChildren ? "hero-customize-group--expanded" : ""}`.trim()}
              key={reason.id}
              data-testid={`hero-customize-group-${reason.id}`}
            >
              <div
                className={`hero-customize-card ${hasChildren ? "hero-customize-card--expanded" : ""}`.trim()}
              >
                <div
                  className={`hero-customize-reason ${isDragging ? "hero-customize-reason--dragging" : ""} ${reasonVisible ? "" : "hero-customize-reason--hidden"}`.trim()}
                  draggable
                  tabIndex={0}
                  role="listitem"
                  aria-roledescription="Reorderable case reason"
                  aria-label={`${reason.label}, position ${index + 1} of ${slotEntries.length}`}
                  data-testid={`hero-customize-reason-${reason.id}`}
                  onDragStart={(event) => handleDragStart(event, reason.id)}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (draggedReasonId && draggedReasonId !== reason.id) {
                      setDropTargetId(reason.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (dropTargetId === reason.id) {
                      setDropTargetId(null);
                    }
                  }}
                  onDrop={() => handleDrop(reason.id)}
                  onDragEnd={() => {
                    onDraggedReasonIdChange(null);
                    setDropTargetId(null);
                  }}
                  onKeyDown={(event) => handleReasonKeyDown(event, reason.id)}
                >
                  {isDropTarget ? (
                    <span className="hero-customize-drop-placeholder" aria-hidden="true" />
                  ) : (
                    <HeroReasonPill
                      as="span"
                      variant={pillVariant}
                      label={reason.label}
                      showChevron={hasChildren}
                      chevronOpen
                      visible={reasonVisible}
                      visibilityLabel={reason.label}
                      onVisibilityToggle={() => onToggleVisibility(reason.id)}
                      onRemove={() => onRemoveSlot(reason.id)}
                      data-remove-testid={`hero-slot-remove-${reason.id}`}
                      data-visibility-testid={`hero-customize-reason-${reason.id}-visibility`}
                      className="hero-customize-chip"
                    />
                  )}
                </div>
                {hasChildren && (
                  <div
                    className="hero-customize-options"
                    data-testid={`hero-customize-options-${reason.id}`}
                  >
                    {reason.children.map((child) => {
                      const childVisible = config.visibility[child.id] !== false;
                      return (
                        <HeroReasonPill
                          as="span"
                          key={child.id}
                          variant="option"
                          label={child.label}
                          visible={childVisible}
                          visibilityLabel={child.label}
                          onVisibilityToggle={() => onToggleVisibility(child.id)}
                          data-visibility-testid={`hero-customize-option-${child.id}-visibility`}
                          className={`hero-customize-option-pill ${childVisible ? "" : "hero-customize-option-pill--hidden"}`.trim()}
                          data-testid={`hero-customize-option-${child.id}`}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {canAddSlot ? (
          <div className="hero-customize-group hero-customize-group--add">
            <button
              type="button"
              className="hero-add-slot"
              aria-label="Add case reason slot"
              aria-expanded={isPickerOpen}
              data-testid="hero-add-slot"
              onClick={() => setPickerOpen((open) => !open)}
            >
              <HeroIcon name={ICON_PLUS} size={16} />
              <span className="hero-add-slot__label">Add</span>
            </button>
            <CaseReasonSlotPicker
              config={config}
              isOpen={isPickerOpen}
              onClose={() => setPickerOpen(false)}
              onSelect={onAddSlot}
            />
          </div>
        ) : null}
      </div>
      <div className="hero-customize-actions" data-testid="hero-customize-actions">
        <span className="hero-customize-reset-feedback" role="status" aria-live="polite">
          {resetMessage}
        </span>
        <button
          type="button"
          className="hero-customize-reset"
          aria-label="Reset ticket buttons to default"
          data-testid="hero-customize-reset"
          disabled={isDefault}
          onClick={handleReset}
        >
          Reset to default
        </button>
        <button
          type="button"
          className="hero-customize-cancel"
          aria-label="Cancel case reason changes"
          data-testid="hero-customize-cancel"
          onClick={onCancel}
        >
          Cancel
        </button>
        <ModusWcButton
          color="primary"
          size="sm"
          disabled={!canSave}
          aria-label="Save case reason changes"
          data-testid="hero-customize-save"
          onClick={onSave}
        >
          Save changes
        </ModusWcButton>
      </div>
    </>
  );
};

export default CaseReasonsCustomizer;