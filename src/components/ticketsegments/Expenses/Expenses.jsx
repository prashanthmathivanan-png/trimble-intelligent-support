import "./Expenses.css";
import { useEffect, useState, useCallback, useMemo } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import { FIELDS_PER_ROW } from "../../../utils/FormUtils/constants/constants";
import { expensesGridFields } from "./data/ExpensesGridFields";
import { expensesConditionMatrix } from "./conditions/ExpensesConditions";
import { useExpensesForm, calculateAllExpensesTotals } from "./utils/ExpensesUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import AccountSummary from "./components/AccountSummary/AccountSummary";
import ExpenseService from "../../../services/WarrantyClaimServices/ExpenseService/expenseService";
import PartsPricingService from "../../../services/WarrantyClaimServices/ExpenseService/partsPricingService";
import { ALL_REQUEST_REASONS, REQUEST_REASONS } from "../../../enums/requestReasons";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import { validateAttachmentFile } from "../../../policies/attachmentPolicy";

const Expenses = ({
  send,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  gridFields: externalGridFields,
  conditionMatrix: externalConditionMatrix,
}) => {
  const savedData = machineState?.context?.formData?.expenses || {};
  const isNewDefectiveServicePart =
    machineState?.context?.formData?.problemDescription?.requestReason ===
    REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART;

  const [formValues, setFormValues] = useState(() => ({
    partsTable: savedData.partsTable || [],
    chargesTable: savedData.chargesTable || [],
    laborTable: savedData.laborTable || [
      {
        id: "labor1",
        requestedLabourHours: "",
        actualLabourHours: 0,
        labourChargePerHour: 0,
        adjustedHours: 0,
        adjustedAmount: 0,
      },
    ],
    accountRates: savedData.accountRates || null,
    lastFchPartyId: null,
    lastBusinessArea: null,
    accountRatesError: null,
    requestReason: machineState?.context?.formData?.problemDescription?.requestReason || "",
    isFieldServiceJob: savedData.isFieldServiceJob || "no",
  }));

  const [loadingStates, setLoadingStates] = useState({
    accountRates: false,
    newDefectivePartPricing: false,
  });

  const formData = machineState?.context?.formData || {};

  const gridFields = externalGridFields || expensesGridFields;
  const conditionMatrixResolved = externalConditionMatrix || expensesConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrixResolved),
    [gridFields, formValues, formData, conditionMatrixResolved]
  );
  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);
  // Validation helpers
  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors, // Pass matrix-applied fields
    section: "expenses",
    send,
    formValues,
  });

  // Component state object
  const componentState = {
    formValues,
    machineState,
    loadingStates,
    isNewDefectiveServicePart,
  };

  // State setters object
  const stateSetters = {
    setFormValues,
    setLoadingStates,
  };

  // Get handlers and configured fields from utility
  const { fields: fieldsWithHandlers } = useExpensesForm(
    componentState,
    stateSetters,
    machineState,
    send,
    fieldsWithBehaviors, // Pass matrix-applied fields
    validationHelpers
  );

  // Draft loading
  useEffect(() => {
    if (!isDraft || !draftData || draftLoadingStatus?.expenses || !draftLoadingStatus?.requestor) {
      return;
    }

    const { partsTable, laborTable, chargesTable, accountRates, attachments, isFieldServiceJob } =
      draftData;

    const loadDraftData = () => {
      let finalChargesTable = chargesTable || [];

      if (attachments?.length > 0) {
        const attachmentMap = new Map();
        const unnumberedExpenseAttachments = [];

        // Categorize expense attachments by index
        attachments.forEach((attachment) => {
          const section = attachment.meta?.section || "";
          if (section.startsWith("expense")) {
            const indexStr = section.slice(7);

            if (!indexStr) {
              unnumberedExpenseAttachments.push(attachment);
            } else {
              const chargeIndex = parseInt(indexStr, 10);
              if (!isNaN(chargeIndex)) {
                attachmentMap.set(chargeIndex, attachment);
              }
            }
          }
        });

        if (unnumberedExpenseAttachments.length > 0) {
          let unnumberedIndex = 0;
          const tableLength = chargesTable?.length || 0;

          for (
            let i = 0;
            i < tableLength && unnumberedIndex < unnumberedExpenseAttachments.length;
            i++
          ) {
            if (!attachmentMap.has(i)) {
              attachmentMap.set(i, unnumberedExpenseAttachments[unnumberedIndex++]);
            }
          }
        }

        finalChargesTable = (chargesTable || []).map((charge, index) => {
          const chargeAttachment = attachmentMap.get(index);
          return chargeAttachment ? { ...charge, attachments: chargeAttachment } : charge;
        });
      }

      const loadedRequestReason =
        machineState?.context?.formData?.problemDescription?.requestReason;
      const fieldServiceLabourHours =
        machineState?.context?.formData?.productInformation?.fieldServiceLabourHours || 0;
      const fieldServiceRadioVisible =
        loadedRequestReason === REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT &&
        fieldServiceLabourHours > 0;

      setFormValues((prev) => ({
        ...prev,
        partsTable: partsTable || [],
        laborTable: laborTable || [],
        chargesTable: finalChargesTable,
        accountRates: accountRates || null,
        isFieldServiceJob: fieldServiceRadioVisible && isFieldServiceJob === "yes" ? "yes" : "no",
      }));

      markSectionAsLoaded("expenses");
      markSectionAsLoaded("done");
    };

    loadDraftData();
  }, [isDraft, draftLoadingStatus?.requestor]);

  // Grid configuration
  const {
    rows: fieldRows,
    getGridRowClassName,
    getFieldClassName,
  } = useFormGrid({
    fields: fieldsWithHandlers,
    fieldsPerRow: FIELDS_PER_ROW,
  });

  useEffect(() => {
    const requestReason = machineState?.context?.formData?.problemDescription?.requestReason;
    const isCaseData = machineState?.context?.formData?.isCaseData;

    if (isCaseData) {
      setFormValues((prev) => ({ ...prev, requestReason: requestReason || "" }));
      return;
    }

    const isFieldServiceByReason = requestReason === REQUEST_REASONS.FIELD_SERVICE;
    const isFieldService = isFieldServiceByReason || formValues.isFieldServiceJob === "yes";
    const accountRates = machineState?.context?.formData?.expenses?.accountRates;
    const currentLabourRate = isFieldService
      ? accountRates?.fieldServiceLabourRate || 0
      : accountRates?.labourRate || 0;

    const isNewDefectiveServicePart = requestReason === REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART;

    setFormValues((prev) => {
      const updatedLaborTable = (prev.laborTable || []).map((laborRow) => {
        if (isNewDefectiveServicePart) {
          return {
            ...laborRow,
            requestedLabourHours: 0.5,
            labourChargePerHour: currentLabourRate,
            adjustedAmount: 0.5 * currentLabourRate,
            adjustedHours: 0.5,
          };
        }
        return { ...laborRow, labourChargePerHour: currentLabourRate };
      });

      return {
        ...prev,
        requestReason: requestReason || "",
        laborTable: updatedLaborTable,
      };
    });
  }, [
    machineState?.context?.formData?.problemDescription?.requestReason,
    machineState?.context?.formData?.expenses?.accountRates?.labourRate,
    machineState?.context?.formData?.expenses?.accountRates?.fieldServiceLabourRate,
    formValues.isFieldServiceJob,
  ]);

  const fetchAccountRates = useCallback(async (fchPartyId, businessArea) => {
    try {
      setLoadingStates((prev) => ({ ...prev, accountRates: true }));

      const response = await ExpenseService.getAccountRates(fchPartyId, businessArea);

      setFormValues((prev) => {
        return {
          ...prev,
          accountRates: response.data,
          lastFchPartyId: fchPartyId,
          lastBusinessArea: businessArea,
          accountRatesError: null,
        };
      });
    } catch (error) {
      setFormValues((prev) => ({
        ...prev,
        accountRates: null,
        accountRatesError: error.message,
        lastFchPartyId: fchPartyId,
        lastBusinessArea: businessArea,
      }));
    } finally {
      setLoadingStates((prev) => ({ ...prev, accountRates: false }));
    }
  }, []);

  // Fetch account rates when fchPartyId or businessArea changes
  useEffect(() => {
    const currentFchPartyId =
      machineState?.context?.formData?.requestor?.distributionPartnerAccountId;
    const currentBusinessArea = machineState?.context?.formData?.productInformation?.businessArea;
    const isCaseData = machineState?.context?.formData?.isCaseData;

    const needsFetch =
      !isCaseData &&
      currentFchPartyId &&
      currentBusinessArea &&
      (currentFchPartyId !== formValues.lastFchPartyId ||
        currentBusinessArea !== formValues.lastBusinessArea);

    if (needsFetch) {
      fetchAccountRates(currentFchPartyId, currentBusinessArea);
    }
  }, [
    machineState?.context?.formData?.requestor?.distributionPartnerAccountId,
    machineState?.context?.formData?.productInformation?.businessArea,
    formValues.lastFchPartyId,
    formValues.lastBusinessArea,
    fetchAccountRates,
  ]);

  const { setFieldValid, setFieldInvalid, setFieldInfo, clearFieldMessage } = validationHelpers;

  useEffect(() => {
    const fetchPartsPricing = async () => {
      const partsTableInfo = machineState?.context?.formData?.productInformation?.partsTableInfo;
      if (isNewDefectiveServicePart && partsTableInfo && partsTableInfo.length > 0) {
        try {
          setLoadingStates((prev) => ({
            ...prev,
            newDefectivePartPricing: true,
          }));
          setFieldInfo("partsTable", "Fetching parts pricing...");

          const pricingData = await PartsPricingService.getPartsPricingBatched(
            machineState?.context?.formData?.requestor?.distributionPartnerAccountId,
            partsTableInfo.map((part) => part.partNumber)
          );
          const pricingMap = {};
          if (Array.isArray(pricingData)) {
            pricingData.forEach((pricing) => {
              if (pricing.partNumber) {
                pricingMap[pricing.partNumber] = pricing.price || 0;
              }
            });
          }
          const partsWithPricing = partsTableInfo.map((part) => {
            if (pricingMap[part.partNumber] !== undefined) {
              return {
                ...part,
                unitPrice: pricingMap[part.partNumber],
              };
            }
            return part;
          });
          setFormValues((prev) => ({
            ...prev,
            partsTable: partsWithPricing,
          }));
        } catch {
          const partsWithDefaultPrice = partsTableInfo.map((part) => ({
            ...part,
            unitPrice: 0,
          }));
          setFormValues((prev) => ({
            ...prev,
            partsTable: partsWithDefaultPrice,
          }));
        } finally {
          setLoadingStates((prev) => ({
            ...prev,
            newDefectivePartPricing: false,
          }));
          clearFieldMessage("partsTable");
        }
      }
    };

    fetchPartsPricing();
  }, [
    isNewDefectiveServicePart,
    machineState?.context?.formData?.productInformation?.partsTableInfo,
    machineState?.context?.formData?.requestor?.distributionPartnerAccountId,
  ]);

  useEffect(() => {
    if (machineState?.value === "expenses") {
      setFormValues((prev) => ({ ...prev }));
    }
  }, [machineState?.value]);

  // reset validation when section is disabled
  const clearForm = () => {
    setFormValues({
      partsTable: [],
      chargesTable: [],
      laborTable: [
        {
          id: "labor1",
          requestedLabourHours: "",
          actualLabourHours: 0,
          labourChargePerHour: 0,
          adjustedHours: 0,
          adjustedAmount: 0,
        },
      ],
      accountRates: null,
      lastFchPartyId: null,
      lastBusinessArea: null,
      accountRatesError: null,
      requestReason: machineState?.context?.formData?.problemDescription?.requestReason || "",
      isFieldServiceJob: "no",
    });
  };
  useEffect(() => {
    const isCaseData = machineState?.context?.formData?.isCaseData;
    const requestReason = machineState?.context?.formData?.problemDescription?.requestReason;
    if (
      isCaseData ||
      (isDraft && !draftLoadingStatus?.expenses) ||
      !ALL_REQUEST_REASONS.includes(requestReason)
    ) {
      return;
    }
    clearForm();
  }, [machineState?.context?.formData?.problemDescription?.requestReason]);

  useEffect(() => {
    const isPositiveQuantity = (quantity) => {
      if (quantity === null || quantity === undefined) return false;
      if (typeof quantity === "string" && quantity.trim() === "") return false;
      const parsedQuantity = parseFloat(quantity);
      return !Number.isNaN(parsedQuantity) && parsedQuantity > 0;
    };

    const partsValid =
      formValues.partsTable.length === 0 ||
      formValues.partsTable.every((part) => isPositiveQuantity(part.quantity));

    const laborValid = formValues.laborTable.every(
      (labor) => labor.requestedLabourHours === "" || parseFloat(labor.requestedLabourHours) >= 0
    );

    const validateChargeType = (charge) => {
      return ["Freight", "Duty", "Other"].includes(charge.expenseType);
    };

    const validateChargeAmounts = (charge) => {
      const price = parseFloat(charge.price) || 0;
      const quantity = parseFloat(charge.quantity) || 0;
      if (charge.price && price < 0) return false;
      if (charge.quantity && quantity < 0) return false;
      return true;
    };

    const hasValidAttachment = (charge) => {
      return (
        charge.attachments &&
        (charge.attachments instanceof File ||
          (typeof charge.attachments === "object" && charge.attachments.attachmentId))
      );
    };

    const validateFileAttachment = (charge) => {
      if (!(charge.attachments instanceof File)) return true;

      const result = validateAttachmentFile(charge.attachments);
      if (!result.valid) {
        setFieldInvalid("chargesTable");
        return false;
      }
      return true;
    };

    const validateFreightCharge = (charge, hasAttachment) => {
      const price = parseFloat(charge.price) || 0;
      const quantity = parseFloat(charge.quantity) || 0;
      const total = price * (quantity || 1);
      const maxFreightAllowance = formValues.accountRates?.maxFreightAllowance;

      if (maxFreightAllowance && total > maxFreightAllowance) {
        return hasAttachment;
      }
      return true;
    };

    const validateCharge = (charge) => {
      if (!validateChargeType(charge)) return false;
      if (!validateChargeAmounts(charge)) return false;
      if (!validateFileAttachment(charge)) return false;

      const hasAttachment = hasValidAttachment(charge);

      if (charge.expenseType === "Freight") {
        return validateFreightCharge(charge, hasAttachment);
      }

      if (charge.expenseType === "Duty" || charge.expenseType === "Other") {
        return hasAttachment;
      }

      return true;
    };

    const chargesValid =
      formValues.chargesTable.length === 0 || formValues.chargesTable.every(validateCharge);

    const isValid =
      partsValid && laborValid && chargesValid && !loadingStates.newDefectivePartPricing;
    isValid ? setFieldValid("partsTable") : setFieldInvalid("partsTable");

    send({
      type: "UPDATE",
      section: "expenses",
      data: formValues,
    });
  }, [
    formValues.partsTable,
    formValues.laborTable,
    formValues.chargesTable,
    formValues.accountRates?.maxFreightAllowance,
    loadingStates.newDefectivePartPricing,
    formValues.isFieldServiceJob,
  ]);
  const isCaseData = machineState?.context?.formData?.isCaseData || false;

  // Calculate totals for account summary using centralized calculation
  const expensesTotals = useMemo(() => {
    return calculateAllExpensesTotals(formValues, isCaseData);
  }, [
    formValues.partsTable,
    formValues.chargesTable,
    formValues.laborTable,
    formValues.accountRates?.reimbursementRate,
    isCaseData,
  ]);

  const partsTotal = expensesTotals.partsTotal;
  const labourTotal = expensesTotals.laborTotal;
  const otherTotal = expensesTotals.chargesTotal;

  // Render component
  return (
    <div className="expenses-container">
      <div className="expenses-content">
        <FormSectionHeader
          number="4"
          name="Expense"
          description={savedData?.customExpensesTitle ?? "Provide your expenses details"}
        />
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
                customClass: "expenses-grid",
              })}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    customClass: "expenses-field",
                  })}
                >
                  {renderField({
                    field,
                    formValues,
                    isDisabled: machineState.context?.sectionStatus?.expenses?.isDisabled,
                    isLoading: false,
                    fieldMessage: validationHelpers.fieldMessages[field.id],
                  })}
                </div>
              ))}
            </div>
          );
        })}

        <AccountSummary
          partsTotal={partsTotal}
          labourTotal={labourTotal}
          otherTotal={otherTotal}
          currency={formValues.accountRates?.currency || ""}
        />
      </div>
    </div>
  );
};

export default Expenses;
