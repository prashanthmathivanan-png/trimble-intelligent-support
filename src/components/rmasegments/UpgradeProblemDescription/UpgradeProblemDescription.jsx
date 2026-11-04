import "./UpgradeProblemDescription.css";
import { useEffect, useMemo, useState } from "react";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import {
  upgradeProblemDescriptionGridFields,
  upgradeProblemDescriptionSections,
} from "./data/UpgradeProblemDescriptionGridFields";
import { upgradeProblemDescriptionConditionMatrix } from "./conditions/UpgradeProblemDescriptionConditions";
import { useUpgradeProblemDescriptionForm } from "./utils/UpgradeProblemDescriptionUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";

const buildInitialFormValues = (savedData = {}) => ({
  subject: "",
  failureDescription: "",
  symptom: "",
  failure: "",
  files: [],
  ...savedData,
  caseReferenceNumber: Array.isArray(savedData.caseReferenceNumber)
    ? savedData.caseReferenceNumber
    : savedData.caseReferenceNumber
      ? [savedData.caseReferenceNumber]
      : [],
});

const UpgradeProblemDescription = ({
  send,
  isDisabled,
  machineState,
  shouldHighlight,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  sectionId = "rmaProblem",
  headerNumber = "3",
  gridFields: externalGridFields,
  conditionMatrix: externalConditionMatrix,
}) => {
  const savedData = machineState?.context?.formData?.[sectionId] || {};

  const [formValues, setFormValues] = useState(() => buildInitialFormValues(savedData));
  const [symptomItems, setSymptomItems] = useState(
    savedData.symptom ? [{ label: savedData.symptom, value: savedData.symptom }] : []
  );
  const [failureItems, setFailureItems] = useState(
    savedData.failure ? [{ label: savedData.failure, value: savedData.failure }] : []
  );
  const [loadingStates, setLoadingStates] = useState({ failure: false });

  const gridFields = externalGridFields || upgradeProblemDescriptionGridFields;
  const conditionMatrix = externalConditionMatrix || upgradeProblemDescriptionConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () =>
      applyMatrixBehaviors(
        gridFields,
        formValues,
        machineState?.context?.formData || {},
        conditionMatrix
      ),
    [gridFields, formValues, machineState?.context?.formData, conditionMatrix]
  );

  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: sectionId,
    send,
    formValues,
  });

  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers;

  const { fields: fieldsWithHandlers, handlers } = useUpgradeProblemDescriptionForm(
    { formValues, symptomItems, failureItems, loadingStates },
    { setFormValues, setFailureItems, setLoadingStates },
    machineState,
    send,
    fieldsWithBehaviors,
    validationHelpers
  );
  const sectionStatus = machineState?.context?.sectionStatus;
  const productSymptoms = machineState?.context?.formData?.rmaProductInformation?.symptoms;

  useEffect(() => {
    const isSectionDisabled = sectionStatus?.[sectionId]?.isDisabled;
    if (isSectionDisabled) return;

    const symptoms = productSymptoms || [];
    const options = ["", ...symptoms].map((symptom) => ({
      label: symptom,
      value: symptom,
      visibleInMenu: true,
    }));
    setSymptomItems(options);
  }, [sectionStatus, sectionId, productSymptoms]);

  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.[sectionId] ||
      !draftLoadingStatus?.rmaProductInformation
    ) {
      return;
    }

    const hydrateDraftSection = async () => {
      const nextValues = buildInitialFormValues(draftData);
      const symptom = nextValues.symptom || "";
      const failure = nextValues.failure || "";

      setFormValues(nextValues);

      const hasSymptoms =
        machineState?.context?.formData?.rmaProductInformation?.symptoms?.length > 0;
      if (!symptom || !hasSymptoms) {
        markSectionAsLoaded(sectionId);
        return;
      }

      await handlers.handleSymptomSelect(
        { detail: { target: { value: symptom } } },
        { preserveFailureValue: failure }
      );

      if (!failure) {
        markSectionAsLoaded(sectionId);
        return;
      }

      handlers.handleFailureSelect({ detail: { target: { value: failure } } });
      markSectionAsLoaded(sectionId);
    };

    hydrateDraftSection();
  }, [isDraft, draftLoadingStatus?.rmaProductInformation]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const validations = [
      { field: "subject", condition: formValues.subject?.trim().length > 0 },
      { field: "failureDescription", condition: formValues.failureDescription?.trim().length > 0 },
      { field: "symptom", condition: formValues.symptom?.trim().length > 0 },
      { field: "failure", condition: formValues.failure?.trim().length > 0 },
      { field: "caseReferenceNumber", condition: formValues.caseReferenceNumber?.length > 0 },
      { field: "files", condition: formValues.files?.length > 0 },
    ];

    validations.forEach(({ field, condition }) => {
      if (condition) {
        setFieldMessage(field, "", null);
        setFieldValid(field);
        return;
      }

      if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
        setFieldMessage(field, "", "error");
      } else {
        setFieldMessage(field, "", null);
      }
      setFieldInvalid(field);
    });

    if (machineState?.context?.sectionStatus?.[sectionId]?.isDisabled) return;
    send({ type: "UPDATE", section: sectionId, data: formValues });
  }, [formValues, isDisabled, shouldHighlight]); // eslint-disable-line react-hooks/exhaustive-deps

  const fieldsBySection = useMemo(
    () =>
      filterVisibleFields(fieldsWithHandlers).reduce((grouped, field) => {
        const section = field.section || "problem";
        if (!grouped[section]) grouped[section] = [];
        grouped[section].push(field);
        return grouped;
      }, {}),
    [fieldsWithHandlers]
  );

  const {
    rows: problemRows,
    getGridRowClassName,
    getFieldClassName,
    columnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.problem || [],
    fieldsPerRow: 2,
  });

  return (
    <div
      className="upgrade-problem-description-container"
      data-testid="upgrade-problem-description"
    >
      <div className="upgrade-problem-description-section">
        <FormSectionHeader
          number={headerNumber}
          name="Problem"
          description="Tell us more about your problem"
        />
        <div className="upgrade-problem-description-card">
          <ModusWcTypography size="2xl" weight="normal">
            {upgradeProblemDescriptionSections.problem.title}
          </ModusWcTypography>
          <div className="upgrade-problem-description-fields">
            {problemRows.map((row, rowIndex) => {
              const visibleFields = filterVisibleFields(row.fields);
              if (visibleFields.length === 0) return null;

              return (
                <div
                  key={`row-${rowIndex}`}
                  className={getGridRowClassName({
                    extraGap: row.extraGap,
                    customClass: "upgrade-problem-description-grid",
                  })}
                  style={columnLayoutStyle}
                >
                  {visibleFields.map((field) => (
                    <div
                      key={field.id}
                      className={getFieldClassName({
                        fullWidth: field.fullWidth,
                        type: field.type,
                        customClass: "upgrade-problem-description-field",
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

export default UpgradeProblemDescription;
