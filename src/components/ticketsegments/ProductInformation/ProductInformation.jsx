import "./ProductInformation.css";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  applyMatrixBehaviors,
  generateFieldKey,
} from "../../../utils/FieldUtils/fieldUtils";
import { FIELDS_PER_ROW } from "../../../utils/FormUtils/constants/constants.js";
import {
  productInformationGridFields,
  productInformationSections,
} from "./data/ProductInformationGridFields";
import { productInformationConditionMatrix } from "./conditions/ProductInformationConditions";
import {
  useProductInformationForm,
  partNumberMatchesOption,
} from "./utils/ProductInformationUtils";
import { useProductAutocomplete } from "../shared/productLookup/useProductAutocomplete";
import { getSerialAutocomplete } from "../../../services/ProductManagementServices/productAutocompleteService";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import { ModusWcTypography, ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import StatusBadges from "./components/StatusBadges/StatusBadges";
import BlockedProductModal from "./components/BlockedProductModal/BlockedProductModal.jsx";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import ConfirmationModal from "../../common/ConfirmationModal/ConfirmationModal";

const ProductInformation = ({
  send,
  isDisabled,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  gridFields: externalGridFields,
  conditionMatrix: externalConditionMatrix,
  markSectionAsLoaded,
  shouldHighlight,
  caseType,
}) => {
  // Initialize form values from machine state if available
  const savedData = machineState?.context?.formData?.productInformation || {};
  const isCaseData = machineState?.context?.formData?.isCaseData || false;

  // Set up component state
  const [formValues, setFormValues] = useState({
    serialNumber: "",
    partNumber: "",
    salesOrderNumber: "",
    lastConfirmedDateReceived:
      savedData?.dateReceived &&
      (savedData?.dateReceivedApiCompleted || savedData?.warrantyEvaluated)
        ? savedData.dateReceived
        : "",
    ...savedData, // Restore saved data
  });
  // Initialize disabled fields based on saved data
  const initialDisabledFields = {
    partNumber: !savedData?.serialNumber,
  };

  const [disabledFields, setDisabledFields] = useState(initialDisabledFields);
  const [serialized, setSerialized] = useState(false);
  const [partNumberOptions, setPartNumberOptions] = useState(savedData?.partNumberOptions || []);
  const [loadingStates, setLoadingStates] = useState({
    serialNumber: false,
    partNumber: false,
  });
  const [serialSearchCounter, setSerialSearchCounter] = useState(0);
  const [serialCommitted, setSerialCommitted] = useState(
    () =>
      Boolean(String(savedData?.serialNumber || "").trim()) &&
      Array.isArray(savedData?.partNumberOptions) &&
      savedData.partNumberOptions.length > 0
  );
  const serialEnterLockRef = useRef(false);
  const partEnterLockRef = useRef(false);
  const serialAutocomplete = useProductAutocomplete({ search: getSerialAutocomplete });

  // Track visibility of details and warranty sections
  const [showDetailsAndWarranty, setShowDetailsAndWarranty] = useState(!!savedData?.partNumber);

  const [blockedProductModal, setBlockedProductModal] = useState({
    open: false,
    status: "",
  });

  const [dateReceivedUpdateModal, setDateReceivedUpdateModal] = useState({
    open: false,
    pendingDate: "",
    previousDate: "",
    onConfirm: null,
    onCancel: null,
  });

  const draftPartLookupInFlightRef = useRef("");
  const draftPartLookupDoneRef = useRef("");
  const draftPartLookupRetryCountRef = useRef({});
  const [draftPartLookupRetryTick, setDraftPartLookupRetryTick] = useState(0);

  const formData = machineState?.context?.formData || {};

  // Keep details hidden for expired warranties until Date Received is entered
  // and the Date Received warranty API call has completed (success or error).
  const shouldGateExpiredWarrantyFlow =
    showDetailsAndWarranty &&
    formValues.hasExpiredWarranty &&
    (!formValues.dateReceived ||
      !formValues.dateReceivedApiCompleted ||
      loadingStates.dateReceived);

  const gridFields = externalGridFields || productInformationGridFields;
  const conditionMatrix = externalConditionMatrix || productInformationConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );

  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "productInformation",
    send,
    formValues,
    additionalData: {
      partNumberOptions: partNumberOptions,
    },
  });

  const {
    fieldMessages,
    setFieldValid,
    setFieldInvalid,
    setFieldMessage,
    resetValidation,
    requiredFieldIds,
    setFieldError,
    retainHandlerFieldMessage,
  } = validationHelpers;

  useEffect(() => {
    if (serialAutocomplete.errorMessage) {
      setFieldError("serialNumber", serialAutocomplete.errorMessage);
    }
  }, [serialAutocomplete.errorMessage]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setSerialized(formValues.serialNumber?.trim().length > 0);
    setFormValues((prev) => ({
      ...prev,
      serialized: formValues.serialNumber?.trim().length > 0,
    }));
  }, [formValues.serialNumber, showDetailsAndWarranty]);

  // Field validations
  useEffect(() => {
    const validations = [
      {
        field: "partNumber",
        condition:
          formValues.partNumber.trim().length > 0 &&
          (!serialized || partNumberMatchesOption(partNumberOptions, formValues.partNumber)) &&
          showDetailsAndWarranty &&
          loadingStates.partNumber === false,
      },
      {
        field: "salesOrderNumber",
        condition: formValues.salesOrderNumber.trim().length > 0,
      },
    ];

    if (formValues.hasExpiredWarranty) {
      validations.push({
        field: "dateReceived",
        // For expired warranty flow, keep downstream sections disabled until
        // Date Received API evaluation completes (success or error).
        condition: !!formValues.dateReceived && !!formValues.dateReceivedApiCompleted,
      });
    }

    validations.forEach(({ field, condition }) => {
      const isExpiredDateReceivedField = formValues.hasExpiredWarranty && field === "dateReceived";
      const currentMessage = fieldMessages[field];
      const hasTextError = currentMessage?.type === "error" && Boolean(currentMessage?.text);
      const hasInfoMessage = currentMessage?.type === "info" && Boolean(currentMessage?.text);

      if (condition) {
        if (isExpiredDateReceivedField) {
          const dateMessage = formValues.dateReceivedValidationMessage || "";
          const dateMessageType = dateMessage ? formValues.dateReceivedValidationStatus : null;
          setFieldMessage(field, dateMessage, dateMessageType);
        } else if (hasInfoMessage) {
          setFieldMessage(field, currentMessage.text, "info");
        } else {
          // Clear stale handler/API errors once the field becomes valid.
          setFieldMessage(field, "", null);
        }
        setFieldValid(field);
        return;
      }

      // Keep handler error text visible while the field remains invalid.
      // Loading toggles re-run this effect; decide from the latest message so a
      // stale pass cannot wipe a validation error that was just written.
      if (hasTextError || hasInfoMessage) {
        setFieldInvalid(field);
        return;
      }

      if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
        retainHandlerFieldMessage(field, { highlightEmptyError: true });
      } else if (!isExpiredDateReceivedField) {
        retainHandlerFieldMessage(field);
      }
      setFieldInvalid(field);
    });

    send({
      type: "UPDATE",
      section: "productInformation",
      data: formValues,
    });
  }, [formValues, showDetailsAndWarranty, shouldHighlight, loadingStates]);

  // Create state objects for the hook
  const componentState = {
    formValues,
    partNumberOptions,
    disabledFields,
    loadingStates,
    serialized,
    showDetailsAndWarranty,
    caseType,
    serialCommitted,
    serialTypeahead: {
      items: serialAutocomplete.items,
      status: serialAutocomplete.status,
      errorMessage: serialAutocomplete.errorMessage,
      searchSuggestions: serialAutocomplete.searchSuggestions,
      clearSuggestions: serialAutocomplete.clearSuggestions,
      enterLockRef: serialEnterLockRef,
    },
    partEnterLockRef,
  };

  const stateSetters = {
    setFormValues,
    setPartNumberOptions,
    setDisabledFields,
    setLoadingStates,
    setShowDetailsAndWarranty,
    setBlockedProductModal,
    setDateReceivedUpdateModal,
    setSerialSearchCounter,
    setSerialCommitted,
    clearSerialSuggestions: serialAutocomplete.clearSuggestions,
  };

  const { handlers, fields: fieldsWithHandlers } = useProductInformationForm(
    componentState,
    stateSetters,
    machineState,
    send,
    fieldsWithBehaviors,
    validationHelpers
  );

  // For expired-warranty drafts, re-evaluate draftDateReceived once product data loads.
  useEffect(() => {
    if (!isDraft || !formValues.hasExpiredWarranty || formValues.warrantyEvaluated) return;
    const dateToEvaluate = draftData?.draftDateReceived;
    if (dateToEvaluate) {
      handlers.handleDateReceivedChange(dateToEvaluate, {
        preserveDownstream: true,
      });
    }
  }, [formValues.hasExpiredWarranty]); // eslint-disable-line react-hooks/exhaustive-deps

  // Draft loading
  useEffect(() => {
    if (!isDraft || !draftData || draftLoadingStatus?.productInformation) {
      return;
    }

    const { serialNumber, partNumber, salesOrderNumber, isNewDefectiveServicePart } = draftData;

    if (!serialNumber && !partNumber) {
      return;
    }

    const loadDraftDataNotSerialized = async () => {
      if (!partNumber) return;

      setFormValues((prev) => {
        return {
          ...prev,
          partNumber,
          salesOrderNumber: salesOrderNumber || prev.salesOrderNumber || "",
        };
      });

      if (isNewDefectiveServicePart) {
        setLoadingStates((prev) => ({ ...prev, partNumber: true }));
        try {
          await handlers.handleServicePartFallback(partNumber, {
            partNumber,
            isNewDefectiveServicePart,
          });
        } catch (error) {
          setShowDetailsAndWarranty(false);
          const errorMessage =
            error.statusCode === 400 && error.message
              ? error.message
              : "Failed to retrieve service part details. Please try again.";
          setFieldMessage("partNumber", errorMessage, "error");
          setFieldInvalid("partNumber");
        } finally {
          setLoadingStates((prev) => ({ ...prev, partNumber: false }));
        }
      } else {
        await handlers.handlePartNumberBlur({ detail: { value: partNumber } });
      }

      // Apply SO after part lookup so processProductDetails cannot wipe it.
      if (salesOrderNumber) {
        setFormValues((prev) => ({ ...prev, salesOrderNumber }));
      } else {
        markSectionAsLoaded("productInformation");
        markSectionAsLoaded("done");
        return;
      }

      // Always mark loaded — machine validity can still be stale this tick.
      markSectionAsLoaded("productInformation");
    };

    const loadDraftData = async () => {
      if (partNumberOptions.length === 0) {
        await handlers.handleSerialNumberBlur();
        return;
      }

      const normalizedDraftPartNumber = (partNumber || "").trim();
      const matchedOption = partNumberOptions.find(
        (option) =>
          (option?.value || "").trim().toLowerCase() === normalizedDraftPartNumber.toLowerCase()
      );
      // Only hydrate with a matched option; never auto-populate an unrecognized part.
      const partToHydrate = matchedOption?.value;
      const shouldHydrateFromDraftPart = partNumberOptions.length > 1 && Boolean(partToHydrate);

      if (shouldHydrateFromDraftPart) {
        const lookupKey = `${serialNumber || ""}|${partToHydrate}`;

        if (draftPartLookupDoneRef.current === lookupKey) {
          // Lookup already completed; ensure the section is marked as loaded.
          if (machineState?.context?.sectionStatus?.productInformation?.isValid) {
            markSectionAsLoaded("productInformation");
          }
          return;
        }

        if (draftPartLookupInFlightRef.current === lookupKey) {
          return;
        }

        draftPartLookupInFlightRef.current = lookupKey;
        setFormValues((prev) => ({ ...prev, partNumber: partToHydrate }));

        try {
          const lookupSucceeded = await handlers.handlePartNumberBlur({
            detail: { value: partToHydrate },
          });
          if (lookupSucceeded) {
            draftPartLookupDoneRef.current = lookupKey;
            delete draftPartLookupRetryCountRef.current[lookupKey];
          } else {
            const retryCount = draftPartLookupRetryCountRef.current[lookupKey] || 0;
            if (retryCount < 1) {
              draftPartLookupRetryCountRef.current[lookupKey] = retryCount + 1;
              setDraftPartLookupRetryTick((prev) => prev + 1);
            }
          }
        } finally {
          if (draftPartLookupInFlightRef.current === lookupKey) {
            draftPartLookupInFlightRef.current = "";
          }
        }

        if (machineState?.context?.sectionStatus?.productInformation?.isValid) {
          markSectionAsLoaded("productInformation");
        }
      } else if (partNumberOptions.length > 1 && normalizedDraftPartNumber && !matchedOption) {
        // The saved part is not among the current valid options; prompt re-selection.
        setFieldMessage(
          "partNumber",
          `Saved part "${normalizedDraftPartNumber}" is no longer available. Please select a valid part number.`,
          "error"
        );
        setFieldInvalid("partNumber");
        markSectionAsLoaded("productInformation");
        markSectionAsLoaded("done");
      } else if (partNumberOptions.length === 1 && showDetailsAndWarranty) {
        markSectionAsLoaded("productInformation");
      } else if (partNumberOptions.length > 1) {
        markSectionAsLoaded("productInformation");
        markSectionAsLoaded("done");
      }

      if (machineState?.context?.sectionStatus?.productInformation?.isValid) {
        markSectionAsLoaded("productInformation");
      }
    };

    if (serialNumber?.trim().length > 0) {
      loadDraftData();
    } else {
      loadDraftDataNotSerialized();
    }
  }, [
    isDraft,
    partNumberOptions.length,
    machineState?.context?.sectionStatus?.productInformation?.isValid,
    draftPartLookupRetryTick,
  ]);

  const handleBlockedModalClose = useCallback(() => {
    setBlockedProductModal({ open: false, status: "" });
    setFormValues((prev) => ({ ...prev, partNumber: "", serialNumber: "" }));
    setDisabledFields((prev) => ({ ...prev, partNumber: true }));
    setPartNumberOptions([]);
    setShowDetailsAndWarranty(false);
    setLoadingStates((prev) => ({
      ...prev,
      partNumber: false,
      serialNumber: false,
    }));
    resetValidation();
  }, [resetValidation]);

  const handleDateReceivedModalCancel = useCallback(() => {
    dateReceivedUpdateModal.onCancel?.();
    setDateReceivedUpdateModal({
      open: false,
      pendingDate: "",
      previousDate: "",
      onConfirm: null,
      onCancel: null,
    });
  }, [dateReceivedUpdateModal]);

  const handleDateReceivedModalConfirm = useCallback(() => {
    dateReceivedUpdateModal.onConfirm?.();
    setDateReceivedUpdateModal({
      open: false,
      pendingDate: "",
      previousDate: "",
      onConfirm: null,
      onCancel: null,
    });
  }, [dateReceivedUpdateModal]);

  // Group fields by section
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

  // Prepare grid data for search section (2 columns)
  const {
    rows: searchFieldRows,
    getGridRowClassName: getSearchGridRowClassName,
    getFieldClassName: getSearchFieldClassName,
    columnLayoutStyle: searchColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.search || [],
    fieldsPerRow: 2,
  });

  // Prepare grid data for sales order section (1 column)
  const {
    rows: salesOrderFieldRows,
    getGridRowClassName: getSalesOrderGridRowClassName,
    getFieldClassName: getSalesOrderFieldClassName,
    columnLayoutStyle: salesOrderColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.salesOrder || [],
    fieldsPerRow: 1,
  });

  // Prepare grid data for expired warranty section (1 column)
  const {
    rows: expiredWarrantyFieldRows,
    getGridRowClassName: getExpiredWarrantyGridRowClassName,
    getFieldClassName: getExpiredWarrantyFieldClassName,
    columnLayoutStyle: expiredWarrantyColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.expiredWarranty || [],
    fieldsPerRow: 1,
  });

  // Prepare grid data for details section (2 columns)
  const {
    rows: detailsFieldRows,
    getGridRowClassName: getDetailsGridRowClassName,
    getFieldClassName: getDetailsFieldClassName,
    columnLayoutStyle: detailsColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.details || [],
    fieldsPerRow: 2,
  });

  // Prepare grid data for warranty section (2 columns)
  const {
    rows: warrantyFieldRows,
    getGridRowClassName: getWarrantyGridRowClassName,
    getFieldClassName: getWarrantyFieldClassName,
    columnLayoutStyle: warrantyColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.warranty || [],
    fieldsPerRow: 2,
  });

  // Render fields for a section using pre-computed grid data
  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName, columnLayoutStyle) => {
    return (
      <div className="product-information-fields">
        {fieldRows.map((row, rowIndex) => {
          const visibleFields = filterVisibleFields(row.fields);

          if (visibleFields.length === 0) {
            return null;
          }

          return (
            <div
              key={`row-${rowIndex}`}
              className={getGridRowClassName({
                extraGap: row.extraGap,
                customClass: "product-info-grid",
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
                      customClass: "product-info-field",
                    })}
                  >
                    {renderField({
                      field,
                      formValues,
                      isDisabled: isDisabled,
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
  };

  return (
    <div className="product-information-container">
      {fieldsBySection.search && fieldsBySection.search.length > 0 && (
        <div className="product-information-section-search">
          <FormSectionHeader
            number="1"
            name="Basic Information"
            description={
              savedData?.customProductInformationTitle ?? productInformationSections.search.title
            }
          />
          <div className="product-information-search-card">
            {renderFields(
              searchFieldRows,
              getSearchGridRowClassName,
              getSearchFieldClassName,
              searchColumnLayoutStyle
            )}
          </div>
        </div>
      )}

      {fieldsBySection.salesOrder &&
        fieldsBySection.salesOrder.length > 0 &&
        showDetailsAndWarranty &&
        !shouldGateExpiredWarrantyFlow &&
        !serialized && (
          <div className="product-information-section-sales-order">
            <div className="product-information-search-card">
              {renderFields(
                salesOrderFieldRows,
                getSalesOrderGridRowClassName,
                getSalesOrderFieldClassName,
                salesOrderColumnLayoutStyle
              )}
            </div>
          </div>
        )}

      {showDetailsAndWarranty && formValues.hasExpiredWarranty && (
        <div className="product-information-expired-warranty-section">
          <div className="product-information-expired-alert" role="alert" aria-live="polite">
            <ModusWcIcon
              name="alert"
              size="sm"
              variant="outlined"
              customClass="product-information-expired-alert-icon"
            />
            <div className="product-information-expired-alert-content">
              <div className="product-information-expired-alert-header">
                <strong>{`Warranty Expired on ${formValues.formattedExpiryDate || ""}`}</strong>
              </div>
              <div className="product-information-expired-alert-body">
                Our policy allows a 60-day grace period to submit claims for repairs that were
                completed before the expiration date.
              </div>
            </div>
          </div>

          <div className="product-information-date-received-card">
            {renderFields(
              expiredWarrantyFieldRows,
              getExpiredWarrantyGridRowClassName,
              getExpiredWarrantyFieldClassName,
              expiredWarrantyColumnLayoutStyle
            )}
          </div>
        </div>
      )}

      {showDetailsAndWarranty && !shouldGateExpiredWarrantyFlow && (
        <div className="product-information-combined-card">
          {fieldsBySection.details && fieldsBySection.details.length > 0 && (
            <div className="product-information-subsection">
              <div className="product-information-subsection-header">
                <ModusWcTypography
                  customClass="product-information-subsection-title"
                  size="2xl"
                  weight="normal"
                >
                  {productInformationSections.details.title}
                </ModusWcTypography>
                {productInformationSections.details.showStatusBadges && serialized && (
                  <StatusBadges
                    formValues={formValues}
                    isCaseData={isCaseData}
                    validationState={validationHelpers.validationState}
                  />
                )}
              </div>
              {renderFields(
                detailsFieldRows,
                getDetailsGridRowClassName,
                getDetailsFieldClassName,
                detailsColumnLayoutStyle
              )}
            </div>
          )}

          {fieldsBySection.warranty && fieldsBySection.warranty.length > 0 && serialized && (
            <div className="product-information-subsection">
              <div className="product-information-subsection-header">
                <ModusWcTypography
                  customClass="product-information-subsection-title"
                  size="2xl"
                  weight="normal"
                >
                  {productInformationSections.warranty.title}
                </ModusWcTypography>
              </div>
              {renderFields(
                warrantyFieldRows,
                getWarrantyGridRowClassName,
                getWarrantyFieldClassName,
                warrantyColumnLayoutStyle
              )}
            </div>
          )}
        </div>
      )}
      {/* Blocked product modal */}
      {blockedProductModal.open && (
        <BlockedProductModal
          isOpen={blockedProductModal.open}
          onClose={handleBlockedModalClose}
          status={blockedProductModal.status}
          message={blockedProductModal.message}
        />
      )}

      <ConfirmationModal
        isOpen={dateReceivedUpdateModal.open}
        onClose={handleDateReceivedModalCancel}
        onConfirm={handleDateReceivedModalConfirm}
        title="Update Date Received?"
        description={
          <>
            Changing this date will reset the form. The information you have already entered will be
            cleared.
            <br />
            <br />
            Do you wish to proceed?
          </>
        }
        confirmButtonText="Yes, let's update"
        cancelButtonText="Cancel"
        confirmButtonColor="primary"
      />
    </div>
  );
};

export default ProductInformation;
