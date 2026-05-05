import "./Expenses.css";
import FormSectionCollapse from "../../../../components/common/FormSectionCollapse/FormSectionCollapse";
import Stepper from "../../../../components/common/Stepper/Stepper";
import { useEffect, useState } from "react";
import {
  renderField,
  useFormGrid,
} from "../../../../utils/FormUtils/form-utils";
import { FIELDS_PER_ROW } from "../../../../utils/FormUtils/constants/constants";
import PartsModal from "./components/PartsModal/PartsModal";
import { expensesGridFields } from "./data/ExpensesGridFields";
import { useExpensesForm } from "./utils/ExpensesUtils";
import useFieldValidationState from "../../../../hooks/ValidationHook/useFieldValidationState";

const Expenses = ({
  stepNumber,
  isLast,
  isValid,
  isInvalid,
  isDisabled,
  isExpanded,
  onToggle,
  send,
  machineState,
  showAllErrors,
}) => {
  // Initial form values
  const initialFormValues = {
    partsTable: [],
    chargesTable: [],
  };

  // State variables
  const [formValues, setFormValues] = useState(initialFormValues);
  const [isPartsModalOpen, setIsPartsModalOpen] = useState(false);

  // Validation helpers
  const validationHelpers = useFieldValidationState({
    fields: expensesGridFields,
    section: "expenses",
    send,
    formValues,
    showAllErrors,
  });

  // Component state object
  const componentState = {
    formValues,
    isPartsModalOpen,
    machineState,
  };

  // State setters object
  const stateSetters = {
    setFormValues,
    setIsPartsModalOpen,
  };

  // Get handlers and configured fields from utility
  const { handlers, fields: fieldsWithHandlers } = useExpensesForm(
    componentState,
    stateSetters,
    machineState,
    send,
    expensesGridFields,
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

  // Reset form when section is disabled
  useEffect(() => {
    if (machineState?.context?.sectionStatus?.expenses?.isDisabled) {
      setFormValues(initialFormValues);
      setIsPartsModalOpen(false);
      validationHelpers.resetValidation();
    }
  }, [machineState?.context?.sectionStatus?.expenses?.isDisabled]);

  // Field validations (optional - add if you have required fields)
  useEffect(() => {
    // Add validation logic here if needed
    // Example:
    // const validations = [
    //   { field: "partsTable", condition: formValues.partsTable.length > 0 },
    // ];
    // validations.forEach(({ field, condition }) => {
    //   condition
    //     ? validationHelpers.setFieldValid(field)
    //     : validationHelpers.setFieldInvalid(field);
    // });
  }, [formValues]);

  // Render component
  return (
    <div className="expenses-formcontent-container">
      <div className="expenses-steppercolumn">
        <Stepper
          stepNumber={stepNumber}
          isLast={isLast || false}
          isValid={isValid || false}
          isInvalid={isInvalid || false}
        />
      </div>
      <div className="expenses-formcolumn">
        <FormSectionCollapse
          title="Expenses"
          isExpanded={isExpanded}
          onToggle={onToggle}
        >
          <div className="expenses-content">
            {fieldRows.map((row, rowIndex) => (
              <div
                key={`row-${rowIndex}`}
                className={getGridRowClassName({
                  extraGap: row.extraGap,
                  customClass: "expenses-grid",
                })}
              >
                {row.fields.map((field) => (
                  <div
                    key={field.id}
                    className={getFieldClassName({
                      fullWidth: field.fullWidth,
                      customClass: "expenses-field",
                    })}
                  >
                    {renderField({
                      field,
                      formValues,
                      isDisabled: false,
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

      {/* Parts Search Modal */}
      <PartsModal
        isOpen={handlers.isPartsModalOpen}
        onClose={handlers.handlePartsModalClose}
        onMultiSelect={handlers.handlePartsSelection}
        productPartNumber={
          machineState?.context?.formData?.productInformation?.partNumber
        }
      />
    </div>
  );
};

export default Expenses;
