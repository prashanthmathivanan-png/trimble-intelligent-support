import "./RmaSalesReturnProblem.css";
import { useState, useMemo, useEffect, useRef } from "react";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import {
  rmaSalesReturnProblemGridFields,
  rmaSalesReturnProblemSections,
} from "./data/RmaSalesReturnProblemGridFields";
import { rmaSalesReturnProblemConditionMatrix } from "./conditions/RmaSalesReturnProblemConditions";
import {
  isPositiveInteger,
  useRmaSalesReturnProblemForm,
} from "./utils/RmaSalesReturnProblemUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";

const isProblemSliceCleared = (problem = {}) => !problem.subject && !(problem.files || []).length;

const hasLeftoverProblemFields = (problem = {}) =>
  Boolean(problem.subject) || Boolean(problem.description) || (problem.files || []).length > 0;

const buildInitialFormValues = (savedData = {}, isSerialized = false) => {
  const caseReferenceNumber = Array.isArray(savedData?.caseReferenceNumber)
    ? savedData.caseReferenceNumber
    : savedData?.caseReferenceNumber
      ? [savedData.caseReferenceNumber]
      : [];

  return {
    subject: "",
    description: "",
    files: [],
    ...savedData,
    caseReferenceNumber,
    quantity: isSerialized ? "1" : savedData.quantity || "1",
  };
};

const RmaSalesReturnProblem = ({
  send,
  isDisabled,
  machineState,
  shouldHighlight,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
}) => {
  const savedData = machineState?.context?.formData?.rmaProblem || {};
  const isSerialized =
    machineState?.context?.formData?.rmaProductInformation?.isSerialized === true;

  const [formValues, setFormValues] = useState(() =>
    buildInitialFormValues(savedData, isSerialized)
  );

  const formData = machineState?.context?.formData || {};

  const fieldsWithBehaviors = useMemo(
    () =>
      applyMatrixBehaviors(
        rmaSalesReturnProblemGridFields,
        formValues,
        machineState?.context?.formData || {},
        rmaSalesReturnProblemConditionMatrix
      ),
    [formValues, machineState?.context?.formData]
  );

  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "rmaProblem",
    send,
    formValues,
  });

  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers;

  const { fields: fieldsWithHandlers } = useRmaSalesReturnProblemForm(
    { formValues },
    { setFormValues },
    machineState,
    send,
    fieldsWithBehaviors,
    validationHelpers
  );

  const machineProblem = formData?.rmaProblem || {};
  const previousMachineProblemRef = useRef(machineProblem);
  const machineJustCleared =
    isProblemSliceCleared(machineProblem) &&
    hasLeftoverProblemFields(previousMachineProblemRef.current);

  useEffect(() => {
    if (isSerialized && formValues.quantity !== "1") {
      setFormValues((prev) => ({ ...prev, quantity: "1" }));
    }
  }, [isSerialized, formValues.quantity]);

  useEffect(() => {
    if (machineJustCleared && hasLeftoverProblemFields(formValues)) {
      setFormValues((prev) => ({
        ...prev,
        ...machineProblem,
        quantity: isSerialized ? "1" : machineProblem.quantity || "1",
      }));
    }
  }, [machineJustCleared, machineState?.context?.formData?.rmaProblem?.subject]);

  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.rmaProblem ||
      !draftLoadingStatus?.rmaProductInformation ||
      !draftLoadingStatus?.rmaCaseType
    ) {
      return;
    }

    const { subject, description, quantity, caseReferenceNumber, files } = draftData;

    setFormValues((prev) => ({
      ...prev,
      subject: subject || "",
      description: description || "",
      quantity: isSerialized ? "1" : quantity || "1",
      caseReferenceNumber: Array.isArray(caseReferenceNumber)
        ? caseReferenceNumber
        : caseReferenceNumber
          ? [caseReferenceNumber]
          : [],
      files: files || [],
    }));
    markSectionAsLoaded("rmaProblem");
  }, [isDraft, draftLoadingStatus?.rmaProductInformation, draftLoadingStatus?.rmaCaseType]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const validations = [
      { field: "subject", condition: formValues.subject?.trim().length > 0 },
      { field: "description", condition: formValues.description?.trim().length > 0 },
      {
        field: "quantity",
        condition: isSerialized
          ? formValues.quantity === "1"
          : isPositiveInteger(formValues.quantity),
      },
      { field: "caseReferenceNumber", condition: formValues.caseReferenceNumber?.length > 0 },
      { field: "files", condition: formValues.files?.length > 0 },
    ];

    validations.forEach(({ field, condition }) => {
      if (condition) {
        setFieldMessage(field, "", null);
        setFieldValid(field);
        return;
      }

      const existing = fieldMessages[field];
      const hasSpecificError = existing?.type === "error" && Boolean(existing?.text);

      if (!hasSpecificError) {
        if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
          setFieldMessage(field, "", "error");
        } else {
          setFieldMessage(field, "", null);
        }
      }

      setFieldInvalid(field);
    });

    if (machineState.context?.sectionStatus?.rmaProblem?.isDisabled) return;

    if (machineJustCleared && hasLeftoverProblemFields(formValues)) return;

    send({ type: "UPDATE", section: "rmaProblem", data: formValues });
  }, [formValues, shouldHighlight, isSerialized]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    previousMachineProblemRef.current = machineProblem;
  });

  const {
    rows: problemFieldRows,
    getGridRowClassName,
    getFieldClassName,
    columnLayoutStyle,
  } = useFormGrid({
    fields: filterVisibleFields(fieldsWithHandlers),
    fieldsPerRow: 2,
  });

  return (
    <div className="rma-sales-return-problem-container" data-testid="rma-sales-return-problem">
      <div className="rma-sales-return-problem-section">
        <FormSectionHeader
          number="3"
          name="Problem"
          description="Tell us more about your problem"
        />
        <div className="rma-sales-return-problem-card">
          <ModusWcTypography size="2xl" weight="normal">
            {rmaSalesReturnProblemSections.problem.title}
          </ModusWcTypography>
          <div className="rma-sales-return-problem-fields">
            {problemFieldRows.map((row, rowIndex) => {
              const visibleFields = filterVisibleFields(row.fields);
              if (visibleFields.length === 0) return null;

              return (
                <div
                  key={`row-${rowIndex}`}
                  className={getGridRowClassName({
                    extraGap: row.extraGap,
                    customClass: "rma-sales-return-problem-grid",
                  })}
                  style={columnLayoutStyle}
                >
                  {visibleFields.map((field) => (
                    <div
                      key={field.id}
                      className={getFieldClassName({
                        fullWidth: field.fullWidth,
                        type: field.type,
                        customClass: "rma-sales-return-problem-field",
                      })}
                    >
                      {renderField({
                        field,
                        formValues,
                        isDisabled: isDisabled || field.readonly === true,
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

export default RmaSalesReturnProblem;
