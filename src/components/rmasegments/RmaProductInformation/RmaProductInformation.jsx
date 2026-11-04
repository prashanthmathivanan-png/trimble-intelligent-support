import "./RmaProductInformation.css";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  applyMatrixBehaviors,
  generateFieldKey,
} from "../../../utils/FieldUtils/fieldUtils";
import {
  rmaProductInformationGridFields,
  rmaProductInformationSections,
} from "./data/RmaProductInformationGridFields";
import { rmaProductInformationConditionMatrix } from "./conditions/RmaProductInformationConditions";
import { useRmaProductInformationForm } from "./utils/RmaProductInformationUtils";
import { useInventorySerialTypeahead } from "../../ticketsegments/shared/productLookup/serialTypeaheadField";
import { partNumberMatchesOption } from "../../ticketsegments/ProductInformation/utils/ProductInformationUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import { ModusWcTypography, ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import StatusBadges from "../../ticketsegments/ProductInformation/components/StatusBadges/StatusBadges";
import BlockedProductModal from "../../ticketsegments/ProductInformation/components/BlockedProductModal/BlockedProductModal.jsx";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import ConfirmationModal from "../../common/ConfirmationModal/ConfirmationModal";

const RmaProductInformation = ({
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
  const savedData = machineState?.context?.formData?.rmaProductInformation || {};
  const isCaseData = machineState?.context?.formData?.isCaseData || false;

  // Set up component state
  const [formValues, setFormValues] = useState(() => {
    const restored = {
      serialNumber: "",
      partNumber: "",
      salesOrderNumber: "",
      lastConfirmedDateReceived:
        savedData?.dateReceived &&
        (savedData?.dateReceivedApiCompleted || savedData?.warrantyEvaluated)
          ? savedData.dateReceived
          : "",
      ...savedData,
    };

    return {
      ...restored,
      serialized: String(restored.serialNumber || "").trim().length > 0,
    };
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
  const serialTypeahead = useInventorySerialTypeahead();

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

  const gridFields = externalGridFields || rmaProductInformationGridFields;
  const conditionMatrix = externalConditionMatrix || rmaProductInformationConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );

  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "rmaProductInformation",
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
  } = validationHelpers;

  useEffect(() => {
    if (serialTypeahead.errorMessage) {
      setFieldError("serialNumber", serialTypeahead.errorMessage);
    }
  }, [serialTypeahead.errorMessage, setFieldError]);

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
      // Loading/showDetails toggles re-run this effect and previously wiped those messages.
      if (hasTextError || hasInfoMessage) {
        setFieldInvalid(field);
        return;
      }

      if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
        setFieldMessage(field, "", "error");
      } else if (!isExpiredDateReceivedField) {
        setFieldMessage(field, "", null);
      }
      setFieldInvalid(field);
    });

    send({
      type: "UPDATE",
      section: "rmaProductInformation",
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
    serialTypeahead,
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
  };

  const { handlers, fields: fieldsWithHandlers } = useRmaProductInformationForm(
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
    if (!isDraft || !draftData || draftLoadingStatus?.rmaProductInformation) {
      return;
    }

    const { serialNumber, partNumber, salesOrderNumber } = draftData;

    if (!serialNumber && !partNumber) {
      return;
    }

    const loadDraftDataNotSerialized = async () => {
      if (!partNumber) {
        return;
      }

      const lookupKey = `|${partNumber}`;

      if (draftPartLookupDoneRef.current === lookupKey) {
        markSectionAsLoaded("rmaProductInformation");
        return;
      }

      if (draftPartLookupInFlightRef.current === lookupKey) {
        return;
      }

      draftPartLookupInFlightRef.current = lookupKey;
      // Assert non-serialized state and restore the sales order before lookup so
      // the not-serialized condition rules and grid render correctly.
      setFormValues((prev) => ({
        ...prev,
        serialized: false,
        partNumber: partNumber,
        salesOrderNumber: salesOrderNumber || prev.salesOrderNumber || "",
      }));

      try {
        await handlers.handlePartNumberBlur({ detail: { value: partNumber } });

        // Re-assert the sales order after lookup in case Product Details cleared it.
        if (salesOrderNumber) {
          setFormValues((prev) => ({
            ...prev,
            salesOrderNumber: salesOrderNumber || "",
          }));
        }

        draftPartLookupDoneRef.current = lookupKey;
        // Mark loaded regardless of machine validity so downstream RMA sections
        // (case type, problem, requestor) can hydrate from the saved draft.
        markSectionAsLoaded("rmaProductInformation");
        if (!salesOrderNumber) {
          markSectionAsLoaded("done");
        }
      } finally {
        if (draftPartLookupInFlightRef.current === lookupKey) {
          draftPartLookupInFlightRef.current = "";
        }
      }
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
          if (machineState?.context?.sectionStatus?.rmaProductInformation?.isValid) {
            markSectionAsLoaded("rmaProductInformation");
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

        if (machineState?.context?.sectionStatus?.rmaProductInformation?.isValid) {
          markSectionAsLoaded("rmaProductInformation");
        }
      } else if (partNumberOptions.length > 1 && normalizedDraftPartNumber && !matchedOption) {
        // The saved part is not among the current valid options; prompt re-selection.
        setFieldMessage(
          "partNumber",
          `Saved part "${normalizedDraftPartNumber}" is no longer available. Please select a valid part number.`,
          "error"
        );
        setFieldInvalid("partNumber");
        markSectionAsLoaded("rmaProductInformation");
        markSectionAsLoaded("done");
      } else if (partNumberOptions.length === 1 && showDetailsAndWarranty) {
        markSectionAsLoaded("rmaProductInformation");
      } else if (partNumberOptions.length > 1) {
        markSectionAsLoaded("rmaProductInformation");
        markSectionAsLoaded("done");
      }

      if (machineState?.context?.sectionStatus?.rmaProductInformation?.isValid) {
        markSectionAsLoaded("rmaProductInformation");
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
    machineState?.context?.sectionStatus?.rmaProductInformation?.isValid,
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
      <div className="rma-product-information-fields">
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
                customClass: "rma-product-info-grid",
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
                      customClass: "rma-product-info-field",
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
    <div className="rma-product-information-container">
      {fieldsBySection.search && fieldsBySection.search.length > 0 && (
        <div className="rma-product-information-section-search">
          <FormSectionHeader
            number="1"
            name="Basic Information"
            description={
              savedData?.customProductInformationTitle ?? rmaProductInformationSections.search.title
            }
          />
          <div className="rma-product-information-search-card">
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
          <div className="rma-product-information-section-sales-order">
            <div className="rma-product-information-search-card">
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
        <div className="rma-product-information-expired-warranty-section">
          <div className="rma-product-information-expired-alert" role="alert" aria-live="polite">
            <ModusWcIcon
              name="alert"
              size="sm"
              variant="outlined"
              customClass="rma-product-information-expired-alert-icon"
            />
            <div className="rma-product-information-expired-alert-content">
              <div className="rma-product-information-expired-alert-header">
                <strong>{`Warranty Expired on ${formValues.formattedExpiryDate || ""}`}</strong>
              </div>
              <div className="rma-product-information-expired-alert-body">
                Our policy allows a 60-day grace period to submit claims for repairs that were
                completed before the expiration date.
              </div>
            </div>
          </div>

          <div className="rma-product-information-date-received-card">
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
        <div className="rma-product-information-combined-card">
          {fieldsBySection.details && fieldsBySection.details.length > 0 && (
            <div className="rma-product-information-subsection">
              <div className="rma-product-information-subsection-header">
                <ModusWcTypography
                  customClass="rma-product-information-subsection-title"
                  size="2xl"
                  weight="normal"
                >
                  {rmaProductInformationSections.details.title}
                </ModusWcTypography>
                {rmaProductInformationSections.details.showStatusBadges && serialized && (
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
            <div className="rma-product-information-subsection">
              <div className="rma-product-information-subsection-header">
                <ModusWcTypography
                  customClass="rma-product-information-subsection-title"
                  size="2xl"
                  weight="normal"
                >
                  {rmaProductInformationSections.warranty.title}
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

export default RmaProductInformation;
