import "./ProductInformation.css";
import FormSectionCollapse from "../../../../components/common/FormSectionCollapse/FormSectionCollapse";
import Stepper from "../../../../components/common/Stepper/Stepper";
import { useEffect, useState } from "react";
import {
  renderField,
  useFormGrid,
} from "../../../../utils/FormUtils/form-utils";
import { FIELDS_PER_ROW } from "../../../../utils/FormUtils/constants/constants";
import { productInformationGridFields } from "./data/ProductInformationGridFields";
import { useProductInformationForm } from "./utils/ProductInformationUtils";
import useFieldValidationState from "../../../../hooks/ValidationHook/useFieldValidationState";

const ProductInformation = ({
  stepNumber,
  isLast,
  isValid,
  isInvalid,
  isDisabled,
  isExpanded,
  onToggle,
  send,
  showAllErrors,
}) => {
  // Set up component state
  const [formValues, setFormValues] = useState({
    serialNumber: "",
    partNumber: "",
    atlasCaseNumber: "",
  });
  const [disabledFields, setDisabledFields] = useState({
    partNumber: true,
    atlasCaseNumber: true,
  });
  const [partNumberOptions, setPartNumberOptions] = useState([]);
  const [atlasCaseOptions, setAtlasCaseOptions] = useState([]);
  const [loadingStates, setLoadingStates] = useState({
    serialNumber: false,
    partNumber: false,
    atlasCaseNumber: false,
  });

  const validationHelpers = useFieldValidationState({
    fields: productInformationGridFields,
    section: "productInformation",
    send,
    formValues,
    showAllErrors,
  });

  // Create state objects for the hook
  const componentState = {
    formValues,
    partNumberOptions,
    atlasCaseOptions,
    disabledFields,
    loadingStates,
  };

  const stateSetters = {
    setFormValues,
    setPartNumberOptions,
    setAtlasCaseOptions,
    setDisabledFields,
    setLoadingStates,
  };

  const { handlers, fields: fieldsWithHandlers } = useProductInformationForm(
    componentState,
    stateSetters,
    send,
    productInformationGridFields,
    validationHelpers,
  );

  const {
    rows: fieldRows,
    getGridRowClassName,
    getFieldClassName,
  } = useFormGrid({
    fields: fieldsWithHandlers,
    fieldsPerRow: FIELDS_PER_ROW,
  });

  return (
    <div className="productinformation-formcontent-container">
      <div className="productinformation-steppercolumn">
        <Stepper
          stepNumber={stepNumber}
          isLast={isLast ? isLast : false}
          isValid={isValid ? isValid : false}
          isInvalid={isInvalid ? isInvalid : false}
        />
      </div>
      <div className="productinformation-formcolumn">
        <FormSectionCollapse
          title="Product Information"
          isExpanded={isExpanded}
          onToggle={onToggle}
        >
          <div className="productinformation-content">
            {fieldRows.map((row, rowIndex) => (
              <div
                key={`row-${rowIndex}`}
                className={getGridRowClassName({
                  extraGap: row.extraGap,
                  customClass: "product-info-grid",
                })}
              >
                {row.fields.map((field) => (
                  <div
                    key={field.id}
                    className={getFieldClassName({
                      fullWidth: field.fullWidth,
                      type: field.type,
                      customClass: "product-info-field",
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

export default ProductInformation;
