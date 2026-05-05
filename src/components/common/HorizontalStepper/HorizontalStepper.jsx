import {
  ModusWcIcon,
  ModusWcProgress,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import "./HorizontalStepper.css";

/**
 * Horizontal step indicator built on top of `ModusWcProgress`.
 *
 * Three signals can drive each segment:
 *   1. `step.isInvalid` (per-step flag, highest priority): the segment
 *      forces a 100% red fill, the label turns red, and an alert icon is
 *      shown next to the label. This is the "you skipped this section"
 *      state for the free-scroll flow.
 *   2. `progressValues[i]` (optional, per-step continuous fill 0–100):
 *      drives the bar from scroll position so the segment fills smoothly
 *      as the user scrolls through the matching section.
 *   3. `currentStep` (default fallback, binary): every step at or below
 *      the current step is fully filled (100%), the rest are empty (0%).
 *      This is the original behavior driven by section validity.
 *
 * @param {Array<{ id: string, label: string, isInvalid?: boolean }>} steps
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

        let progressValue;
        if (step.isInvalid) {
          // Invalid wins over scroll/validity progress: a skipped section
          // always reads as a solid red bar so the user can't miss it.
          progressValue = 100;
        } else if (hasOverride) {
          progressValue = Math.max(0, Math.min(100, override));
        } else {
          progressValue = currentStep >= stepNumber ? 100 : 0;
        }

        const itemClass = `horizontal-stepper-item${
          step.isInvalid ? " horizontal-stepper-item--invalid" : ""
        }`;

        return (
          <div key={step.id} className={itemClass}>
            <ModusWcProgress
              customClass={`horizontal-stepper-progress-bar${
                step.isInvalid ? " horizontal-stepper-progress-bar--invalid" : ""
              }`}
              aria-label={`Step ${stepNumber}: ${step.label}${
                step.isInvalid ? ", missing required fields" : ""
              }`}
              max="100"
              value={progressValue.toString()}
              variant="default"
            />
            <div className="horizontal-stepper-label-row">
              {step.isInvalid && (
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
