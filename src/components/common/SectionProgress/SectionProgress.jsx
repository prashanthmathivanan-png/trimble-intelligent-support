import { useEffect, useMemo, useRef } from "react";
import {
  ModusWcIcon,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import "./SectionProgress.css";

/**
 * Sticky horizontal progress bar shown above a long, multi-section form.
 *
 * - Fills each segment in blue when the corresponding section is valid.
 * - Highlights the segment in red when the section has been touched (or the
 *   user has attempted submit) and is still incomplete.
 * - When `sectionProgress` is supplied, each not-yet-valid segment fills
 *   continuously (0–100%) based on how far the user has scrolled through
 *   the matching section. Otherwise the segment falls back to a static
 *   "active" partial fill from CSS.
 * - Each segment is keyboard-accessible and scrolls the page to the
 *   matching section on click.
 *
 * Section visibility is tracked with an IntersectionObserver bound to
 * `scrollContainerRef`, so the component works inside scroll containers
 * (not just the window).
 *
 * @param {Object[]} sections - Section descriptors. Each is { id, label, getNode }.
 *                              `getNode` is a callable returning the DOM node
 *                              for the section, evaluated lazily.
 * @param {Object} sectionStatus - Map of sectionId → { isValid, isInvalid, isActive }.
 * @param {Object} [sectionProgress] - Map of sectionId → number in [0, 1] representing
 *                                     scroll-through progress for that section.
 * @param {Function} onSectionClick - Called with sectionId when a step is clicked.
 * @param {Function} onSectionInView - Called with sectionId when scroll reveals it.
 * @param {Object} [scrollContainerRef] - Ref to the scrollable ancestor (defaults to window).
 */
const SectionProgress = ({
  sections,
  sectionStatus = {},
  sectionProgress = {},
  onSectionClick,
  onSectionInView,
  scrollContainerRef,
}) => {
  // Track the index of the most-visible section. We don't store it as React
  // state because that would re-render the whole bar on every scroll;
  // instead we keep it in a ref and only call back when it changes.
  const lastInViewIdRef = useRef(null);
  const observerRef = useRef(null);

  const totalSteps = sections.length;
  const completedCount = useMemo(
    () =>
      sections.filter((section) => sectionStatus[section.id]?.isValid).length,
    [sections, sectionStatus],
  );

  useEffect(() => {
    // Defer setup to the next frame so the page's initial fadeInUp animation
    // doesn't cause spurious "in view" callbacks before sections settle.
    const setupHandle = window.requestAnimationFrame(() => {
      const root = scrollContainerRef?.current ?? null;

      const nodeToId = new Map();
      sections.forEach((section) => {
        const node = section.getNode?.();
        if (node) nodeToId.set(node, section.id);
      });

      if (nodeToId.size === 0) return;

      const observer = new IntersectionObserver(
        (entries) => {
          // Pick the entry that's most visible right now.
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!visible) return;

          const id = nodeToId.get(visible.target);
          if (id && id !== lastInViewIdRef.current) {
            lastInViewIdRef.current = id;
            onSectionInView?.(id);
          }
        },
        {
          root,
          // Use a generous top margin so the "active" section is whichever
          // section's top is just below the sticky progress bar.
          rootMargin: "-20% 0px -50% 0px",
          threshold: [0, 0.25, 0.5, 0.75, 1],
        },
      );

      nodeToId.forEach((_, node) => observer.observe(node));
      observerRef.current = observer;
    });

    return () => {
      window.cancelAnimationFrame(setupHandle);
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
    // We intentionally re-run this whenever the sections list changes; status
    // changes do not require re-observation.
  }, [sections, scrollContainerRef, onSectionInView]);

  const handleClick = (id) => {
    onSectionClick?.(id);
  };

  const handleKey = (event, id) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleClick(id);
    }
  };

  return (
    <div
      className="section-progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={totalSteps}
      aria-valuenow={completedCount}
      aria-label={`Form completion: ${completedCount} of ${totalSteps} sections completed`}
    >
      <div className="section-progress-track">
        {sections.map((section) => {
          const status = sectionStatus[section.id] || {};
          const stateClass = status.isValid
            ? "section-progress-step--valid"
            : status.isInvalid
              ? "section-progress-step--invalid"
              : status.isActive
                ? "section-progress-step--active"
                : "section-progress-step--idle";

          const ariaCurrent = status.isActive ? "step" : undefined;
          const ariaInvalid = status.isInvalid ? "true" : undefined;

          // Continuous scroll-through fill, only used when the section isn't
          // already locked to a 100% state (valid blue / invalid red).
          const rawProgress = sectionProgress[section.id];
          const hasProgress =
            typeof rawProgress === "number" &&
            !status.isValid &&
            !status.isInvalid;
          const fillStyle = hasProgress
            ? {
                width: `${Math.max(0, Math.min(1, rawProgress)) * 100}%`,
              }
            : undefined;

          return (
            <button
              key={section.id}
              type="button"
              className={`section-progress-step ${stateClass}`}
              onClick={() => handleClick(section.id)}
              onKeyDown={(e) => handleKey(e, section.id)}
              aria-current={ariaCurrent}
              aria-invalid={ariaInvalid}
              aria-label={`Go to ${section.label}${
                status.isValid
                  ? ", completed"
                  : status.isInvalid
                    ? ", missing required fields"
                    : status.isActive
                      ? ", current section"
                      : ""
              }`}
            >
              <span className="section-progress-bar">
                <span
                  className="section-progress-bar-fill"
                  style={fillStyle}
                />
              </span>
              <span className="section-progress-label-row">
                {status.isValid && (
                  <ModusWcIcon
                    name="check_circle"
                    size="xs"
                    customClass="section-progress-icon"
                  />
                )}
                {status.isInvalid && !status.isValid && (
                  <ModusWcIcon
                    name="alert"
                    size="xs"
                    customClass="section-progress-icon"
                  />
                )}
                <ModusWcTypography
                  size="xs"
                  weight="semibold"
                  customClass="section-progress-label"
                >
                  {section.label}
                </ModusWcTypography>
              </span>
            </button>
          );
        })}
      </div>
      <div className="section-progress-summary">
        <ModusWcTypography size="xs" customClass="section-progress-summary-text">
          {completedCount} of {totalSteps} sections complete
        </ModusWcTypography>
      </div>
    </div>
  );
};

export default SectionProgress;
