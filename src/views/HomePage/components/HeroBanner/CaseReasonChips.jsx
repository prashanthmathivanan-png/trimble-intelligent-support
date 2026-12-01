import { ModusWcTooltip } from "@trimble-oss/moduswebcomponents-react";
import HeroReasonPill from "./HeroReasonPill";
import { getVisibleChildren, getVisibleReasons } from "./utils/caseReasonsUtils";

const CaseReasonChips = ({
  config,
  openReasonId,
  chipsRef,
  onReasonClick,
  onOptionClick,
}) => {
  const reasons = getVisibleReasons(config);

  return (
    <div className="hero-chips" data-testid="hero-chips" ref={chipsRef}>
      {reasons.map((reason) => {
        const hasChildren = Boolean(reason.children?.length);
        const isOpen = openReasonId === reason.id;
        const visibleChildren = getVisibleChildren(config, reason);

        return (
          <div
            className={`hero-case-reason ${isOpen && hasChildren ? "hero-case-reason--open" : ""}`.trim()}
            key={reason.id}
          >
            {isOpen && hasChildren ? (
              <div
                className="hero-case-reason-dropdown hero-case-reason-dropdown--open"
                role="group"
                aria-label={`${reason.label} options`}
                data-testid={`hero-case-reason-dropdown-${reason.id}`}
              >
                <HeroReasonPill
                  variant="accent"
                  label={reason.label}
                  showChevron
                  chevronOpen
                  className="hero-case-reason-dropdown__parent"
                  data-testid={`hero-case-reason-${reason.id}`}
                  aria-haspopup="true"
                  aria-expanded="true"
                  aria-label={`${reason.label}, show options`}
                  onClick={() => onReasonClick(reason)}
                />
                {visibleChildren.map((child) => (
                  <ModusWcTooltip key={child.id} content={child.tooltip} position="right">
                    <HeroReasonPill
                      variant="option"
                      label={child.label}
                      className="hero-case-reason-option"
                      data-testid={`hero-case-reason-option-${child.id}`}
                      onClick={() => onOptionClick(child, reason)}
                    />
                  </ModusWcTooltip>
                ))}
              </div>
            ) : (
              <ModusWcTooltip content={reason.tooltip} position="bottom" disabled={isOpen}>
                <HeroReasonPill
                  variant="accent"
                  label={reason.label}
                  showChevron={hasChildren}
                  chevronOpen={false}
                  className="hero-case-reason-chip"
                  data-testid={`hero-case-reason-${reason.id}`}
                  aria-haspopup={hasChildren ? "true" : undefined}
                  aria-expanded={hasChildren ? isOpen : undefined}
                  aria-label={hasChildren ? `${reason.label}, show options` : reason.label}
                  onClick={() => onReasonClick(reason)}
                />
              </ModusWcTooltip>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default CaseReasonChips;