import "./ProblemDescription.css";
import { useEffect, useState } from "react";
import FormSectionCollapse from "../../../../components/common/FormSectionCollapse/FormSectionCollapse";
import Stepper from "../../../../components/common/Stepper/Stepper";
import {
  renderField,
  useFormGrid,
} from "../../../../utils/FormUtils/form-utils";
import { FIELDS_PER_ROW } from "../../../../utils/FormUtils/constants/constants";
import { problemDescriptionGridFields } from "./data/ProblemDescriptionGridFields";
import { useProblemDescriptionForm } from "./utils/ProblemDescriptionUtils";
import useFieldValidationState from "../../../../hooks/ValidationHook/useFieldValidationState";

const ProblemDescription = ({
  stepNumber,
  isLast,
  isValid,
  isInvalid,
  isDisabled,
  isExpanded,
  onToggle,
  machineState,
  send,
  showAllErrors,
}) => {
  // State variables
  const initialFormValues = {
    requestReason: "Part Failure",
    warrantyException: "",
    serviceBulletin: "",
    bulletinDescription: "",
    subject: "",
    failureDescription: "",
    repairDescription: "",
    symptom: "",
    failure: "",
    outOfBoxFailure: false,
    files: [],
  };

  const [formValues, setFormValues] = useState(initialFormValues);
  const [error, setError] = useState(null);
  const [symptomItems, setSymptomItems] = useState([]);
  const [failureItems, setFailureItems] = useState([]);
  const [loadingStates, setLoadingStates] = useState({
    failure: false,
  });

  // Validation helpers
  const validationHelpers = useFieldValidationState({
    fields: problemDescriptionGridFields,
    section: "problemDescription",
    send,
    formValues,
    showAllErrors,
  });

  const { setFieldValid, setFieldInvalid, resetValidation } = validationHelpers;

  // Initialize symptom items
  useEffect(() => {
    if (machineState.context?.sectionStatus?.problemDescription?.isDisabled) {
      setFormValues(initialFormValues);
      setSymptomItems([]);
      setFailureItems([]);
      resetValidation();
      return;
    }

    const initSymptom = () => {
      if (machineState.context?.claimType === "warranty") {
        let symptoms =
          machineState.context?.formData?.productInformation?.symptoms || [];
        symptoms = symptoms.sort((a, b) =>
          a.symptomName.localeCompare(b.symptomName),
        );
        symptoms = [{ symptomName: "", symptomId: null }, ...symptoms];
        return symptoms.map((symptom) => ({
          label: symptom.symptomName,
          value: symptom.symptomName,
          visibleInMenu: true,
        }));
      }
      return [];
    };

    setSymptomItems(initSymptom());
  }, [machineState]);

  // Form handlers and fields
  const componentState = {
    formValues,
    symptomItems,
    failureItems,
    loadingStates,
  };

  const stateSetters = {
    setFormValues,
    setError,
    setSymptomItems,
    setFailureItems,
    setLoadingStates,
  };

  const { handlers, fields: fieldsWithHandlers } = useProblemDescriptionForm(
    componentState,
    stateSetters,
    machineState,
    send,
    problemDescriptionGridFields,
    validationHelpers,
  );

  // Grid configuration
  const {
    rows: fieldRows,
    getGridRowClassName,
    getFieldClassName,
  } = useFormGrid({
    fields: fieldsWithHandlers,
    fieldsPerRow: FIELDS_PER_ROW,
  });

  // Field validations
  useEffect(() => {
    const validations = [
      {
        field: "requestReason",
        condition: formValues.requestReason === "Part Failure",
      },
      { field: "subject", condition: formValues.subject.trim().length > 0 },
      {
        field: "failureDescription",
        condition: formValues.failureDescription.trim().length > 0,
      },
      {
        field: "repairDescription",
        condition: formValues.repairDescription.trim().length > 0,
      },
    ];

    validations.forEach(({ field, condition }) => {
      condition ? setFieldValid(field) : setFieldInvalid(field);
    });
  }, [formValues]);

  // Render component
  return (
    <div className="problem-description-formcontent-container">
      <div className="problem-description-steppercolumn">
        <Stepper
          stepNumber={stepNumber}
          isLast={isLast || false}
          isValid={isValid || false}
          isInvalid={isInvalid || false}
        />
      </div>
      <div className="problem-description-formcolumn">
        <FormSectionCollapse
          title="Problem Description"
          isExpanded={isExpanded}
          onToggle={onToggle}
        >
          <div className="problem-description-content">
            {error && <div className="problem-description-error">{error}</div>}
            {fieldRows.map((row, rowIndex) => (
              <div
                key={`row-${rowIndex}`}
                className={getGridRowClassName({
                  extraGap: row.extraGap,
                  customClass: "problem-description-grid",
                })}
              >
                {row.fields.map((field) => (
                  <div
                    key={field.id}
                    className={getFieldClassName({
                      fullWidth: field.fullWidth,
                      type: field.type,
                      customClass: "problem-description-field",
                    })}
                  >
                    {renderField({
                      field,
                      formValues,
                      isDisabled,
                      isLoading: false,
                      fieldMessage: validationHelpers.fieldMessages[field.id],
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </FormSectionCollapse>
      </div>
    </div>
  );
};

export default ProblemDescription;
