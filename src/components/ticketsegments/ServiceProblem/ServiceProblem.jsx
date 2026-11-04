import "./ServiceProblem.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  updateFieldsById,
  generateFieldKey,
} from "../../../utils/FieldUtils/fieldUtils";
import { serviceProblemGridFields } from "./data/ServiceProblemFields";
import { serviceProblemConditionMatrix } from "./conditions/ServiceProblemConditions";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { useSerialPartLookup } from "../shared/productLookup/useSerialPartLookup";
import {
  beginSerialTypeaheadEdit,
  clearSerialMessageWhenEmpty,
  readAutocompleteTypedValue,
  useInventorySerialTypeahead,
} from "../shared/productLookup/serialTypeaheadField";
import { createAttachmentChangeHandler } from "../shared/attachments/attachmentStateUtils";
import { CASE_TYPES } from "../../../enums/caseTypes";
import {
  useProblemForm,
  useProblemValidation,
  useProblemDraftHydration,
} from "../shared/problemSection/problemSectionHooks";
import {
  createSerialEmptyHandler,
  createSerialSuccessHandler,
  createSerialErrorHandler,
  createPartSuccessHandler,
  createPartErrorHandler,
  createPartNumberSearchHandler,
  createSerialNumberSearchHandler,
  createCaseReferenceMultiSelectHandler,
  createOpenCaseReferenceModalHandler,
  createRemoveCaseReferenceHandler,
  useServiceProblemFieldUpdates,
} from "./utils/serviceProblemUtils";

