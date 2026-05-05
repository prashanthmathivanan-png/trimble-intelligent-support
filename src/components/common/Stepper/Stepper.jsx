import { ModusWcStepper } from "@trimble-oss/moduswebcomponents-react";
import { ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import "./Stepper.css";

const Stepper = ({
  stepNumber = 1,
  isLast = false,
  isValid = false,
  isInvalid = false,
}) => {
  // isValid wins over isInvalid — once a section has been completed, even
  // if other state lingers we should show the success state.
  const circleStateClass = isValid
    ? "stepper-complete"
    : isInvalid
      ? "stepper-invalid"
      : "stepper-incomplete";

  const lineStateClass = isValid
    ? "stepper-line-complete"
    : isInvalid
      ? "stepper-line-invalid"
      : "stepper-line-incomplete";

  const iconName = isValid ? "check" : isInvalid ? "alert" : null;

  return (
    <>
      <div className="stepper">
        <div className={`stepper-circle ${circleStateClass}`}>
          {iconName ? <ModusWcIcon name={iconName} size="xs" /> : stepNumber}
        </div>
        {!isLast && (
          <div className={`stepper-line ${lineStateClass}`}></div>
        )}
      </div>
    </>
  );
};

export default Stepper;
