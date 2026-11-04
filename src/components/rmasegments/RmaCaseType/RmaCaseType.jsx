import "./RmaCaseType.css";
import { useState, useMemo, useEffect, useRef } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import { rmaCaseTypeGridFields } from "./data/RmaCaseTypeGridFields";
import { rmaCaseTypeConditionMatrix } from "./conditions/RmaCaseTypeConditions";
import {
  useRmaCaseTypeForm,
  getClassificationLabel,
  getEligibilityLabel,
  getEligibilityDescription,
  applyResolvedClassification,
  isDoaConvertedDraft,
  isDoaWindowExpired,
  shouldSkipDoaResolution,
} from "./utils/RmaCaseTypeUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import FormSectionInfoCard from "../../common/FormSectionInfoCard/FormSectionInfoCard";
import { useNotifications } from "../../../providers/useNotifications";
import {
  CASE_TYPES,
  isRmaDefectivePartCaseType,
  isRmaMisshipmentCaseType,
  isRmaSalesReturnCaseType,
  isRmaUpgradeCaseType,
  normalizeRmaCaseTypeSelection,
} from "../../../enums/caseTypes";

const buildInitialFormValues = (savedData = {}, _productInformation = {}, _caseType = "") => {
  // Request must stay blank on first create. The shared `/rma-request` shell enters
  // as "RMA Repair", which would incorrectly pre-select Repair/Replace if used here.
  // Draft/view hydrate via `savedData` (and draft reopen reconciles separately).
  const selectedFromSaved = normalizeRmaCaseTypeSelection(
    savedData.selectedCaseType || savedData.resolvedCaseType || ""
  );

  return {
    selectedCaseType: selectedFromSaved || "",
    outOfBoxFailure:
      typeof savedData.outOfBoxFailure === "boolean" ? savedData.outOfBoxFailure : null,
    resolvedCaseType: normalizeRmaCaseTypeSelection(savedData.resolvedCaseType || ""),
    baseCaseType: savedData.baseCaseType || "",
    doaFlipped: savedData.doaFlipped || false,
    problemTypeOptions: savedData.problemTypeOptions || [],
    problemTypesLoaded: savedData.problemTypesLoaded === true,
  };
};

const getEntryCaseType = (entry) =>
  normalizeRmaCaseTypeSelection(typeof entry === "string" ? entry : entry?.caseType || "");

