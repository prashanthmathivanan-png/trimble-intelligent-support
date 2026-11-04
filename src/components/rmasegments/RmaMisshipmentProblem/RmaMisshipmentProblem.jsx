import "./RmaMisshipmentProblem.css";
import { useState, useMemo, useEffect, useRef } from "react";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import {
  rmaMisshipmentProblemGridFields,
  rmaMisshipmentProblemSections,
} from "./data/RmaMisshipmentProblemGridFields";
import {
  rmaMisshipmentProblemConditionMatrix,
  isApplicableMisshipmentType,
} from "./conditions/RmaMisshipmentProblemConditions";
import { useRmaMisshipmentProblemForm } from "./utils/RmaMisshipmentProblemUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";

const isProblemSliceCleared = (problem = {}) =>
  !problem.problemType && !problem.subject && !(problem.files || []).length;

const hasLeftoverProblemFields = (problem = {}) =>
  Boolean(problem.problemType) ||
  Boolean(problem.subject) ||
  Boolean(problem.description) ||
  (problem.files || []).length > 0;

const buildInitialFormValues = (savedData = {}, isCaseData = false) => {
  const caseReferenceNumber = Array.isArray(savedData?.caseReferenceNumber)
    ? savedData.caseReferenceNumber
    : savedData?.caseReferenceNumber
      ? [savedData.caseReferenceNumber]
      : [];

  return {
    problemType: "",
    subject: "",
    description: "",
    deliveryShipNumber: "",
    files: [],
    ...savedData,
    caseReferenceNumber,
    quantity: isCaseData ? (savedData.quantity ?? "") : savedData.quantity || "1",
    isCaseData,
  };
};

const RmaMisshipmentProblem = ({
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
  const isCaseData = Boolean(machineState?.context?.formData?.isCaseData);

  const [formValues, setFormValues] = useState(() => buildInitialFormValues(savedData, isCaseData));

  const formData = machineState?.context?.formData || {};
  const catalogOptions =
    formData?.rmaCaseType?.problemTypeOptions ||
    formData?.rmaProductInformation?.problemTypeOptions ||
    [];
  const problemTypeItems = catalogOptions.length
    ? catalogOptions
    : formValues.problemType
      ? [{ label: formValues.problemType, value: formValues.problemType }]
      : [];

  const fieldsWithBehaviors = useMemo(
    () =>
      applyMatrixBehaviors(
        rmaMisshipmentProblemGridFields,
        formValues,
        machineState?.context?.formData || {},
        rmaMisshipmentProblemConditionMatrix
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

  const { fields: fieldsWithHandlers } = useRmaMisshipmentProblemForm(
    { formValues, problemTypeItems },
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
    if (machineJustCleared && hasLeftoverProblemFields(formValues)) {
      setFormValues((prev) => ({
        ...prev,
        ...machineProblem,
        quantity: machineProblem.quantity || "1",
      }));
    }
  }, [
    machineJustCleared,
    machineState?.context?.formData?.rmaProblem?.problemType,
    machineState?.context?.formData?.rmaProblem?.subject,
  ]);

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

    const {
      problemType,
      subject,
      description,
      failureDescription,
      deliveryShipNumber,
      quantity,
      caseReferenceNumber,
      files,
    } = draftData;

    setFormValues((prev) => ({
      ...prev,
      problemType: problemType || "",
      subject: subject || "",
      description: description || failureDescription || "",
      deliveryShipNumber: deliveryShipNumber || "",
      quantity: quantity || "1",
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
    if (machineState?.value === "rmaProblem") {
      setFormValues((prev) => ({ ...prev }));
    }
  }, [machineState?.value]);

  useEffect(() => {
    const isPositiveInteger = (value) => {
      if (value === null || value === undefined || String(value).trim() === "") return false;
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed > 0;
    };

    const validations = [
      {
        field: "problemType",
        condition: isApplicableMisshipmentType(formValues.problemType, formData),
      },
      { field: "subject", condition: formValues.subject?.trim().length > 0 },
      { field: "description", condition: formValues.description?.trim().length > 0 },
      { field: "deliveryShipNumber", condition: formValues.deliveryShipNumber?.trim().length > 0 },
      {
        field: "quantity",
        condition: String(formValues.quantity ?? "").trim()
          ? isPositiveInteger(formValues.quantity)
          : !requiredFieldIds.includes("quantity"),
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
  }, [formValues, shouldHighlight]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    previousMachineProblemRef.current = machineProblem;
  });

  const fieldsBySection = useMemo(() => {
    return filterVisibleFields(fieldsWithHandlers).reduce((grouped, field) => {
      const section = field.section || "problem";
      if (!grouped[section]) {
        grouped[section] = [];
      }
      grouped[section].push(field);
      return grouped;
    }, {});
  }, [fieldsWithHandlers]);

  const {
    rows: requestReasonFieldRows,
    getGridRowClassName: getRequestReasonGridRowClassName,
    getFieldClassName: getRequestReasonFieldClassName,
    columnLayoutStyle: requestReasonColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.requestReason || [],
    fieldsPerRow: 1,
  });

  const {
    rows: problemFieldRows,
    getGridRowClassName: getProblemGridRowClassName,
    getFieldClassName: getProblemFieldClassName,
    columnLayoutStyle: problemColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.problem || [],
    fieldsPerRow: 2,
  });

  const hasProblemType = Boolean(formValues.problemType?.trim());
  const showProblemSection =
    (hasProblemType || isCaseData) && (fieldsBySection.problem || []).length > 0;

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName, columnLayoutStyle) => (
    <div className="rma-misshipment-problem-fields">
      {fieldRows.map((row, rowIndex) => {
        const visibleFields = filterVisibleFields(row.fields);
        if (visibleFields.length === 0) return null;

        return (
          <div
            key={`row-${rowIndex}`}
            className={getGridRowClassName({
              extraGap: row.extraGap,
              customClass: "rma-misshipment-problem-grid",
            })}
            style={columnLayoutStyle}
          >
            {visibleFields.map((field) => (
              <div
                key={field.id}
                className={getFieldClassName({
                  fullWidth: field.fullWidth,
                  type: field.type,
                  customClass: "rma-misshipment-problem-field",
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
    <div className="rma-misshipment-problem-container" data-testid="rma-misshipment-problem">
      <div className="rma-misshipment-problem-section">
        <FormSectionHeader
          number="3"
          name="Problem"
          description="Tell us more about the problem with your product"
        />
        <div className="rma-misshipment-problem-card">
          <ModusWcTypography size="2xl" weight="normal">
            {rmaMisshipmentProblemSections.requestReason.title}
          </ModusWcTypography>
          {renderFields(
            requestReasonFieldRows,
            getRequestReasonGridRowClassName,
            getRequestReasonFieldClassName,
            requestReasonColumnLayoutStyle
          )}
        </div>
      </div>
      {showProblemSection && (
        <div className="rma-misshipment-problem-section">
          <div className="rma-misshipment-problem-card">
            <ModusWcTypography size="2xl" weight="normal">
              {rmaMisshipmentProblemSections.problem.title}
            </ModusWcTypography>
            {renderFields(
              problemFieldRows,
              getProblemGridRowClassName,
              getProblemFieldClassName,
              problemColumnLayoutStyle
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RmaMisshipmentProblem;
