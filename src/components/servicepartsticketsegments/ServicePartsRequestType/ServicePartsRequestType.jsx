import "./ServicePartsRequestType.css";
import { useMemo, useState } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import { servicePartsRequestTypeGridFields } from "./data/ServicePartsRequestTypeFields";
import { servicePartsRequestTypeConditionMatrix } from "./conditions/ServicePartsRequestTypeConditions";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { useServicePartsRequestTypeDraftLoader } from "./hooks/useServicePartsRequestTypeDraftLoader";
import { useServicePartsRequestTypeValidation } from "./hooks/useServicePartsRequestTypeValidation";
import { useServicePartsRequestTypeForm } from "./utils/ServicePartsRequestTypeUtils";

const SECTION_KEY = "servicePartsRequestType";
const EMPTY_OBJECT = {};

const ServicePartsRequestType = ({
  send,
  isDisabled,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  shouldHighlight,
  gridFields: externalGridFields,
  conditionMatrix: externalConditionMatrix,
}) => {
  const savedData = machineState?.context?.formData?.[SECTION_KEY] || EMPTY_OBJECT;
  const formData = machineState?.context?.formData || EMPTY_OBJECT;

  const [formValues, setFormValues] = useState({
    ...savedData,
    reason: savedData?.reason || "",
  });

  const gridFields = externalGridFields || servicePartsRequestTypeGridFields;
  const conditionMatrix = externalConditionMatrix || servicePartsRequestTypeConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: SECTION_KEY,
    send,
    formValues,
  });

  const { fieldMessages } = validationHelpers;

  const { fieldsWithHandlers } = useServicePartsRequestTypeForm(setFormValues, fieldsWithBehaviors);

  useServicePartsRequestTypeDraftLoader({
    isDraft,
    draftData,
    draftLoadingStatus,
    markSectionAsLoaded,
    setFormValues,
    sectionKey: SECTION_KEY,
  });

  useServicePartsRequestTypeValidation({
    formValues,
    shouldHighlight,
    isDisabled,
    validationHelpers,
    send,
    sectionKey: SECTION_KEY,
  });

  const {
    rows: fieldRows,
    getGridRowClassName,
    getFieldClassName,
  } = useFormGrid({
    fields: fieldsWithHandlers,
    fieldsPerRow: 1,
  });

  return (
    <div className="service-parts-request-type-container" data-testid="service-parts-request-type">
      <div className="service-parts-request-type-section">
        <FormSectionHeader
          number="1"
          name="Request type"
          description="Please specify your request"
        />
        <div className="service-parts-request-type-card">
          <div className="service-parts-request-type-fields">
            {fieldRows.map((row, rowIndex) => {
              const visibleFields = filterVisibleFields(row.fields);
              if (visibleFields.length === 0) return null;

              return (
                <div
                  key={`row-${rowIndex}`}
                  className={getGridRowClassName({
                    extraGap: row.extraGap,
                    customClass: "service-parts-request-type-grid",
                  })}
                >
                  {visibleFields.map((field) => (
                    <div
                      key={field.id}
                      className={getFieldClassName({
                        fullWidth: field.fullWidth,
                        type: field.type,
                        customClass: "service-parts-request-type-field",
                      })}
                    >
                      {renderField({
                        field,
                        formValues,
                        isDisabled,
                        fieldMessage: fieldMessages[field.id],
                      })}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServicePartsRequestType;
