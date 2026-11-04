import { useMemo } from "react";
import { ModusWcIcon, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionPolicyBadge.css";

// Badge type constants
const BADGE_TYPES = {
  FACTORY_WARRANTY: "factory_warranty",
  TECH_ASSURANCE: "tech_assurance",
  TRIMBLE_PROTECTION_PLAN: "trimble_protection_plan",
  NO_POLICY: "no_policy",
};

// Badge configuration mapping
const BADGE_CONFIG = {
  [BADGE_TYPES.FACTORY_WARRANTY]: {
    icon: "check_circle",
    title: "Factory warranty active",
    getDescription: (endDate) => `Standard manufacturer warranty expires ${endDate}.`,
  },
  [BADGE_TYPES.TECH_ASSURANCE]: {
    icon: "check_circle",
    title: "Your device is secure!",
    getDescription: (endDate) => `Covered under Tech Assurance warranty till ${endDate}.`,
  },
  [BADGE_TYPES.TRIMBLE_PROTECTION_PLAN]: {
    icon: "trimble_logo",
    title: "Trimble Protection Plan",
    getDescription: (endDate) =>
      `Protection plan coverage expires ${endDate}. Coverage is subject to plan terms and conditions.`,
  },
  [BADGE_TYPES.NO_POLICY]: {
    icon: "alert",
    title: "Out of Warranty",
    getDescription: () => "No active factory warranty or protection plan found.",
  },
};

// Badge type detection patterns
const BADGE_PATTERNS = {
  "factory warranty": BADGE_TYPES.FACTORY_WARRANTY,
  "tech assurance": BADGE_TYPES.TECH_ASSURANCE,
  "trimble protection plan": BADGE_TYPES.TRIMBLE_PROTECTION_PLAN,
};

/**
 * Formats a date string to a localized display format
 * @param {String} dateString - ISO date string or any valid date format
 * @returns {String} Formatted date string (e.g., "Jan 1, 2024")
 */
const formatDate = (dateString) => {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateString;
  }
};

/**
 * Determines badge type based on value content
 * @param {String} value - The badge value to analyze
 * @returns {String} Badge type constant
 */
const getBadgeType = (value) => {
  if (!value) return BADGE_TYPES.NO_POLICY;

  const lowerVal = String(value).toLowerCase();

  // Check against patterns
  for (const [pattern, type] of Object.entries(BADGE_PATTERNS)) {
    if (lowerVal.includes(pattern)) {
      return type;
    }
  }

  return BADGE_TYPES.NO_POLICY;
};

/**
 * A component for displaying warranty/policy status as a styled badge
 * Automatically determines badge type based on value content and displays title, description, and date range
 *
 * @param {Object} props - Component props
 * @param {String} props.value - The badge text/status to display (e.g., "Factory Warranty", "Tech Assurance")
 * @param {String} props.label - Optional label for the badge field
 * @param {String} props.startDate - Optional start date for the warranty/policy (ISO date string or any valid date format)
 * @param {String} props.endDate - Optional end date for the warranty/policy (ISO date string or any valid date format)
 * @param {Object} props.fieldMessage - Optional field message object with type and text
 * @returns {JSX.Element|null} - Rendered badge component or null if no value
 */
const FormSectionPolicyBadge = ({ value, label, startDate: _startDate, endDate, fieldMessage }) => {
  // Memoize badge type to avoid recalculation
  const badgeType = useMemo(() => getBadgeType(value), [value]);

  // Memoize formatted end date
  const formattedEndDate = useMemo(() => formatDate(endDate), [endDate]);

  // Get badge configuration
  const config = BADGE_CONFIG[badgeType];
  const { icon, title, getDescription } = config;
  const description = getDescription(formattedEndDate);

  // Render title with special formatting for Trimble Protection Plan
  const renderTitle = useMemo(() => {
    const isTrimblePlan = badgeType === BADGE_TYPES.TRIMBLE_PROTECTION_PLAN;

    return (
      <ModusWcTypography
        key={`policy-badge-title-${badgeType}`}
        customClass="policy-badge-title"
        size="xl"
        weight={isTrimblePlan ? "regular" : "semibold"}
      >
        {isTrimblePlan ? (
          <>
            <strong>Trimble</strong> Protection Plan
          </>
        ) : (
          title
        )}
      </ModusWcTypography>
    );
  }, [badgeType, title]);

  return (
    <div className="form-section-policy-badge-wrapper" data-field-message-type={fieldMessage?.type}>
      {label && <label className="policy-badge-label">{label}</label>}
      <div className={`policy-badge-container policy-badge-${badgeType}`}>
        <div className="policy-badge-content">
          <div className="policy-badge-header">
            <ModusWcIcon name={icon} size="md" className="policy-badge-icon" />
            {renderTitle}
          </div>
          <ModusWcTypography
            key={`policy-badge-description-${badgeType}`}
            customClass="policy-badge-description"
            size="xs"
            weight="regular"
          >
            {description}
          </ModusWcTypography>
        </div>
      </div>
    </div>
  );
};

export default FormSectionPolicyBadge;
