import { ModusWcProgress, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import "./HorizontalStepper.css";

// steps: Array<{ id, label, scrollProgress: 0–100, status: 'default' | 'valid' | 'error' }>
const HorizontalStepper = ({ steps }) => {
  return (
    <div className="horizontal-stepper">
      {steps.map((step) => {
        const status = step.status ?? "default";
        const scrollProgress = step.scrollProgress ?? 0;

        const progressBarClass =
          status === "error"
            ? "horizontal-stepper-progress-bar horizontal-stepper-progress-bar--error"
            : status === "valid"
              ? "horizontal-stepper-progress-bar horizontal-stepper-progress-bar--valid"
              : "horizontal-stepper-progress-bar";

        return (
          <div
            key={step.id}
            className={`horizontal-stepper-item horizontal-stepper-item--${status}`}
          >
            <ModusWcProgress
              customClass={progressBarClass}
              aria-label={step.label}
              max="100"
              value={scrollProgress.toString()}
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