const ServiceProblem = ({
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
  headerNumber = "1",
  headerName = "Problem",
  headerDescription = "Tell us more about the issues you are facing",
}) => {
  const sectionKey = "serviceProblem";
  const showCaseReference = true;
  const wasSectionDisabledRef = useRef(false);
  const [serialSearchCounter, setSerialSearchCounter] = useState(0);
  const serialTypeahead = useInventorySerialTypeahead();
  const { errorMessage: serialSuggestionError, clearSuggestions: clearSerialSuggestions } =
    serialTypeahead;
  const [isSerialValid, setIsSerialValid] = useState(true);
  const [isPartValid, setIsPartValid] = useState(true);

  const savedData = machineState?.context?.formData?.[sectionKey] || {};
  const formData = machineState?.context?.formData || {};
  const isCaseData = Boolean(formData?.isCaseData);

  const gridFields = externalGridFields || serviceProblemGridFields;
  const conditionMatrix = externalConditionMatrix || serviceProblemConditionMatrix;

  const { initialFormValues, formValues, setFormValues, fieldsWithBehaviors, handleInputChange } =
    useProblemForm({
      savedData,
      gridFields,
      conditionMatrix,
      showCaseReference,
      formData,
    });

  const validationRules = useMemo(
    () => [
      { field: "subject", condition: formValues.subject?.trim().length > 0 },
      { field: "description", condition: formValues.description?.trim().length > 0 },
      { field: "stepsToVerify", condition: formValues.stepsToVerify?.trim().length > 0 },
      {
        field: "serialNumber",
        condition: !formValues.serialNumber?.trim() || isSerialValid,
      },
      {
        field: "partNumber",
        condition:
          formValues.serialNumber?.trim().length > 0
            ? isPartValid
            : !formValues.partNumber?.trim() || isPartValid,
      },
      {
        field: "caseReferenceNumber",
        condition: (formValues.caseReferenceNumber || []).length > 0,
      },
      { field: "files", condition: formValues.files?.length > 0 },
    ],
    [formValues, isPartValid, isSerialValid]
  );

  const validationFields = useMemo(
    () =>
      updateFieldsById(fieldsWithBehaviors, {
        serialNumber: (field) => {
          field.required = Boolean(formValues.serialNumber?.trim());
        },
        partNumber: (field) => {
          field.required = Boolean(
            formValues.serialNumber?.trim() || formValues.partNumber?.trim()
          );
        },
      }),
    [fieldsWithBehaviors, formValues.partNumber, formValues.serialNumber]
  );

  const validationHelpers = useProblemValidation({
    fields: validationFields,
    sectionKey,
    send,
    formValues,
    shouldHighlight,
    isDisabled,
    validationRules,
    directValidationFieldIds: ["serialNumber", "partNumber"],
    directValidationErrorMessages: {
      partNumber: "Type and press 'Enter' to search for product details",
    },
  });

  const { fieldMessages, setFieldValid, setFieldError, setFieldInfo, clearFieldMessage } =
    validationHelpers;

  useEffect(() => {
    if (serialSuggestionError) {
      setFieldError("serialNumber", serialSuggestionError);
    }
  }, [serialSuggestionError, setFieldError]);

  const onSerialEmpty = useMemo(
    () => createSerialEmptyHandler({ setFieldError, setSerialValid: setIsSerialValid }),
    [setFieldError]
  );
  const onSerialSuccess = useMemo(
    () => createSerialSuccessHandler({ clearFieldMessage, setSerialValid: setIsSerialValid }),
    [clearFieldMessage]
  );
  const onSerialError = useMemo(
    () =>
      createSerialErrorHandler({
        setFormValues,
        setFieldError,
        setSerialValid: setIsSerialValid,
      }),
    [setFieldError, setFormValues]
  );
  const onPartSuccess = useMemo(
    () =>
      createPartSuccessHandler({
        clearFieldMessage,
        setPartValid: setIsPartValid,
        setFormValues,
      }),
    [clearFieldMessage, setFormValues]
  );
  const onPartError = useMemo(
    () => createPartErrorHandler({ setFieldError, setPartValid: setIsPartValid }),
    [setFieldError]
  );

  const {
    loadingStates,
    partNumberOptions,
    setPartNumberOptions,
    handleSerialSearch,
    handlePartSearch,
  } = useSerialPartLookup({
    caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
    enableServicePartFallback: true,
    callbacks: { onSerialSuccess, onSerialEmpty, onSerialError, onPartSuccess, onPartError },
  });

  const handleServiceProblemInputChange = useCallback(
    (event) => {
      const name = event?.target?.name;
      const value = event?.detail?.value ?? event?.target?.value ?? "";

      if (name === "serialNumber") {
        const serialValue = readAutocompleteTypedValue(event);
        if (
          !beginSerialTypeaheadEdit(serialTypeahead, serialValue, {
            setFieldInfo,
            fieldId: "serialNumber",
          })
        ) {
          return;
        }
        const hasSerialInput = serialValue.trim().length > 0;
        setFormValues((prev) => ({ ...prev, serialNumber: serialValue, partNumber: "" }));
        setIsSerialValid(!hasSerialInput);
        setIsPartValid(!hasSerialInput);
        setPartNumberOptions([]);
        clearSerialMessageWhenEmpty(clearFieldMessage, "serialNumber", serialValue);
        clearFieldMessage("partNumber");
        return;
      }

      if (name === "partNumber") {
        const hasPartInput = value.trim().length > 0;
        const hasSerialInput = formValues.serialNumber?.trim().length > 0;
        setFormValues((prev) => ({ ...prev, partNumber: value }));
        setIsPartValid(hasPartInput ? false : !hasSerialInput);
        clearFieldMessage("partNumber");
        if (value.trim().length > 0) {
          setFieldInfo("partNumber", "Type and press 'Enter' to search for product details");
        }
        return;
      }

      handleInputChange(event);
    },
    [
      clearFieldMessage,
      formValues.serialNumber,
      handleInputChange,
      serialTypeahead,
      setFieldInfo,
      setFormValues,
      setPartNumberOptions,
    ]
  );

  const handlePartNumberSearch = useMemo(
    () =>
      createPartNumberSearchHandler({
        formValues,
        setFormValues,
        setFieldError,
        clearFieldMessage,
        handlePartSearch,
        setPartValid: setIsPartValid,
      }),
    [clearFieldMessage, formValues, handlePartSearch, setFieldError, setFormValues]
  );

  const handleSerialNumberSearch = useMemo(
    () =>
      createSerialNumberSearchHandler({
        formValues,
        setFormValues,
        setFieldError,
        clearFieldMessage,
        handleSerialSearch,
        handlePartNumberSearch,
        setSerialSearchCounter,
        setSerialValid: setIsSerialValid,
        clearSerialSuggestions,
      }),
    [
      clearFieldMessage,
      formValues,
      handlePartNumberSearch,
      handleSerialSearch,
      clearSerialSuggestions,
      setIsSerialValid,
      setFieldError,
      setFormValues,
    ]
  );

  const handleCaseReferenceMultiSelect = useMemo(
    () => createCaseReferenceMultiSelectHandler({ setFormValues, setFieldValid, send }),
    [send, setFieldValid, setFormValues]
  );

  const handleOpenCaseReferenceModal = useMemo(
    () =>
      createOpenCaseReferenceModalHandler({
        send,
        formValues,
        handleCaseReferenceMultiSelect,
      }),
    [formValues, handleCaseReferenceMultiSelect, send]
  );

  const handleRemoveCaseReference = useMemo(
    () => createRemoveCaseReferenceHandler({ setFormValues }),
    [setFormValues]
  );

  const handleFilesChange = createAttachmentChangeHandler(setFormValues);

  const fieldUpdates = useServiceProblemFieldUpdates(
    {
      formValues,
      handleInputChange: handleServiceProblemInputChange,
      handleSerialNumberSearch,
      loadingStates,
      partNumberOptions,
      handlePartNumberSearch,
      handleOpenCaseReferenceModal,
      handleRemoveCaseReference,
      handleFilesChange,
      serialTypeahead,
    },
    [
      formValues,
      handleServiceProblemInputChange,
      handleSerialNumberSearch,
      loadingStates,
      partNumberOptions,
      handlePartNumberSearch,
      handleOpenCaseReferenceModal,
      handleRemoveCaseReference,
      handleFilesChange,
      serialTypeahead,
    ]
  );

  const fieldsWithHandlers = useMemo(
    () => updateFieldsById(fieldsWithBehaviors, fieldUpdates),
    [fieldsWithBehaviors, fieldUpdates]
  );

  const handleDraftHydrationExtras = useMemo(
    () =>
      async ({ draftSerialNumber, draftPartNumber, isCancelled }) => {
        const serialNumber = (draftSerialNumber || "").trim();
        const partNumber = (draftPartNumber || "").trim();
        if (!serialNumber && !partNumber) {
          setIsSerialValid(true);
          setIsPartValid(true);
          return;
        }

        setIsSerialValid(!serialNumber);
        setIsPartValid(serialNumber ? false : !partNumber);

        if (serialNumber) {
          const options = await handleSerialSearch(serialNumber);
          if (isCancelled()) {
            return;
          }

          const resolvedPartNumber = partNumber || (options?.length === 1 ? options[0].value : "");
          if (resolvedPartNumber) {
            setFormValues((prev) => ({ ...prev, partNumber: resolvedPartNumber }));
            await handlePartNumberSearch({ detail: { value: resolvedPartNumber } }, serialNumber);
          }
          return;
        }

        await handlePartNumberSearch({ detail: { value: partNumber } }, "");
      },
    [handlePartNumberSearch, handleSerialSearch, setFormValues]
  );

  useProblemDraftHydration({
    isDraft,
    draftData,
    draftLoadingStatus,
    sectionKey,
    setFormValues,
    markSectionAsLoaded,
    onHydrateExtras: handleDraftHydrationExtras,
  });

  const isSectionDisabled = Boolean(
    machineState.context?.sectionStatus?.serviceProblem?.isDisabled
  );
  useEffect(() => {
    if (isSectionDisabled && !wasSectionDisabledRef.current) {
      setFormValues(initialFormValues);
    }
    wasSectionDisabledRef.current = isSectionDisabled;
  }, [isSectionDisabled, initialFormValues, setFormValues]);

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
    columnLayoutStyle: problemColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.problem || [],
    fieldsPerRow: 1,
  });

  const {
    rows: identifierFieldRows,
    getGridRowClassName: getIdentifierGridRowClassName,
    getFieldClassName: getIdentifierFieldClassName,
    columnLayoutStyle: identifierColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.identifiers || [],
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

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName, columnLayoutStyle) => (
    <div className="service-problem-fields">
      {fieldRows.map((row, rowIndex) => {
        const visibleFields = filterVisibleFields(row.fields);
        if (visibleFields.length === 0) return null;

        return (
          <div
            key={`row-${rowIndex}`}
            className={getGridRowClassName({
              extraGap: row.extraGap,
              customClass: "service-problem-grid",
            })}
            style={columnLayoutStyle}
          >
            {visibleFields.map((field) => {
              const fieldKey = generateFieldKey(field, "partNumber", serialSearchCounter);
              return (
                <div
                  key={fieldKey}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "service-problem-field",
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
              );
            })}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="service-problem-container">
      <div className="service-problem-section">
        <FormSectionHeader
          number={headerNumber}
          name={headerName}
          description={headerDescription}
        />
        <div className="service-problem-card">
          {renderFields(
            problemFieldRows,
            getProblemGridRowClassName,
            getProblemFieldClassName,
            problemColumnLayoutStyle
          )}

          {renderFields(
            identifierFieldRows,
            getIdentifierGridRowClassName,
            getIdentifierFieldClassName,
            identifierColumnLayoutStyle
          )}

          {renderFields(
            attachmentFieldRows,
            getAttachmentGridRowClassName,
            getAttachmentFieldClassName,
            attachmentColumnLayoutStyle
          )}
        </div>
      </div>
    </div>
  );
};

export default ServiceProblem;
