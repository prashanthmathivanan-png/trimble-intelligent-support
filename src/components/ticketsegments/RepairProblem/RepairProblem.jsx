import "./RepairProblem.css";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, updateFieldsById } from "../../../utils/FieldUtils/fieldUtils";
import { repairProblemGridFields } from "./data/RepairProblemFields";
import { repairProblemConditionMatrix } from "./conditions/RepairProblemConditions";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { createAttachmentChangeHandler } from "../shared/attachments/attachmentStateUtils";
import {
  useProblemForm,
  useProblemValidation,
  useProblemDraftHydration,
  useSectionReenableMachineSync,
} from "../shared/problemSection/problemSectionHooks";
import { useAtlasLookup } from "./hooks/useAtlasLookup";
import { useSymptomFailureLookup } from "./hooks/useSymptomFailureLookup";

const RepairProblem = ({
  send,
  isDisabled,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  shouldHighlight,
  headerNumber = "2",
  headerName = "Problem",
  headerDescription = "Tell us more about your problem",
}) => {
  const sectionKey = "repairProblem";
  const wasSectionDisabledRef = useRef(false);
  const hydratedDraftFailureKeyRef = useRef("");
  const savedData = machineState?.context?.formData?.[sectionKey] || {};
  const formData = machineState?.context?.formData || {};
  const isCaseData = Boolean(formData?.isCaseData);

  const { initialFormValues, formValues, setFormValues, fieldsWithBehaviors, handleInputChange } =
    useProblemForm({
      savedData,
      gridFields: repairProblemGridFields,
      conditionMatrix: repairProblemConditionMatrix,
      showCaseReference: false,
      formData,
    });

  const validationRules = useMemo(
    () => [
      { field: "subject", condition: formValues.subject?.trim().length > 0 },
      { field: "description", condition: formValues.description?.trim().length > 0 },
      { field: "stepsToVerify", condition: formValues.stepsToVerify?.trim().length > 0 },
      { field: "files", condition: formValues.files?.length > 0 },
    ],
    [formValues]
  );

  const validationHelpers = useProblemValidation({
    fields: fieldsWithBehaviors,
    sectionKey,
    send,
    formValues,
    shouldHighlight,
    isDisabled,
    validationRules,
  });

  const { fieldMessages, setFieldError, clearFieldMessage } = validationHelpers;

  const {
    symptomOptions,
    failureItems,
    failureLoading,
    handleSymptomSelect,
    handleFailureSelect,
    hydrateDraftSymptomFailure,
  } = useSymptomFailureLookup({
    formData,
    formValues,
    setFormValues,
    clearFieldMessage,
    setFieldError,
    isCaseData,
    isSectionDisabled: Boolean(isDisabled),
  });

  const atlasLookupSerialNumber =
    machineState?.context?.formData?.repairProductInfo?.serialNumber ||
    machineState?.context?.formData?.productInformation?.serialNumber ||
    draftData?.serialNumber ||
    "";
  const atlasLookupPartNumber =
    machineState?.context?.formData?.repairProductInfo?.partNumber ||
    machineState?.context?.formData?.productInformation?.partNumber ||
    draftData?.partNumber ||
    "";

  const { atlasCaseItems, atlasCaseLoading } = useAtlasLookup({
    enabled: sectionKey === "repairProblem",
    isDisabled,
    serialNumber: atlasLookupSerialNumber,
    partNumber: atlasLookupPartNumber,
    caseType: CASE_TYPES.SERVICE_SUPPORT,
  });

  const handleFilesChange = createAttachmentChangeHandler(setFormValues);

  const fieldsWithHandlers = useMemo(
    () =>
      updateFieldsById(fieldsWithBehaviors, {
        subject: (field) => {
          field.onInput = handleInputChange;
        },
        description: (field) => {
          field.onInput = handleInputChange;
        },
        stepsToVerify: (field) => {
          field.onInput = handleInputChange;
        },
        atlasCase: (field) => {
          field.onInput = handleInputChange;
          field.items = atlasCaseItems;
          field.options = atlasCaseItems;
          field.isLoading = atlasCaseLoading;
          field.autoOpen = atlasCaseItems.length > 0 && !atlasCaseLoading && !formValues.atlasCase;
          field.onItemSelect = (e) => {
            const selectedValue = e?.detail?.value || e?.detail?.target?.value || "";
            if (!selectedValue) return;
            setFormValues((prev) => ({
              ...prev,
              atlasCase: selectedValue,
              atlasCaseNumber: selectedValue,
            }));
          };
        },
        atlasCaseNumber: (field) => {
          field.onInput = handleInputChange;
          field.items = atlasCaseItems;
          field.options = atlasCaseItems;
          field.isLoading = atlasCaseLoading;
          field.autoOpen =
            atlasCaseItems.length > 0 && !atlasCaseLoading && !formValues.atlasCaseNumber;
          field.onItemSelect = (e) => {
            const selectedValue = e?.detail?.value || e?.detail?.target?.value || "";
            if (!selectedValue) return;
            setFormValues((prev) => ({
              ...prev,
              atlasCase: selectedValue,
              atlasCaseNumber: selectedValue,
            }));
          };
        },
        symptom: (field) => {
          field.items = symptomOptions;
          field.options = symptomOptions;
          field.onInput = handleInputChange;
          field.onInputChange = handleSymptomSelect;
        },
        failure: (field) => {
          field.items = failureItems;
          field.options = failureItems;
          field.onInput = handleInputChange;
          field.onInputChange = handleFailureSelect;
          field.isLoading = failureLoading;
          field.autoOpen = failureItems.length > 0 && !failureLoading;
        },
        files: (field) => {
          field.onInput = handleInputChange;
          field.onFileSelect = handleFilesChange;
        },
      }),
    [
      fieldsWithBehaviors,
      handleInputChange,
      atlasCaseItems,
      atlasCaseLoading,
      formValues.atlasCase,
      formValues.atlasCaseNumber,
      symptomOptions,
      handleSymptomSelect,
      failureItems,
      handleFailureSelect,
      failureLoading,
      handleFilesChange,
      setFormValues,
    ]
  );

  const handleHydrateExtras = useCallback(
    async ({ draftSymptom, draftFailure, draftPartNumber, isCancelled }) => {
      await hydrateDraftSymptomFailure({
        sectionKey,
        draftSymptom,
        draftFailure,
        draftPartNumber,
        isCancelled,
      });
    },
    [hydrateDraftSymptomFailure, sectionKey]
  );

  useProblemDraftHydration({
    isDraft,
    draftData,
    draftLoadingStatus,
    sectionKey,
    setFormValues,
    markSectionAsLoaded,
    waitForSectionKey: "repairProductInfo",
    onHydrateExtras: handleHydrateExtras,
  });

  const isSectionDisabled = Boolean(machineState.context?.sectionStatus?.repairProblem?.isDisabled);
  useEffect(() => {
    if (isDraft) {
      return;
    }
    if (isCaseData) {
      return;
    }
    if (isSectionDisabled && !wasSectionDisabledRef.current) {
      setFormValues({
        ...initialFormValues,
        symptom: "",
        failure: "",
      });
    }
    wasSectionDisabledRef.current = isSectionDisabled;
  }, [isDraft, isCaseData, isSectionDisabled, initialFormValues, setFormValues]);

  useSectionReenableMachineSync({
    isCaseData,
    isSectionDisabled,
    isSectionComplete:
      formValues.subject?.trim().length > 0 && formValues.description?.trim().length > 0,
    sectionKey,
    validEventType: "REPAIR_PROBLEM_VALID",
    invalidEventType: "REPAIR_PROBLEM_INVALID",
    formValues,
    send,
  });

  useEffect(() => {
    if (!isDraft || !draftData?.failure) return;
    const draftFailure = String(draftData.failure).trim();
    if (!draftFailure) return;
    const draftFailureHydrationKey = `${draftData?.draftId || ""}|${draftData?.updatedAt || ""}|${draftFailure}`;
    if (hydratedDraftFailureKeyRef.current === draftFailureHydrationKey) return;
    if (formValues.failure === draftFailure) {
      hydratedDraftFailureKeyRef.current = draftFailureHydrationKey;
      return;
    }

    const hasDraftFailureItem = failureItems.some((item) => item?.value === draftFailure);
    if (!hasDraftFailureItem) return;

    hydratedDraftFailureKeyRef.current = draftFailureHydrationKey;
    setFormValues((prev) => ({ ...prev, failure: draftFailure }));
  }, [isDraft, draftData?.failure, formValues.failure, failureItems, setFormValues]);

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
    rows: atlasFieldRows,
    getGridRowClassName: getAtlasGridRowClassName,
    getFieldClassName: getAtlasFieldClassName,
    columnLayoutStyle: atlasColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.atlas || [],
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

  const {
    rows: attachmentFieldRows,
    getGridRowClassName: getAttachmentGridRowClassName,
    getFieldClassName: getAttachmentFieldClassName,
    columnLayoutStyle: attachmentColumnLayoutStyle,
  } = useFormGrid({
    fields: isCaseData ? [] : fieldsBySection.attachments || [],
    fieldsPerRow: 1,
  });

  const renderFields = (
    fieldRows,
    getGridRowClassName,
    getFieldClassName,
    columnLayoutStyle,
    wrapperClassName = ""
  ) => (
    <div className={`repair-problem-fields ${wrapperClassName}`.trim()}>
      {fieldRows.map((row, rowIndex) => {
        const visibleFields = filterVisibleFields(row.fields);
        if (visibleFields.length === 0) return null;

        return (
          <div
            key={`row-${rowIndex}`}
            className={getGridRowClassName({
              extraGap: row.extraGap,
              customClass: "repair-problem-grid",
            })}
            style={columnLayoutStyle}
          >
            {visibleFields.map((field) => (
              <div
                key={field.id}
                className={getFieldClassName({
                  fullWidth: field.fullWidth,
                  type: field.type,
                  customClass: "repair-problem-field",
                })}
              >
                {renderField({
                  field,
                  formValues,
                  isDisabled,
                  isLoading: false,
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
    <div className="repair-problem-container">
      <div className="repair-problem-section">
        <FormSectionHeader
          number={headerNumber}
          name={headerName}
          description={headerDescription}
        />

        <div className="repair-problem-cards">
          {atlasFieldRows.length > 0 && (
            <div className="repair-problem-card repair-problem-atlas-card">
              <div className="repair-problem-atlas-title">
                Do you have an existing Atlas repair case?
              </div>
              {renderFields(
                atlasFieldRows,
                getAtlasGridRowClassName,
                getAtlasFieldClassName,
                atlasColumnLayoutStyle,
                "repair-problem-atlas-fields"
              )}
            </div>
          )}

          <div className="repair-problem-card repair-problem-main-card">
            {renderFields(
              problemFieldRows,
              getProblemGridRowClassName,
              getProblemFieldClassName,
              problemColumnLayoutStyle
            )}
            {renderFields(
              attachmentFieldRows,
              getAttachmentGridRowClassName,
              getAttachmentFieldClassName,
              attachmentColumnLayoutStyle,
              "repair-problem-attachments-fields"
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RepairProblem;
