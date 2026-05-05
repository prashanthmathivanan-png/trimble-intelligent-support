import { ModusWcDate } from "@trimble-oss/moduswebcomponents-react";
import { useRef } from "react";
import "./FormSectionDate.css";

const FormSectionDate = (props) => {
  const dateRef = useRef(null);

  return (
    <div
      className="form-section-date-wrapper"
      data-field-message-type={props.fieldMessage?.type}
    >
      <ModusWcDate ref={dateRef} {...props} />
    </div>
  );
};

export default FormSectionDate;
