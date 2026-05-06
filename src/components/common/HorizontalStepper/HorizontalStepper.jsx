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
 * Reactive validation: when `errorStates[i]` is true, segment i flips to a
 * "danger" variant — the bar fills red and the label text turns bold red.
 * Used by the warranty claim gatekeeper to flag a blocker section.
 *
 * @param {Array<{ id: string, label: string }>} steps - Step descriptors.
 * @param {number} currentStep - 1-based index of the highest completed step.
 * @param {number[]} [progressValues] - Optional per-step fill values 0–100.
 * @param {boolean[]} [errorStates] - Optional per-step danger flags.
 */
const HorizontalStepper = ({
  steps,
  currentStep,
  progressValues,
  errorStates,
}) => {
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
        const hasError = errorStates?.[index] === true;
        // Section is "complete" only when its validity flips true. We use
        // step.isValid (passed from the shell) rather than progressValue,
        // because progressValue is scroll-driven and could hit 100 while
        // the section is still incomplete. Blue is reserved for completion.
        const isComplete = !hasError && step.isValid === true;
        const itemClassName = `horizontal-stepper-item${
          hasError ? " has-error" : ""
        }${isComplete ? " is-complete" : ""}`;
        const barClassName = `horizontal-stepper-progress-bar${
          hasError ? " has-error" : ""
        }${isComplete ? " is-complete" : ""}`;
        const labelClassName = `horizontal-stepper-description${
          hasError ? " has-error" : ""
        }`;

        return (
          <div key={step.id} className={itemClassName}>
            <ModusWcProgress
              customClass={barClassName}
              aria-label={`Step ${stepNumber}: ${step.label}`}
              max="100"
              value={progressValue.toString()}
              variant="default"
            />
            <div>
              <ModusWcTypography
                customClass={labelClassName}
                size="xs"
                weight={hasError ? "bold" : "semibold"}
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
