import "./RepairProductInfo.css";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";

import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  applyMatrixBehaviors,
  updateFieldsById,
  generateFieldKey,
} from "../../../utils/FieldUtils/fieldUtils";
import {
  repairProductInfoGridFields,
  repairProductInfoSections,
} from "./data/RepairProductInfoFields";
import { repairProductInfoConditionMatrix } from "./conditions/RepairProductInfoConditions";
import { useSerialPartLookup } from "../shared/productLookup/useSerialPartLookup";
import {
  beginSerialTypeaheadEdit,
  clearSerialMessageWhenEmpty,
  readAutocompleteTypedValue,
  useInventorySerialTypeahead,
} from "../shared/productLookup/serialTypeaheadField";
import {
  getProductDetailsSerialOverride,
  mapProductDataToGridFormat,
  mapServicePartDataToGridFormat,
  normalizeServicePartApiData,
  partNumberMatchesOption,
} from "../ProductInformation/utils/ProductInformationUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { CASE_TYPES } from "../../../enums/caseTypes";
import StatusBadges from "../ProductInformation/components/StatusBadges/StatusBadges";
import {
  useRepairProductFieldUpdates,
  syncRepairProductValidation,
} from "./utils/repairProductInfoUtils";

const RepairProductInfo = ({
  send,
  isDisabled,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  shouldHighlight,
}) => {
  const savedData = machineState?.context?.formData?.repairProductInfo || {};

  const [formValues, setFormValues] = useState({
    serialNumber: "",
    partNumber: "",
    ...savedData,
  });

  const [disabledFields, setDisabledFields] = useState({
    partNumber: !savedData?.serialNumber,
  });
  const [showDetailsAndWarranty, setShowDetailsAndWarranty] = useState(
    !!savedData?.partNumber && !!savedData?.productName
  );
  const [isServicePartFlow, setIsServicePartFlow] = useState(
    Boolean(savedData?.isNewDefectiveServicePart)
  );
  const [serialSearchCounter, setSerialSearchCounter] = useState(0);
  const serialTypeahead = useInventorySerialTypeahead();
  const { errorMessage: serialSuggestionError, clearSuggestions: clearSerialSuggestions } =
    serialTypeahead;
  const draftHydrationInProgressRef = useRef(false);
  const lastHydratedDraftKeyRef = useRef("");

  const formData = useMemo(
    () => machineState?.context?.formData || {},
    [machineState?.context?.formData]
  );
  const isCaseData = Boolean(formData?.isCaseData);

  const fieldsWithBehaviors = useMemo(
    () =>
      applyMatrixBehaviors(
        repairProductInfoGridFields,
        formValues,
        formData,
        repairProductInfoConditionMatrix
      ),
    [formValues, formData]
  );

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "repairProductInfo",
    send,
    formValues,
    additionalData: { partNumberOptions: [] },
  });

  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers;
  const { setFieldError, setFieldInfo, clearFieldMessage } = validationHelpers;

  useEffect(() => {
    if (serialSuggestionError) {
      setFieldError("serialNumber", serialSuggestionError);
    }
  }, [serialSuggestionError, setFieldError]);

  const onSerialSuccess = useCallback(
    (options) => {
      clearFieldMessage("serialNumber");
      setDisabledFields((prev) => ({ ...prev, partNumber: false }));
      if (options.length === 1) {
        const autoValue = options[0].value;
        setFormValues((prev) => ({ ...prev, partNumber: autoValue }));
      }
    },
    [clearFieldMessage]
  );

  const onSerialError = useCallback(() => {
    setFieldError("serialNumber", "Failed to retrieve part numbers");
    setDisabledFields((prev) => ({ ...prev, partNumber: true }));
    setShowDetailsAndWarranty(false);
  }, [setFieldError]);

  const onSerialEmpty = useCallback(
    (serialNumber) => {
      setFieldError("serialNumber", `No part numbers found for "${serialNumber}"`);
      setDisabledFields((prev) => ({ ...prev, partNumber: true }));
      setShowDetailsAndWarranty(false);
    },
    [setFieldError]
  );

  const onPartSuccess = useCallback(
    (data, partNumber, meta = {}) => {
      if (meta.isServicePart) {
        const normalized = normalizeServicePartApiData(data, partNumber);
        const gridData = mapServicePartDataToGridFormat(normalized);
        setIsServicePartFlow(true);
        setFormValues((prev) => ({
          ...prev,
          ...normalized,
          ...gridData,
          isNewDefectiveServicePart: true,
        }));
      } else {
        const gridData = mapProductDataToGridFormat(data);
        const canonicalSerial = getProductDetailsSerialOverride(data);
        setIsServicePartFlow(false);
        setFormValues((prev) => ({
          ...prev,
          ...data,
          ...gridData,
          partNumber: data.partDetails?.partNumber || partNumber,
          ...(canonicalSerial !== null ? { serialNumber: canonicalSerial } : {}),
          isNewDefectiveServicePart: false,
        }));
      }
      clearFieldMessage("partNumber");
      setShowDetailsAndWarranty(true);
    },
    [clearFieldMessage]
  );

  const onPartError = useCallback(
    (err, partNumber) => {
      setShowDetailsAndWarranty(false);
      const msg =
        err.statusCode === 400 && err.message
          ? err.message
          : err.message?.includes("not found")
            ? `No part numbers or service parts found for "${partNumber}"`
            : "Failed to retrieve product details. Please try again.";
      setFieldError("partNumber", msg);
    },
    [setFieldError]
  );

  const {
    loadingStates,
    partNumberOptions,
    setPartNumberOptions,
    handleSerialSearch,
    handlePartSearch,
  } = useSerialPartLookup({
    caseType: CASE_TYPES.REPAIR_ASSISTANCE,
    enableServicePartFallback: true,
    callbacks: { onSerialSuccess, onSerialError, onSerialEmpty, onPartSuccess, onPartError },
  });
  const handleSerialSearchRef = useRef(handleSerialSearch);
  const handlePartSearchRef = useRef(handlePartSearch);
  const markSectionAsLoadedRef = useRef(markSectionAsLoaded);

  handleSerialSearchRef.current = handleSerialSearch;
  handlePartSearchRef.current = handlePartSearch;
  markSectionAsLoadedRef.current = markSectionAsLoaded;

  const handleSerialNumberSearch = useCallback(
    async (serialOverride) => {
      const serialNumber = String(serialOverride ?? formValues.serialNumber ?? "").trim();
      clearSerialSuggestions();
      if (!serialNumber) {
        setFieldError("serialNumber", "Please enter a serial number");
        return;
      }
      clearFieldMessage("serialNumber");
      setSerialSearchCounter((prev) => prev + 1);
      setIsServicePartFlow(false);
      setFormValues((prev) => ({
        ...prev,
        serialNumber,
        partNumber: "",
        isNewDefectiveServicePart: false,
      }));
      setShowDetailsAndWarranty(false);

      const options = await handleSerialSearch(serialNumber);
      if (options && options.length === 1) {
        const autoValue = options[0].value;
        setFormValues((prev) => ({ ...prev, partNumber: autoValue }));
        await handlePartSearch(serialNumber, autoValue);
      }
    },
    [
      clearFieldMessage,
      formValues.serialNumber,
      handlePartSearch,
      handleSerialSearch,
      clearSerialSuggestions,
      setFieldError,
    ]
  );

  const handlePartNumberSearch = useCallback(
    async (e) => {
      const autoSelectedPartNumber = e?.detail?.value;
      const partNumber = String(autoSelectedPartNumber || formValues.partNumber || "").trim();
      const serialNumber = String(formValues.serialNumber || "").trim();
      if (!partNumber) {
        setFieldError("partNumber", "Please select a valid part number");
        return;
      }
      setIsServicePartFlow(false);
      setFormValues((prev) => ({
        ...prev,
        serialNumber,
        partNumber,
        isNewDefectiveServicePart: false,
      }));
      setShowDetailsAndWarranty(false);
      clearFieldMessage("partNumber");
      await handlePartSearch(serialNumber, partNumber);
    },
    [
      clearFieldMessage,
      formValues.partNumber,
      formValues.serialNumber,
      handlePartSearch,
      setFieldError,
    ]
  );

  const handleInputChange = useCallback(
    (event) => {
      const name = event?.target?.name;
      const value =
        name === "serialNumber" ? readAutocompleteTypedValue(event) : event?.target?.value;
      if (name === "serialNumber") {
        if (
          !beginSerialTypeaheadEdit(serialTypeahead, value, {
            setFieldInfo,
            fieldId: "serialNumber",
          })
        ) {
          return;
        }
        setIsServicePartFlow(false);
        setFormValues((prev) => ({
          ...prev,
          serialNumber: value,
          partNumber: "",
          isNewDefectiveServicePart: false,
        }));
        setPartNumberOptions([]);
        setDisabledFields((prev) => ({ ...prev, partNumber: true }));
        setShowDetailsAndWarranty(false);
        clearSerialMessageWhenEmpty(clearFieldMessage, "serialNumber", value);
        clearFieldMessage("partNumber");
      } else if (name === "partNumber") {
        setIsServicePartFlow(false);
        setFormValues((prev) => ({
          ...prev,
          partNumber: value,
          isNewDefectiveServicePart: false,
        }));
        setShowDetailsAndWarranty(false);
        clearFieldMessage("partNumber");
        if (value.trim().length > 0 && !formValues.serialNumber?.trim()) {
          setFieldInfo("partNumber", "Press 'Enter' to search");
        }
      }
    },
    [
      clearFieldMessage,
      formValues.serialNumber,
      serialTypeahead,
      setFieldInfo,
      setPartNumberOptions,
    ]
  );

  const fieldUpdates = useRepairProductFieldUpdates(
    {
      partNumberOptions,
      formValues,
      showDetailsAndWarranty,
      isServicePartFlow,
      disabledFields,
      loadingStates,
      handleInputChange,
      handleSerialNumberSearch,
      handlePartNumberSearch,
      serialTypeahead,
    },
    [
      partNumberOptions,
      formValues,
      showDetailsAndWarranty,
      isServicePartFlow,
      disabledFields,
      loadingStates,
      handleInputChange,
      handleSerialNumberSearch,
      handlePartNumberSearch,
      serialTypeahead,
    ]
  );

  const fieldsWithHandlers = useMemo(() => {
    return updateFieldsById(fieldsWithBehaviors, fieldUpdates);
  }, [fieldsWithBehaviors, fieldUpdates]);

  const fieldMessagesRef = useRef(fieldMessages);
  fieldMessagesRef.current = fieldMessages;
  const lastValidationRef = useRef({
    serialNumber: null,
    partNumber: null,
  });
  const validationConditionRef = useRef({
    serialNumber: null,
    partNumber: null,
  });

  // Validation sync — reads fieldMessages via ref to avoid circular deps
  useEffect(() => {
    const serialized = formValues.serialNumber?.trim().length > 0;
    const validations = [
      {
        field: "serialNumber",
        condition: serialized,
      },
      {
        field: "partNumber",
        condition:
          formValues.partNumber?.trim().length > 0 &&
          (!serialized || partNumberMatchesOption(partNumberOptions, formValues.partNumber)) &&
          showDetailsAndWarranty &&
          !loadingStates.partNumber,
      },
    ];

    syncRepairProductValidation({
      validations,
      fieldMessagesRef,
      validationConditionRef,
      lastValidationRef,
      setFieldMessage,
      setFieldValid,
      setFieldInvalid,
      requiredFieldIds,
      isDisabled,
      shouldHighlight,
    });
  }, [
    formValues,
    showDetailsAndWarranty,
    shouldHighlight,
    loadingStates,
    partNumberOptions,
    requiredFieldIds,
    isDisabled,
    setFieldMessage,
    setFieldValid,
    setFieldInvalid,
  ]);

  useEffect(() => {
    send({ type: "UPDATE", section: "repairProductInfo", data: formValues });
  }, [formValues, send]);

  // Draft loading
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.repairProductInfo
    ) {
      draftHydrationInProgressRef.current = false;
      return;
    }
    if (draftHydrationInProgressRef.current) return;

    const draftKey = `${draftData?.draftId || ""}|${draftData?.updatedAt || ""}|${draftData?.serialNumber || ""}|${draftData?.partNumber || ""}`;
    if (lastHydratedDraftKeyRef.current === draftKey) {
      return;
    }
    lastHydratedDraftKeyRef.current = draftKey;

    draftHydrationInProgressRef.current = true;
    let isCancelled = false;

    const hydrateDraftData = async () => {
      const serialNumber = (draftData.serialNumber || "").trim();
      const partNumber = (draftData.partNumber || "").trim();

      if (!serialNumber && !partNumber) {
        draftHydrationInProgressRef.current = false;
        markSectionAsLoadedRef.current("repairProductInfo");
        return;
      }

      setFormValues((prev) => ({
        ...prev,
        serialNumber,
        partNumber,
      }));

      if (serialNumber) {
        setDisabledFields((prev) => ({ ...prev, partNumber: false }));
        const options = await handleSerialSearchRef.current(serialNumber);
        if (isCancelled) return;

        const resolvedPartNumber = partNumber || (options?.length === 1 ? options[0].value : "");
        if (resolvedPartNumber) {
          setFormValues((prev) => ({ ...prev, partNumber: resolvedPartNumber }));
          await handlePartSearchRef.current(serialNumber, resolvedPartNumber);
        }
      } else if (partNumber) {
        await handlePartSearchRef.current("", partNumber);
      }

      if (!isCancelled) {
        draftHydrationInProgressRef.current = false;
        markSectionAsLoadedRef.current("repairProductInfo");
      }
    };

    hydrateDraftData().catch(() => {
      if (!isCancelled) {
        draftHydrationInProgressRef.current = false;
        markSectionAsLoadedRef.current("repairProductInfo");
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [isDraft, draftData, draftLoadingStatus?.done, draftLoadingStatus?.repairProductInfo]);

  // Grid setup
  const fieldsBySection = useMemo(() => {
    const grouped = {};
    fieldsWithHandlers.forEach((field) => {
      const section = field.section || "default";
      if (!grouped[section]) grouped[section] = [];
      grouped[section].push(field);
    });
    return grouped;
  }, [fieldsWithHandlers]);

  const {
    rows: searchRows,
    getGridRowClassName: getSearchRowClass,
    getFieldClassName: getSearchFieldClass,
    columnLayoutStyle: searchLayout,
  } = useFormGrid({ fields: fieldsBySection.search || [], fieldsPerRow: 2 });

  const {
    rows: detailsRows,
    getGridRowClassName: getDetailsRowClass,
    getFieldClassName: getDetailsFieldClass,
    columnLayoutStyle: detailsLayout,
  } = useFormGrid({ fields: fieldsBySection.details || [], fieldsPerRow: 2 });

  const {
    rows: warrantyRows,
    getGridRowClassName: getWarrantyRowClass,
    getFieldClassName: getWarrantyFieldClass,
    columnLayoutStyle: warrantyLayout,
  } = useFormGrid({ fields: fieldsBySection.warranty || [], fieldsPerRow: 2 });

  const renderFields = (fieldRows, getRowClass, getFieldClass, layout) => (
    <div className="repair-product-info-fields">
      {fieldRows.map((row, rowIndex) => {
        const visibleFields = filterVisibleFields(row.fields);
        if (visibleFields.length === 0) return null;
        return (
          <div
            key={`row-${rowIndex}`}
            className={getRowClass({
              extraGap: row.extraGap,
              customClass: "repair-product-info-grid",
            })}
            style={layout}
          >
            {visibleFields.map((field) => {
              const fieldKey = generateFieldKey(field, "partNumber", serialSearchCounter);
              return (
                <div
                  key={fieldKey}
                  className={getFieldClass({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "repair-product-info-field",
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
    <div className="repair-product-info-container">
      {fieldsBySection.search && fieldsBySection.search.length > 0 && (
        <div className="repair-product-info-section-search">
          <FormSectionHeader
            number="1"
            name="Basic Information"
            description={repairProductInfoSections.search.title}
          />
          <div className="repair-product-info-search-card">
            {renderFields(searchRows, getSearchRowClass, getSearchFieldClass, searchLayout)}
          </div>
        </div>
      )}

      {showDetailsAndWarranty && (
        <div className="repair-product-info-combined-card">
          {fieldsBySection.details && fieldsBySection.details.length > 0 && (
            <div className="repair-product-info-subsection">
              <div className="repair-product-info-subsection-header">
                <ModusWcTypography
                  customClass="repair-product-info-subsection-title"
                  size="2xl"
                  weight="normal"
                >
                  {repairProductInfoSections.details.title}
                </ModusWcTypography>
                {formValues.serialNumber?.trim().length > 0 && (
                  <StatusBadges formValues={formValues} isCaseData={isCaseData} />
                )}
              </div>
              {renderFields(detailsRows, getDetailsRowClass, getDetailsFieldClass, detailsLayout)}
            </div>
          )}

          {!isServicePartFlow &&
            formValues.serialNumber?.trim().length > 0 &&
            fieldsBySection.warranty &&
            fieldsBySection.warranty.length > 0 && (
              <div className="repair-product-info-subsection">
                <div className="repair-product-info-subsection-header">
                  <ModusWcTypography
                    customClass="repair-product-info-subsection-title"
                    size="2xl"
                    weight="normal"
                  >
                    {repairProductInfoSections.warranty.title}
                  </ModusWcTypography>
                </div>
                {renderFields(
                  warrantyRows,
                  getWarrantyRowClass,
                  getWarrantyFieldClass,
                  warrantyLayout
                )}
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default RepairProductInfo;
