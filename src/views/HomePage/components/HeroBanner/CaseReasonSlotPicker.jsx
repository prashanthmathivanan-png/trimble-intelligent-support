import { useEffect, useRef } from "react";
import { ICON_PLUS, SLOT_TYPES } from "./data/caseReasons";
import HeroIcon from "./HeroIcon";
import { buildPickerGroups, isPickerEmpty, pickerItemToSlot } from "./utils/caseReasonsUtils";

const CategoryGroup = ({ group, onSelect, onClose }) => (
  <section
    className="hero-slot-picker-group"
    aria-labelledby={`hero-slot-picker-heading-${group.id}`}
  >
    <div className="hero-slot-picker-group__header">
      <h3 className="hero-slot-picker-group__title" id={`hero-slot-picker-heading-${group.id}`}>
        {group.label}
      </h3>
      {group.canAddAll ? (
        <button
          type="button"
          className="hero-slot-picker-action hero-slot-picker-action--primary"
          data-testid={`hero-slot-picker-item-${group.id}`}
          aria-label={`Add all ${group.label}`}
          onClick={() => {
            onSelect(
              pickerItemToSlot({
                kind: SLOT_TYPES.CATEGORY,
                id: group.id,
              })
            );
            onClose();
          }}
        >
          Add all
        </button>
      ) : group.partialNote ? (
        <p className="hero-slot-picker-group__note">Some tickets already added</p>
      ) : null}
    </div>
    {group.tickets.length ? (
      <ul className="hero-slot-picker-tickets" aria-label={`${group.label} tickets`}>
        {group.tickets.map((ticket) => (
          <li key={ticket.id} className="hero-slot-picker-tickets__item">
            <button
              type="button"
              className="hero-slot-picker-ticket"
              role="option"
              data-testid={`hero-slot-picker-item-${ticket.id}`}
              aria-label={`Add ${ticket.label}`}
              onClick={() => {
                onSelect(pickerItemToSlot(ticket));
                onClose();
              }}
            >
              <span className="hero-slot-picker-ticket__label">{ticket.label}</span>
              <HeroIcon name={ICON_PLUS} size={14} className="hero-slot-picker-ticket__icon" />
            </button>
          </li>
        ))}
      </ul>
    ) : null}
  </section>
);

const OtherGroup = ({ group, onSelect, onClose }) => (
  <section
    className="hero-slot-picker-group hero-slot-picker-group--other"
    aria-label="Other ticket types"
  >
    <div className="hero-slot-picker-group__header">
      <h3 className="hero-slot-picker-group__title">{group.label}</h3>
    </div>
    <ul className="hero-slot-picker-singles">
      {group.singles.map((single) => (
        <li key={single.id} className="hero-slot-picker-singles__item">
          <button
            type="button"
            className="hero-slot-picker-single"
            role="option"
            data-testid={`hero-slot-picker-item-${single.id}`}
            aria-label={`Add ${single.label}`}
            onClick={() => {
              onSelect(pickerItemToSlot(single));
              onClose();
            }}
          >
            <span className="hero-slot-picker-single__label">{single.label}</span>
            <HeroIcon name={ICON_PLUS} size={14} className="hero-slot-picker-single__icon" />
          </button>
        </li>
      ))}
    </ul>
  </section>
);

const CaseReasonSlotPicker = ({ config, isOpen, onClose, onSelect }) => {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!panelRef.current?.contains(event.target)) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const groups = buildPickerGroups(config);
  const empty = isPickerEmpty(groups);

  return (
    <div
      className="hero-slot-picker"
      role="listbox"
      aria-label="Add case reason slot"
      data-testid="hero-slot-picker"
      ref={panelRef}
    >
      <div className="hero-slot-picker__header">
        <h2 className="hero-slot-picker__title">Add a ticket type</h2>
        <p className="hero-slot-picker__counter" data-testid="hero-slot-picker-counter">
          {groups.slotCount} of {groups.maxSlots} slots used
        </p>
      </div>
      {empty ? (
        <p className="hero-slot-picker__empty" data-testid="hero-slot-picker-empty">
          All ticket types have already been added.
        </p>
      ) : (
        <div className="hero-slot-picker__columns">
          {groups.leftColumn.length > 0 && (
            <div className="hero-slot-picker__column">
              {groups.leftColumn.map((group) => (
                <CategoryGroup key={group.id} group={group} onSelect={onSelect} onClose={onClose} />
              ))}
            </div>
          )}
          {groups.rightColumn.length > 0 && (
            <div className="hero-slot-picker__column">
              {groups.rightColumn.map((group) =>
                group.kind === "other" ? (
                  <OtherGroup key={group.id} group={group} onSelect={onSelect} onClose={onClose} />
                ) : (
                  <CategoryGroup
                    key={group.id}
                    group={group}
                    onSelect={onSelect}
                    onClose={onClose}
                  />
                )
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CaseReasonSlotPicker;
