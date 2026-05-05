import {
  ModusWcIcon,
  ModusWcProgress,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import "./HorizontalStepper.css";

/**
 * Horizontal step indicator built on top of `ModusWcProgress`.
 *
 * Each segment can be in one of four visual states (priority order):
 *   1. `step.isInvalid` (red 100% + alert icon) — "you skipped this".
 *   2. `step.isValid`   (blue 100%)             — "you completed this".
 *   3. `progressValues[i]` 0–100 (grey)         — scroll-driven fill.
 *   4. `currentStep` fallback (binary, blue)    — the original behavior
 *      preserved for callers that don't pass scroll progress.
 *
 * The grey vs. blue distinction is what lets the user tell "I've
 * scrolled past here" apart from "I've actually finished this section".
 *
 * @param {Array<{ id: string, label: string, isValid?: boolean, isInvalid?: boolean }>} steps
 * @param {number} currentStep - 1-based index of the highest completed step.
 * @param {number[]} [progressValues] - Optional per-step fill values 0–100.
 */
const HorizontalStepper = ({ steps, currentStep, progressValues }) => {
  return (
    <div className="horizontal-stepper">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const override = progressValues?.[index];
        const hasOverride = typeof override === "number";

        // Resolve the segment's visual state and fill value separately.
        // `state` selects the bar color via a CSS modifier; `progressValue`
        // controls how much of the bar is painted in that color.
        let state; // "invalid" | "valid" | "scroll" | "binary"
        let progressValue;
        if (step.isInvalid) {
          state = "invalid";
          progressValue = 100;
        } else if (step.isValid) {
          state = "valid";
          progressValue = 100;
        } else if (hasOverride) {
          state = "scroll";
          progressValue = Math.max(0, Math.min(100, override));
        } else {
          // Legacy callers that only pass `currentStep` get the original
          // blue-binary behavior so we don't change their look.
          state = "binary";
          progressValue = currentStep >= stepNumber ? 100 : 0;
        }

        const itemClass = `horizontal-stepper-item${
          state === "invalid" ? " horizontal-stepper-item--invalid" : ""
        }`;

        const barClass = [
          "horizontal-stepper-progress-bar",
          state === "invalid" && "horizontal-stepper-progress-bar--invalid",
          // Both "valid" and the legacy "binary" state share blue paint —
          // treat the binary fallback as a completed step visually.
          (state === "valid" || state === "binary") &&
            "horizontal-stepper-progress-bar--valid",
          state === "scroll" && "horizontal-stepper-progress-bar--scroll",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div key={step.id} className={itemClass}>
            <ModusWcProgress
              customClass={barClass}
              aria-label={`Step ${stepNumber}: ${step.label}${
                state === "invalid" ? ", missing required fields" : ""
              }`}
              max="100"
              value={progressValue.toString()}
              variant="default"
            />
            <div className="horizontal-stepper-label-row">
              {state === "invalid" && (
                <ModusWcIcon
                  name="alert"
                  size="xs"
                  customClass="horizontal-stepper-alert-icon"
                />
              )}
              <ModusWcTypography
                customClass="horizontal-stepper-description"
                size="xs"
                weight="semibold"
              >
                {step.label}
              </ModusWcTypography>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default HorizontalStepper;
