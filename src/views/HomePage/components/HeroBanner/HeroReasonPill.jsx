import HeroIcon from "./HeroIcon";
import {
  ICON_CLOSE,
  ICON_EXPAND_LESS,
  ICON_EXPAND_MORE,
  ICON_HIDDEN,
  ICON_VISIBLE,
} from "./data/caseReasons";

const HeroReasonPill = ({
  as: Component = "button",
  variant = "accent",
  label,
  showChevron = false,
  chevronOpen = false,
  visible,
  onVisibilityToggle,
  onRemove,
  removeLabel,
  className = "",
  visibilityLabel,
  ...props
}) => {
  const pillClass = `hero-reason-pill hero-reason-pill--${variant} ${className}`.trim();
  const showVisibility = typeof onVisibilityToggle === "function";
  const showRemove = typeof onRemove === "function";

  return (
    <Component className={pillClass} type={Component === "button" ? "button" : undefined} {...props}>
      {showRemove && (
        <button
          type="button"
          className="hero-reason-pill__remove"
          aria-label={removeLabel ?? `Remove ${label}`}
          data-testid={props["data-remove-testid"]}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onRemove();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              event.stopPropagation();
              onRemove();
            }
          }}
        >
          <HeroIcon name={ICON_CLOSE} size={12} />
        </button>
      )}
      {showVisibility && (
        <button
          type="button"
          className="hero-reason-pill__visibility"
          aria-label={`${visible ? "Hide" : "Show"} ${visibilityLabel ?? label}`}
          aria-pressed={visible}
          data-testid={props["data-visibility-testid"]}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onVisibilityToggle();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              event.stopPropagation();
              onVisibilityToggle();
            }
          }}
        >
          <HeroIcon name={visible ? ICON_VISIBLE : ICON_HIDDEN} size={16} />
        </button>
      )}
      <span className="hero-reason-pill__label">{label}</span>
      {showChevron && (
        <HeroIcon
          name={chevronOpen ? ICON_EXPAND_LESS : ICON_EXPAND_MORE}
          size={16}
          className="hero-reason-pill__chevron"
        />
      )}
    </Component>
  );
};

export default HeroReasonPill;