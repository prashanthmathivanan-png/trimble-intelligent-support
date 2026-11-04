import { ModusWcStepper } from "@trimble-oss/moduswebcomponents-react";
import { ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import "./Stepper.css";

const Stepper = ({ stepNumber = 1, isLast = false, isValid = false }) => {
  return (
    <>
      <div className="stepper">
        <div className={`stepper-circle ${isValid ? "stepper-complete" : "stepper-incomplete"}`}>
          {isValid ? <ModusWcIcon name="check" size="xs" /> : stepNumber}
        </div>
        {!isLast && (
          <div
            className={`stepper-line ${isValid ? "stepper-line-complete" : "stepper-line-incomplete"}`}
          ></div>
        )}
      </div>
    </>
  );
};

export default Stepper;
