import {
  ModusWcProgress,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import "./HorizontalStepper.css";

/**
 * Horizontal step indicator built on top of `ModusWcProgress`.
 *
 * Two ways to drive the fill:
 *   1. `currentStep` (default): binary — every step at or below the current
 *      step is fully filled (100%), the rest are empty (0%). This is the
 *      original behavior driven by section validity.
 *   2. `progressValues`: per-step continuous fill (each entry 0–100). When
 *      supplied, this overrides `currentStep` for that index. Use it to drive
 *      the bar from scroll position so the segment for the section the user
 *      is currently inside fills smoothly as they scroll through it.
 *
 * @param {Array<{ id: string, label: string }>} steps - Step descriptors.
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
        const progressValue = hasOverride
          ? Math.max(0, Math.min(100, override))
          : currentStep >= stepNumber
            ? 100
            : 0;

        return (
          <div key={step.id} className="horizontal-stepper-item">
            <ModusWcProgress
              customClass="horizontal-stepper-progress-bar"
              aria-label={`Step ${stepNumber}: ${step.label}`}
              max="100"
              value={progressValue.toString()}
              variant="default"
            />
            <div>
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
