import "./ServicePartsSupportProblem.css";
import { useMemo, useRef, useState } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import { servicePartsSupportProblemGridFields } from "./data/ServicePartsSupportProblemFields";
import { servicePartsSupportProblemConditionMatrix } from "./conditions/ServicePartsSupportProblemConditions";
import { isServicePartsOrderStatusReason } from "../../../enums/servicePartsReasons";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { createAttachmentChangeHandler } from "../../ticketsegments/shared/attachments/attachmentStateUtils";
import {
  SECTION_KEY,
  buildInitialFormValues,
  useServicePartsSupportProblemForm,
} from "./utils/servicePartsSupportProblemUtils";
import { useServicePartsSupportProblemDraftLoader } from "./hooks/useServicePartsSupportProblemDraftLoader";
import { useServicePartsSupportProblemValidation } from "./hooks/useServicePartsSupportProblemValidation";

const EMPTY_OBJECT = {};

const ServicePartsSupportProblem = ({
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
  const isCaseData = Boolean(formData?.isCaseData);
  const requestReason = formData?.servicePartsRequestType?.reason;
  const isOrderStatusReason = isServicePartsOrderStatusReason(requestReason);

  const [formValues, setFormValues] = useState(() => buildInitialFormValues(savedData));
  const [isLookingUpOrder, setIsLookingUpOrder] = useState(false);
  const lookupRequestIdRef = useRef(0);

  const gridFields = externalGridFields || servicePartsSupportProblemGridFields;
  const conditionMatrix = externalConditionMatrix || servicePartsSupportProblemConditionMatrix;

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

  const handleFilesChange = useMemo(() => createAttachmentChangeHandler(setFormValues), []);

  const { handlers, fields: fieldsWithHandlers } = useServicePartsSupportProblemForm({
    formValues,
    setFormValues,
    fieldsWithBehaviors,
    isDisabled,
    isOrderStatusReason,
    isLookingUpOrder,
    setIsLookingUpOrder,
    lookupRequestIdRef,
    send,
    validationHelpers,
    handleFilesChange,
  });

  useServicePartsSupportProblemDraftLoader({
    isDraft,
    draftData,
    draftLoadingStatus,
    markSectionAsLoaded,
    setFormValues,
    isOrderStatusReason,
    handleOrderReferenceLookup: handlers.handleOrderReferenceLookup,
    sectionKey: SECTION_KEY,
  });

  useServicePartsSupportProblemValidation({
    formValues,
    shouldHighlight,
    isDisabled,
    isOrderStatusReason,
    validationHelpers,
    send,
    sectionKey: SECTION_KEY,
  });

  const fieldsBySection = useMemo(() => {
    const grouped = {};
    fieldsWithHandlers.forEach((field) => {
      const section = field.section || "default";
      if (!grouped[section]) {
        grouped[section] = [];
      }
      grouped[section].push(field);
    });
    return grouped;
  }, [fieldsWithHandlers]);

  const {
    rows: problemFieldRows,
    getGridRowClassName: getProblemGridRowClassName,
    getFieldClassName: getProblemFieldClassName,
  } = useFormGrid({
    fields: fieldsBySection.problem || [],
    fieldsPerRow: 1,
  });

  const {
    rows: attachmentFieldRows,
    getGridRowClassName: getAttachmentGridRowClassName,
    getFieldClassName: getAttachmentFieldClassName,
  } = useFormGrid({
    fields: isCaseData ? [] : fieldsBySection.attachments || [],
    fieldsPerRow: 1,
  });

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName) => (
    <div className="service-parts-support-problem-fields">
      {fieldRows.map((row, rowIndex) => {
        const visibleFields = filterVisibleFields(row.fields);
        if (visibleFields.length === 0) return null;

        return (
          <div
            key={`row-${rowIndex}`}
            className={getGridRowClassName({
              extraGap: row.extraGap,
              customClass: "service-parts-support-problem-grid",
            })}
          >
            {visibleFields.map((field) => (
              <div
                key={field.id}
                className={getFieldClassName({
                  fullWidth: field.fullWidth,
                  type: field.type,
                  customClass: "service-parts-support-problem-field",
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
  );

  return (
    <div
      className="service-parts-support-problem-container"
      data-testid="service-parts-support-problem"
    >
      <div className="service-parts-support-problem-section">
        <FormSectionHeader
          number="3"
          name="Problem"
          description="Tell us more about your problem"
        />
        <div className="service-parts-support-problem-card">
          {renderFields(problemFieldRows, getProblemGridRowClassName, getProblemFieldClassName)}
          {renderFields(
            attachmentFieldRows,
            getAttachmentGridRowClassName,
            getAttachmentFieldClassName
          )}
        </div>
      </div>
    </div>
  );
};

export default ServicePartsSupportProblem;
