import "./Customer.css";
import FormSectionCollapse from "../../../../components/common/FormSectionCollapse/FormSectionCollapse";
import Stepper from "../../../../components/common/Stepper/Stepper";
import { useEffect, useState, useMemo } from "react";
import {
  renderField,
  useFormGrid,
} from "../../../../utils/FormUtils/form-utils";
import { FIELDS_PER_ROW } from "../../../../utils/FormUtils/constants/constants";
import { customerGridFields } from "./data/CustomerGridFields";
import { useCustomerForm } from "./utils/CustomerUtils";

const Customer = ({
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
    customerNumber: "",
    partnerReferenceNumber: "",
    mtpCaseReferenceNumber: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [customerNumberOptions, setCustomerNumberOptions] = useState([]);
  const [mtpCaseNumberOptions, setMtpCaseNumberOptions] = useState([]);
  const [isLoadingCustomerNumbers, setIsLoadingCustomerNumbers] =
    useState(false);
  const [isLoadingMtpCaseNumbers, setIsLoadingMtpCaseNumbers] = useState(false);

  // Create state objects for the hook
  const componentState = {
    formValues,
    customerNumberOptions,
    mtpCaseNumberOptions,
    isLoading,
    isLoadingCustomerNumbers,
    isLoadingMtpCaseNumbers,
  };

  const stateSetters = {
    setFormValues,
    setError,
    setIsLoading,
    setIsLoadingCustomerNumbers,
    setIsLoadingMtpCaseNumbers,
    setCustomerNumberOptions,
    setMtpCaseNumberOptions,
  };

  const { handlers, fields: fieldsWithHandlers } = useMemo(
    () =>
      useCustomerForm(componentState, stateSetters, send, customerGridFields),
    [componentState, send],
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
    <div className="customer-formcontent-container">
      <div className="customer-steppercolumn">
        <Stepper
          stepNumber={stepNumber}
          isLast={isLast ? isLast : false}
          isValid={isValid ? isValid : false}
          isInvalid={isInvalid ? isInvalid : false}
        />
      </div>
      <div className="customer-formcolumn">
        <FormSectionCollapse
          title="Customer"
          isExpanded={isExpanded}
          onToggle={onToggle}
        >
          <div className="customer-content">
            {isLoadingCustomerNumbers && (
              <div className="customer-loading">
                Loading customer numbers...
              </div>
            )}
            {isLoadingMtpCaseNumbers && (
              <div className="customer-loading">
                Loading MTP case reference numbers...
              </div>
            )}
            {isLoading && (
              <div className="customer-loading">
                Loading customer details...
              </div>
            )}
            {error && <div className="customer-error">{error}</div>}
            {fieldRows.map((row, rowIndex) => (
              <div
                key={`row-${rowIndex}`}
                className={getGridRowClassName({
                  extraGap: row.extraGap,
                  customClass: "customer-grid",
                })}
              >
                {row.fields.map((field) => (
                  <div
                    key={field.id}
                    className={getFieldClassName({
                      fullWidth: field.fullWidth,
                      type: field.type,
                      customClass: "customer-field",
                    })}
                  >
                    {renderField({
                      field,
                      formValues,
                      isDisabled,
                      isLoading,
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

export default Customer;