const RmaCaseType = ({
  send,
  isDisabled,
  machineState,
  shouldHighlight,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  onDoaReplacementExpired,
  caseType,
  gridFields: externalGridFields,
  conditionMatrix: externalConditionMatrix,
}) => {
  const productInformation = machineState?.context?.formData?.rmaProductInformation || {};
  const savedData = machineState?.context?.formData?.rmaCaseType || {};
  const { addToast } = useNotifications();

  const [formValues, setFormValues] = useState(() =>
    buildInitialFormValues(savedData, productInformation, caseType)
  );
  const isCaseData = Boolean(machineState?.context?.formData?.isCaseData);
  const caseTypeOptions = useMemo(() => {
    const options = [{ value: "", label: "" }];
    const availableCaseTypes = productInformation?.availableCaseTypes || [];
    const selectedCaseType = normalizeRmaCaseTypeSelection(
      formValues.selectedCaseType ||
        savedData.selectedCaseType ||
        savedData.resolvedCaseType ||
        productInformation?.resolvedCaseType ||
        ""
    );
    // Create/draft: options come only from Product Details eligibility.
    // Case view: API has no availableCaseTypes — include the mapped selection so
    // the read-only Request select can display Misshipment / Upgrade / Sales Return / Replacement.
    const hasSalesReturnOption =
      availableCaseTypes.some((entry) => getEntryCaseType(entry) === CASE_TYPES.RMA_SALES_RETURN) ||
      (isCaseData && isRmaSalesReturnCaseType(selectedCaseType));
    const hasMisshipmentOption =
      availableCaseTypes.some((entry) => isRmaMisshipmentCaseType(getEntryCaseType(entry))) ||
      (isCaseData && isRmaMisshipmentCaseType(selectedCaseType));
    const hasUpgradeOption =
      availableCaseTypes.some((entry) => getEntryCaseType(entry) === CASE_TYPES.RMA_UPGRADE) ||
      (isCaseData && isRmaUpgradeCaseType(selectedCaseType));

    const upgradeEligible =
      productInformation?.hasActiveTechAssurance ||
      productInformation?.techAssuranceEligible ||
      (isCaseData && isRmaUpgradeCaseType(selectedCaseType));

    // Repair/Replace maps to the product's Repair/Replacement classification so
    // Replacement products keep the skip-DOA path.
    const defectiveEntry = availableCaseTypes.find((entry) =>
      isRmaDefectivePartCaseType(getEntryCaseType(entry))
    );
    const defectiveCaseType =
      getEntryCaseType(defectiveEntry) ||
      (isCaseData && isRmaDefectivePartCaseType(selectedCaseType) ? selectedCaseType : "") ||
      CASE_TYPES.RMA_REPAIR;
    options.push({ value: defectiveCaseType, label: "Repair/Replace" });

    if (hasMisshipmentOption) {
      options.push({ value: CASE_TYPES.RMA_MISSHIPMENT, label: "Misshipment" });
    }

    if (hasUpgradeOption && upgradeEligible) {
      options.push({ value: CASE_TYPES.RMA_UPGRADE, label: "Tech Upgrade" });
    }

    if (hasSalesReturnOption) {
      options.push({ value: CASE_TYPES.RMA_SALES_RETURN, label: "Sales Return" });
    }

    return options;
  }, [
    isCaseData,
    productInformation?.availableCaseTypes,
    productInformation?.hasActiveTechAssurance,
    productInformation?.techAssuranceEligible,
    productInformation?.resolvedCaseType,
    formValues.selectedCaseType,
    savedData.selectedCaseType,
    savedData.resolvedCaseType,
  ]);

  const formData = machineState?.context?.formData || {};
  const gridFields = externalGridFields || rmaCaseTypeGridFields;
  const conditionMatrix = externalConditionMatrix || rmaCaseTypeConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );

  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "rmaCaseType",
    send,
    formValues,
  });

  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers;

  const {
    fields: fieldsWithHandlers,
    isResolving,
    resolveCaseType,
    applyMisshipmentSelection,
    applyUpgradeSelection,
    applySalesReturnSelection,
    invalidatePendingResolutions,
  } = useRmaCaseTypeForm(
    { formValues, machineState },
    { setFormValues },
    send,
    fieldsWithBehaviors,
    validationHelpers,
    { caseTypeOptions }
  );

  useEffect(() => {
    const isMisshipment = isRmaMisshipmentCaseType(formValues.selectedCaseType);
    const selectedCaseTypeValid =
      Boolean(formValues?.selectedCaseType?.trim()) &&
      (!isMisshipment || (formValues.problemTypesLoaded === true && !isResolving));

    const isDefectiveSelection = isRmaDefectivePartCaseType(formValues.selectedCaseType);
    const hasAnsweredOob =
      formValues.outOfBoxFailure === true || formValues.outOfBoxFailure === false;
    const doaReconciled =
      machineState?.context?.formData?.rmaProductInformation?.doaReconciled === true;

    const oobErrorMessage =
      !hasAnsweredOob && isDefectiveSelection
        ? "Please select an option"
        : !doaReconciled && !isResolving && isDefectiveSelection
          ? "Failed to determine eligibility. Please try again."
          : "";

    const validations = [
      {
        field: "selectedCaseType",
        condition: selectedCaseTypeValid,
        errorMessage: " ",
      },
      {
        field: "outOfBoxFailure",
        condition: !isDefectiveSelection || (hasAnsweredOob && doaReconciled && !isResolving),
        errorMessage: oobErrorMessage,
      },
    ];

    validations.forEach(({ field, condition, errorMessage }) => {
      if (condition) {
        setFieldMessage(field, "", null);
        setFieldValid(field);
      } else {
        const existing = fieldMessages[field];
        const hasSpecificError =
          existing?.type === "error" && Boolean(existing?.text) && existing.text !== errorMessage;

        if (
          errorMessage &&
          !hasSpecificError &&
          requiredFieldIds.includes(field) &&
          !isDisabled &&
          shouldHighlight
        ) {
          setFieldMessage(field, errorMessage, "error");
        }
        setFieldInvalid(field);
      }
    });

    if (machineState.context?.sectionStatus?.rmaCaseType?.isDisabled) return;
    send({ type: "UPDATE", section: "rmaCaseType", data: formValues });
  }, [formValues, shouldHighlight, isResolving]); // eslint-disable-line react-hooks/exhaustive-deps

  const wasCaseTypeDisabledRef = useRef(
    Boolean(machineState.context?.sectionStatus?.rmaCaseType?.isDisabled)
  );
  const draftReconcileStartedRef = useRef(false);

  useEffect(() => {
    const isSectionDisabled = Boolean(machineState.context?.sectionStatus?.rmaCaseType?.isDisabled);

    if (isSectionDisabled && wasCaseTypeDisabledRef.current === false) {
      const emptyValues = {
        ...buildInitialFormValues(),
        selectedCaseType: "",
        resolvedCaseType: "",
        baseCaseType: "",
        outOfBoxFailure: null,
        doaFlipped: false,
        problemTypeOptions: [],
        problemTypesLoaded: false,
      };
      setFormValues(emptyValues);

      invalidatePendingResolutions?.();
      send({ type: "UPDATE", section: "rmaCaseType", data: emptyValues });
      send({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: { resolvedCaseType: "", resolvedRequestReasons: [], doaReconciled: false },
      });
    }
    wasCaseTypeDisabledRef.current = isSectionDisabled;
  }, [machineState.context?.sectionStatus?.rmaCaseType?.isDisabled]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.rmaCaseType ||
      !draftLoadingStatus?.rmaProductInformation
    ) {
      return;
    }

    const persistedSelectedCaseType = normalizeRmaCaseTypeSelection(
      draftData.selectedCaseType || draftData.resolvedCaseType || ""
    );
    const persistedOutOfBoxFailure =
      typeof draftData.outOfBoxFailure === "boolean" ? draftData.outOfBoxFailure : null;
    const persistedResolvedCaseType = normalizeRmaCaseTypeSelection(
      draftData.resolvedCaseType || ""
    );
    const availableCaseTypes = productInformation.availableCaseTypes;
    const hasMisshipmentIntakeOption = (availableCaseTypes || []).some((entry) =>
      isRmaMisshipmentCaseType(getEntryCaseType(entry))
    );
    const hasUpgradeIntakeOption =
      (availableCaseTypes || []).some(
        (entry) => getEntryCaseType(entry) === CASE_TYPES.RMA_UPGRADE
      ) &&
      Boolean(
        productInformation?.hasActiveTechAssurance || productInformation?.techAssuranceEligible
      );
    const hasSalesReturnIntakeOption = (availableCaseTypes || []).some(
      (entry) => getEntryCaseType(entry) === CASE_TYPES.RMA_SALES_RETURN
    );
    const baseEntryFromAvailable = (availableCaseTypes || []).find((entry) =>
      isRmaDefectivePartCaseType(getEntryCaseType(entry))
    );
    const freshBaseCaseType =
      getEntryCaseType(baseEntryFromAvailable) ||
      productInformation.selectedCaseType ||
      productInformation.resolvedCaseType ||
      persistedResolvedCaseType;

    const applyUnsupportedIntakeFallback = () => {
      const fallbackValues = {
        selectedCaseType: CASE_TYPES.RMA_REPAIR,
        resolvedCaseType: "",
        baseCaseType: "",
        outOfBoxFailure: null,
        doaFlipped: false,
        problemTypeOptions: [],
        problemTypesLoaded: false,
      };
      setFormValues((prev) => ({ ...prev, ...fallbackValues }));
      send({ type: "UPDATE", section: "rmaCaseType", data: fallbackValues });
      send({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: { resolvedCaseType: "", resolvedRequestReasons: [], doaReconciled: false },
      });
      markSectionAsLoaded("rmaCaseType");
    };

    const reconcile = async () => {
      if (isRmaMisshipmentCaseType(persistedSelectedCaseType)) {
        if (!hasMisshipmentIntakeOption) {
          // Wait until Product Details options settle — falling back early marks the
          // section loaded and blocks retry when flags arrive later.
          if (!Array.isArray(availableCaseTypes)) {
            return;
          }
          applyUnsupportedIntakeFallback();
          return;
        }
        if (draftReconcileStartedRef.current) return;
        draftReconcileStartedRef.current = true;
        await applyMisshipmentSelection(CASE_TYPES.RMA_MISSHIPMENT, {
          preserveProblem: true,
          silent: true,
        });
        markSectionAsLoaded("rmaCaseType");
        return;
      }

      if (isRmaUpgradeCaseType(persistedSelectedCaseType)) {
        if (!hasUpgradeIntakeOption) {
          // Same settle rule as Misshipment: wait only until Product Details arrives.
          // If Upgrade is listed but ineligible, options will never gain it —
          // fall back and finish loading instead of hanging.
          if (!Array.isArray(availableCaseTypes)) {
            return;
          }
          applyUnsupportedIntakeFallback();
          return;
        }
        if (draftReconcileStartedRef.current) return;
        draftReconcileStartedRef.current = true;
        applyUpgradeSelection({
          preserveProblem: true,
          outOfBoxFailure: persistedOutOfBoxFailure,
        });
        markSectionAsLoaded("rmaCaseType");
        return;
      }

      if (isRmaSalesReturnCaseType(persistedSelectedCaseType)) {
        if (!hasSalesReturnIntakeOption) {
          if (!Array.isArray(availableCaseTypes)) {
            return;
          }
          applyUnsupportedIntakeFallback();
          return;
        }
        if (draftReconcileStartedRef.current) return;
        draftReconcileStartedRef.current = true;
        applySalesReturnSelection(CASE_TYPES.RMA_SALES_RETURN, {
          preserveProblem: true,
        });
        markSectionAsLoaded("rmaCaseType");
        return;
      }

      // Repair/Replacement classification and skip-DOA come from the settled
      // Product Details payload. Latch only after availableCaseTypes arrives so a
      // later Repair vs Replacement (or non-serialized) update can still apply.
      if (!Array.isArray(availableCaseTypes)) {
        return;
      }

      if (draftReconcileStartedRef.current) return;
      draftReconcileStartedRef.current = true;

      setFormValues((prev) => ({
        ...prev,
        selectedCaseType: freshBaseCaseType,
        outOfBoxFailure: persistedOutOfBoxFailure,
        baseCaseType: freshBaseCaseType,
        resolvedCaseType: persistedResolvedCaseType,
      }));

      if (persistedOutOfBoxFailure === null) {
        markSectionAsLoaded("rmaCaseType");
        return;
      }

      if (shouldSkipDoaResolution(freshBaseCaseType, productInformation)) {
        applyResolvedClassification(send, setFormValues, {
          resolvedCaseType: freshBaseCaseType,
          resolvedRequestReasons: productInformation.resolvedRequestReasons || [],
          doaFlipped: false,
        });
        markSectionAsLoaded("rmaCaseType");
        return;
      }

      const result = await resolveCaseType(persistedOutOfBoxFailure, freshBaseCaseType, {
        silent: true,
        persistedResolvedCaseType,
      });

      if (
        result &&
        isDoaConvertedDraft(freshBaseCaseType, persistedResolvedCaseType) &&
        isDoaWindowExpired(result.resolvedCaseType, persistedResolvedCaseType)
      ) {
        onDoaReplacementExpired?.(result);
      } else if (
        result &&
        persistedResolvedCaseType &&
        result.resolvedCaseType !== persistedResolvedCaseType
      ) {
        addToast(
          "info",
          `This product's eligibility has changed since you last saved this draft. It is now classified as ${getClassificationLabel(result.resolvedCaseType) || result.resolvedCaseType}.`
        );
      }

      markSectionAsLoaded("rmaCaseType");
    };

    reconcile();
  }, [
    isDraft,
    draftLoadingStatus?.rmaProductInformation,
    productInformation.availableCaseTypes,
    productInformation?.hasActiveTechAssurance,
    productInformation?.techAssuranceEligible,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  const { rows, getGridRowClassName, getFieldClassName } = useFormGrid({
    fields: fieldsWithHandlers,
    fieldsPerRow: 1,
  });

  const hasAnsweredOob =
    formValues.outOfBoxFailure === true || formValues.outOfBoxFailure === false;
  const doaReconciled = productInformation.doaReconciled === true;
  const isUpgradeSelection = isRmaUpgradeCaseType(formValues.selectedCaseType);
  const upgradeEligible =
    productInformation?.hasActiveTechAssurance ||
    productInformation?.techAssuranceEligible ||
    (isCaseData && isRmaUpgradeCaseType(formValues?.selectedCaseType));
  const showEligibilityCard = isUpgradeSelection
    ? Boolean(upgradeEligible)
    : hasAnsweredOob && doaReconciled && !isResolving && Boolean(formValues.resolvedCaseType);
  const eligibilityCaseType = isUpgradeSelection
    ? CASE_TYPES.RMA_UPGRADE
    : formValues.resolvedCaseType;
  const eligibilityTitle = getEligibilityLabel(eligibilityCaseType);
  const eligibilityDescription = getEligibilityDescription(eligibilityCaseType);

  return (
    <div className="rma-case-type-container" data-testid="rma-case-type">
      <div className="rma-case-type-section">
        <FormSectionHeader
          number="2"
          name="Request type"
          description="What is the issue with your order?"
        />
        <div className="rma-case-type-card">
          {rows.map((row, rowIndex) => {
            const visibleFields = filterVisibleFields(row.fields);
            if (visibleFields.length === 0) return null;

            return (
              <div
                key={`row-${rowIndex}`}
                className={getGridRowClassName({
                  extraGap: row.extraGap,
                  customClass: "rma-case-type-grid",
                })}
              >
                {visibleFields.map((field) => (
                  <div
                    key={field.id}
                    className={getFieldClassName({
                      fullWidth: field.fullWidth,
                      type: field.type,
                      customClass: "rma-case-type-field",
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

          {showEligibilityCard && eligibilityTitle && (
            <FormSectionInfoCard
              variant="success"
              title={eligibilityTitle}
              description={eligibilityDescription}
              icon="check_circle"
              customClass="rma-case-type-eligibility-card"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default RmaCaseType;
