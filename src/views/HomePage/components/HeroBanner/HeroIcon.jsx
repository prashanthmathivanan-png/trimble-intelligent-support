import expandLessUrl from "../../../../assets/hero/expand-less.svg?url";
import expandMoreUrl from "../../../../assets/hero/expand-more.svg?url";
import closeUrl from "../../../../assets/hero/close.svg?url";
import pencilUrl from "../../../../assets/hero/pencil.svg?url";
import plusUrl from "../../../../assets/hero/plus.svg?url";
import visibilityOffUrl from "../../../../assets/hero/visibility-off.svg?url";
import visibilityOnUrl from "../../../../assets/hero/visibility-on.svg?url";
import {
  ICON_CLOSE,
  ICON_EXPAND_LESS,
  ICON_EXPAND_MORE,
  ICON_HIDDEN,
  ICON_PENCIL,
  ICON_PLUS,
  ICON_VISIBLE,
} from "./data/caseReasons";

const ICON_MASK_URLS = {
  [ICON_EXPAND_LESS]: expandLessUrl,
  [ICON_EXPAND_MORE]: expandMoreUrl,
  [ICON_PENCIL]: pencilUrl,
  [ICON_PLUS]: plusUrl,
  [ICON_CLOSE]: closeUrl,
  [ICON_VISIBLE]: visibilityOnUrl,
  [ICON_HIDDEN]: visibilityOffUrl,
};

const HeroIcon = ({ name, size = 16, className = "", decorative = true, ...props }) => {
  const maskUrl = ICON_MASK_URLS[name];
  if (!maskUrl) {
    return null;
  }

  return (
    <span
      className={`hero-icon ${className}`.trim()}
      style={{
        width: size,
        height: size,
        "--hero-icon-mask": `url("${maskUrl}")`,
      }}
      data-testid={`hero-icon-${name}`}
      aria-hidden={decorative ? "true" : undefined}
      {...props}
    />
  );
};

export default HeroIcon;