import { ModusWcTextarea } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionTextArea.css";

const FormSectionTextArea = (props) => {
  return (
    <div
      className="form-section-textarea-wrapper"
      data-field-message-type={
        props.disabled ? "disabled" : props.fieldMessage?.type
      }
    >
      <ModusWcTextarea {...props} />
    </div>
  );
};

export default FormSectionTextArea;
