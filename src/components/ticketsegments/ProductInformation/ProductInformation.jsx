import "./ProductInformation.css";
import { useState, useMemo, useEffect, useCallback } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  applyMatrixBehaviors,
} from "../../../utils/FieldUtils/fieldUtils";
import { FIELDS_PER_ROW } from "../../../utils/FormUtils/constants/constants.js";
import {
  productInformationGridFields,
  productInformationSections,
} from "./data/ProductInformationGridFields";
import { productInformationConditionMatrix } from "./conditions/ProductInformationConditions";
import { useProductInformationForm } from "./utils/ProductInformationUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import {
  ModusWcTypography,
  ModusWcModal,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import StatusBadges from "./components/StatusBadges/StatusBadges";
import BlockedProductModal from "./components/BlockedProductModal/BlockedProductModal.jsx";

const ProductInformation = ({
  send,
  isDisabled,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  showFieldErrors = false,
}) => {
  // Initialize form values from machine state if available
  const savedData = machineState?.context?.formData?.productInformation || {};
  const isCaseData = machineState?.context?.formData?.isCaseData || false;

  // Set up component state
  const [formValues, setFormValues] = useState({
    serialNumber: "",
    partNumber: "",
    salesOrderNumber: "",
    ...savedData, // Restore saved data
  });
  // Initialize disabled fields based on saved data
  const initialDisabledFields = {
    partNumber: !savedData?.serialNumber,
  };

  const [disabledFields, setDisabledFields] = useState(initialDisabledFields);
  const [serialized, setSerialized] = useState(false);
  const [partNumberOptions, setPartNumberOptions] = useState(
    savedData?.partNumberOptions || [],
  );
  const [loadingStates, setLoadingStates] = useState({
    serialNumber: false,
    partNumber: false,
  });

  // Track visibility of details and warranty sections
  const [showDetailsAndWarranty, setShowDetailsAndWarranty] = useState(
    !!savedData?.partNumber,
  );

  const [blockedProductModal, setBlockedProductModal] = useState({
    open: false,
    status: "",
  });

  const formData = machineState?.context?.formData || {};

  const fieldsWithBehaviors = useMemo(
    () =>
      applyMatrixBehaviors(
        productInformationGridFields,
        formValues,
        formData,
        productInformationConditionMatrix,
      ),
    [formValues, formData],
  );

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "productInformation",
    send,
    formValues,
    additionalData: {
      partNumberOptions: partNumberOptions,
    },
    showAllErrors: showFieldErrors,
  });

  const { setFieldValid, setFieldInvalid, resetValidation } = validationHelpers;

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
          (!serialized ||
            partNumberOptions.some(
              (option) => option.value === formValues.partNumber,
            )) &&
          showDetailsAndWarranty &&
          loadingStates.partNumber === false,
      },
      {
        field: "salesOrderNumber",
        condition: formValues.salesOrderNumber.trim().length > 0,
      },
    ];
    validations.forEach(({ field, condition }) => {
      condition ? setFieldValid(field) : setFieldInvalid(field);
    });

    send({
      type: "UPDATE",
      section: "productInformation",
      data: formValues,
    });
  }, [formValues, showDetailsAndWarranty]);

  // Create state objects for the hook
  const componentState = {
    formValues,
    partNumberOptions,
    disabledFields,
    loadingStates,
    serialized,
    showDetailsAndWarranty,
  };

  const stateSetters = {
    setFormValues,
    setPartNumberOptions,
    setDisabledFields,
    setLoadingStates,
    setShowDetailsAndWarranty,
    setBlockedProductModal,
  };

  const { handlers, fields: fieldsWithHandlers } = useProductInformationForm(
    componentState,
    stateSetters,
    machineState,
    send,
    fieldsWithBehaviors,
    validationHelpers,
  );

  // Draft loading
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.productInformation
    ) {
      return;
    }

    const {
      serialNumber,
      partNumber,
      salesOrderNumber,
      isNewDefectiveServicePart,
    } = draftData;

    if (!serialNumber && !partNumber) {
      return;
    }

    const loadDraftDataNotSerialized = async () => {
      if (!partNumber) {
        return;
      }

      setFormValues((prev) => ({ ...prev, partNumber: partNumber }));

      if (isNewDefectiveServicePart) {
        setLoadingStates((prev) => ({ ...prev, partNumber: true }));
        await handlers.handleServicePartFallback(partNumber, {
          partNumber: partNumber,
          isNewDefectiveServicePart: isNewDefectiveServicePart,
        });
        setLoadingStates((prev) => ({ ...prev, partNumber: false }));
      } else {
        await handlers.handlePartNumberBlur({ detail: { value: partNumber } });
      }

      if (!salesOrderNumber) {
        markSectionAsLoaded("productInformation");
        markSectionAsLoaded("done");
        return;
      }

      setFormValues((prev) => ({
        ...prev,
        salesOrderNumber: salesOrderNumber || "",
      }));

      if (machineState?.context?.sectionStatus?.productInformation?.isValid) {
        markSectionAsLoaded("productInformation");
      }
    };

    const loadDraftData = async () => {
      if (partNumberOptions.length === 0) {
        await handlers.handleSerialNumberBlur();
        return;
      }

      const hasValidPartNumber =
        partNumber &&
        partNumberOptions.length > 1 &&
        partNumberOptions.some((option) => option.value === partNumber);

      if (hasValidPartNumber) {
        setFormValues((prev) => ({ ...prev, partNumber }));
        await handlers.handlePartNumberBlur({ detail: { value: partNumber } });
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
  const renderFields = (
    fieldRows,
    getGridRowClassName,
    getFieldClassName,
    columnLayoutStyle,
  ) => {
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
              {visibleFields.map((field) => (
                <div
                  key={field.id}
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
                    fieldMessage: validationHelpers.fieldMessages[field.id],
                  })}
                </div>
              ))}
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
          <ModusWcTypography size="2xl" weight="light">
            {savedData?.customProductInformationTitle ??
              productInformationSections.search.title}
          </ModusWcTypography>
          <div className="product-information-search-card">
            {renderFields(
              searchFieldRows,
              getSearchGridRowClassName,
              getSearchFieldClassName,
              searchColumnLayoutStyle,
            )}
          </div>
        </div>
      )}

      {fieldsBySection.salesOrder &&
        fieldsBySection.salesOrder.length > 0 &&
        showDetailsAndWarranty &&
        !serialized && (
          <div className="product-information-section-sales-order">
            <div className="product-information-search-card">
              {renderFields(
                salesOrderFieldRows,
                getSalesOrderGridRowClassName,
                getSalesOrderFieldClassName,
                salesOrderColumnLayoutStyle,
              )}
            </div>
          </div>
        )}

      {showDetailsAndWarranty && (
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
                {productInformationSections.details.showStatusBadges &&
                  serialized && (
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
                detailsColumnLayoutStyle,
              )}
            </div>
          )}

          {fieldsBySection.warranty &&
            fieldsBySection.warranty.length > 0 &&
            serialized && (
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
                  warrantyColumnLayoutStyle,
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
        />
      )}
    </div>
  );
};

export default ProductInformation;
