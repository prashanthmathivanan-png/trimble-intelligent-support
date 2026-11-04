import { ModusWcIcon, ModusWcLink, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import learnMorePdfUrl from "../../../assets/documents/[Release Notes] Trimble Intelligent Support (TIS) - October 2026.pdf";
import "./Banner.css";

const LEARN_MORE_PDF_FILENAME =
  "[Release Notes] Trimble Intelligent Support (TIS) - October 2026.pdf";

const BANNER_ICON_MAP = {
  neutral: "info",
  info: "info",
  success: "check_circle",
  warning: "warning",
  error: "alert",
};

const Banner = ({
  variant = "warning",
  icon,
  description,
  linkHref,
  dismissible = true,
  onDismiss,
  className = "",
}) => {
  const handleDismiss = () => {
    onDismiss?.();
  };

  const handleDismissKeyDown = (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    handleDismiss();
  };

  const handleLearnMoreClick = async (event) => {
    event.preventDefault();
    const response = await fetch(learnMorePdfUrl);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = LEARN_MORE_PDF_FILENAME;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!description) {
    return null;
  }

  const bannerIcon = icon || BANNER_ICON_MAP[variant] || BANNER_ICON_MAP.info;

  return (
    <section
      className={`banner banner--${variant} ${className}`.trim()}
      role="status"
      aria-live="polite"
      data-testid="banner"
    >
      <div className="banner__content">
        <ModusWcIcon
          name={bannerIcon}
          size="sm"
          decorative={false}
          aria-label={`${variant} banner icon`}
          customClass="banner__icon"
          variant="outlined"
        />
        <ModusWcTypography size="md" weight="normal" customClass="banner__description">
          {description}
          {linkHref && (
            <>
              {" "}
              <ModusWcLink
                href="#"
                underline="hover"
                color="primary"
                onClick={handleLearnMoreClick}
                aria-label="Download Learn More document"
              >
                Learn More
              </ModusWcLink>
            </>
          )}
        </ModusWcTypography>
      </div>

      {dismissible && (
        <button
          type="button"
          className="banner__dismiss"
          aria-label="Dismiss banner"
          tabIndex={0}
          onClick={handleDismiss}
          onKeyDown={handleDismissKeyDown}
        >
          <ModusWcIcon name="close" size="xs" decorative customClass="banner__dismiss-icon" />
        </button>
      )}
    </section>
  );
};

export default Banner;
