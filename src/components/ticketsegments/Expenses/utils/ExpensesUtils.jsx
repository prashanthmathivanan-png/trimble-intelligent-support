import {
  transformPartsFromModal,
  getPartsTableColumns,
  getChargesTableColumns,
  getDefaultChargeRow,
  getLaborTableColumns,
} from "../data/ExpensesPartsTableConfig";
import PartsSummary from "../components/PartsSummary/PartsSummary";
import PartsPricingService from "../../../../services/WarrantyClaimServices/ExpenseService/partsPricingService";
import AttachmentService from "../../../../services/AttachmentService/attachmentService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";

const getQuantityForPartsCalculation = (quantity, fallback = 1) => {
  if (quantity === null || quantity === undefined) return fallback;
  if (typeof quantity === "string" && quantity.trim() === "") return fallback;

  const parsedQuantity = parseFloat(quantity);
  return Number.isNaN(parsedQuantity) ? 0 : parsedQuantity;
};

/**
 * Calculate parts summary totals from table data
 * @param {Array} partsData - Array of parts from the table
 * @param {number} reimbursementRate - Reimbursement rate percentage
 * @param {boolean} isCaseData - Whether the data is from a case
 * @returns {Object} Calculated totals
 */
export const calculatePartsTotals = (partsData = [], reimbursementRate = 0, isCaseData = false) => {
  const filteredParts = partsData.filter(
    (part) => part.partType === "Service Part" || !part.partType
  );

  const partsSubTotal = isCaseData
    ? filteredParts.reduce((sum, part) => sum + (parseFloat(part.totalPartCost) || 0), 0)
    : filteredParts.reduce(
        (sum, part) =>
          sum + getQuantityForPartsCalculation(part.quantity) * (parseFloat(part.unitPrice) || 0),
        0
      );

  // Parts and Accessories Sub Total
  const partsAndAccessoriesSubTotal = isCaseData
    ? partsData.reduce((sum, part) => sum + (parseFloat(part.totalPartCost) || 0), 0)
    : partsData.reduce(
        (sum, part) =>
          sum + getQuantityForPartsCalculation(part.quantity) * (parseFloat(part.unitPrice) || 0),
        0
      );

  // Placeholder values for discount and reimbursement (can be calculated based on business logic)
  const partsDiscount = 0; // TODO: Implement discount logic
  const beforeDiscount = partsAndAccessoriesSubTotal;
  const afterDiscount = beforeDiscount - partsDiscount;
  let additionalReimbursement = 0;
  if (isCaseData) {
    additionalReimbursement = partsData.reduce((sum, part) => {
      return sum + (parseFloat(part.additionalReimbursementAmount) || 0);
    }, 0);
  } else {
    additionalReimbursement = afterDiscount * (reimbursementRate / 100) || 0;
  }
  const partsReimbursementRate =
    isCaseData && partsAndAccessoriesSubTotal > 0
      ? (additionalReimbursement / partsAndAccessoriesSubTotal) * 100
      : reimbursementRate;

  // Total Amount
  const totalAmount = afterDiscount + additionalReimbursement;

  return {
    partsDiscount,
    beforeDiscount,
    afterDiscount,
    partsAndAccessoriesSubTotal,
    partsSubTotal,
    partsReimbursementRate,
    additionalReimbursement,
    totalAmount,
  };
};

/**
 * Calculate charges (other expenses) totals from table data
 * @param {Array} chargesData - Array of charges from the table
 * @returns {Object} Calculated totals
 */
export const calculateChargesTotals = (chargesData = []) => {
  const totalAmount = chargesData.reduce((sum, charge) => {
    const quantity = parseFloat(charge.quantity) || 1;
    const price = parseFloat(charge.price) || 0;
    const adjustedAmount = parseFloat(charge.adjustedAmount) || 0;
    const chargeTotal = adjustedAmount > 0 ? adjustedAmount : quantity * price;
    return sum + chargeTotal;
  }, 0);

  return {
    totalAmount,
  };
};

/**
 * Calculate labor totals from table data
 * @param {Array} laborData - Array of labor records from the table
 * @returns {Object} Calculated totals
 */
export const calculateLaborTotals = (laborData = []) => {
  const totalAmount = laborData.reduce((sum, labor) => {
    if (!labor.adjustedAmount || labor.adjustedAmount === 0) {
      const requestedHours = parseFloat(labor.requestedLabourHours) || 0;
      const ratePerHour = parseFloat(labor.labourChargePerHour) || 0;
      return sum + requestedHours * ratePerHour;
    }
    const adjustedAmount = parseFloat(labor.adjustedAmount) || 0;
    return sum + adjustedAmount;
  }, 0);

  const totalRequestedHours = laborData.reduce((sum, labor) => {
    const requestedHours = parseFloat(labor.requestedLabourHours) || 0;
    return sum + requestedHours;
  }, 0);

  const totalActualHours = laborData.reduce((sum, labor) => {
    const actualHours = parseFloat(labor.actualLabourHours) || 0;
    return sum + actualHours;
  }, 0);

  const totalAdjustedHours = laborData.reduce((sum, labor) => {
    const adjustedHours = parseFloat(labor.adjustedHours) || 0;
    return sum + adjustedHours;
  }, 0);

  return {
    totalAmount,
    totalRequestedHours,
    totalActualHours,
    totalAdjustedHours,
  };
};

/**
 * Calculate all expenses totals (parts, charges, labor)
 * @param {Object} formValues - Form values containing all table data
 * @returns {Object} All calculated totals
 */
export const calculateAllExpensesTotals = (formValues = {}, isCaseData = false) => {
  const partsData = formValues.partsTable || [];
  const chargesData = formValues.chargesTable || [];
  const laborData = formValues.laborTable || [];
  const reimbursementRate = formValues.accountRates?.reimbursementRate || 0;

  const partsTotals = calculatePartsTotals(partsData, reimbursementRate, isCaseData);
  const chargesTotals = calculateChargesTotals(chargesData);
  const laborTotals = calculateLaborTotals(laborData);

  return {
    parts: partsTotals,
    charges: chargesTotals,
    labor: laborTotals,
    partsTotal: partsTotals.totalAmount,
    chargesTotal: chargesTotals.totalAmount,
    laborTotal: laborTotals.totalAmount,
    grandTotal: partsTotals.totalAmount + chargesTotals.totalAmount + laborTotals.totalAmount,
  };
};

// Note: updateFieldsById is now imported from shared utility

/**
 * Creates a complete expenses form configuration with all handlers and state management
 * Modified to use XState for modal management instead of local state
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Object} machineState - XState machine state
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useExpensesForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  fieldsWithBehaviors
) => {
  const { formValues, isNewDefectiveServicePart } = componentState;

  const { setFormValues } = stateSetters;

  /**
   * Handle parts modal open (triggered by table wizard)
   * Uses XState to manage modal state
   */
  const handlePartsModalOpen = () => {
    send({
      type: "OPEN_MODAL",
      modal: "parts",
      data: {
        productPartNumber: machineState?.context?.formData?.productInformation?.partNumber,
        currentTableData: formValues.partsTable || [],
      },
      modalHandlers: {
        onMultiSelect: handlePartsSelection,
      },
    });
  };

  /**
   * Handle parts selection from modal
   * This is called when user clicks "Add Selected Parts" in the modal
   */
  const handlePartsSelection = async (selectedParts) => {
    try {
      const transformedParts = transformPartsFromModal(selectedParts);
      const currentParts = formValues.partsTable || [];

      const existingPartsMap = new Map(currentParts.map((part) => [part.id, part]));
      const updatedParts = transformedParts.map((newPart) => {
        const existing = existingPartsMap.get(newPart.id);
        return existing ? { ...existing } : newPart;
      });

      const fchPartyId = machineState?.context?.formData?.requestor?.distributionPartnerAccountId;

      if (!fchPartyId) {
        setFormValues((prev) => ({
          ...prev,
          partsTable: updatedParts,
        }));
        send({ type: "CLOSE_MODAL" });
        return;
      }

      const existingPartNumbersWithPricing = new Set(
        currentParts
          .filter((part) => part.unitPrice !== undefined && part.unitPrice !== null)
          .map((part) => part.partNumber)
      );

      const uniqueNewPartNumbers = transformedParts
        .map((part) => part.partNumber)
        .filter(Boolean)
        .filter((partNumber) => !existingPartNumbersWithPricing.has(partNumber));

      if (uniqueNewPartNumbers.length === 0) {
        setFormValues((prev) => ({
          ...prev,
          partsTable: updatedParts,
        }));
        send({ type: "CLOSE_MODAL" });
        return;
      }

      send({
        type: "SET_MODAL_LOADING",
        loading: true,
      });

      const pricingData = await PartsPricingService.getPartsPricingBatched(
        fchPartyId,
        uniqueNewPartNumbers
      );

      const pricingMap = {};
      if (Array.isArray(pricingData)) {
        pricingData.forEach((pricing) => {
          if (pricing.partNumber) {
            pricingMap[pricing.partNumber] = pricing.price || 0;
          }
        });
      }

      const partsWithPricing = updatedParts.map((part) => {
        if (pricingMap[part.partNumber] !== undefined) {
          const quantity = getQuantityForPartsCalculation(part.quantity);
          return {
            ...part,
            unitPrice: pricingMap[part.partNumber],
            requestedTotalAmount: quantity * pricingMap[part.partNumber],
          };
        }
        return part;
      });

      setFormValues((prev) => ({
        ...prev,
        partsTable: partsWithPricing,
      }));

      send({ type: "CLOSE_MODAL" });
    } catch {
      const transformedParts = transformPartsFromModal(selectedParts);
      const currentParts = formValues.partsTable || [];
      const updatedDeduplicatedParts = [...currentParts, ...transformedParts];
      const updatedParts = updatedDeduplicatedParts.filter(
        (part, index, self) => index === self.findIndex((t) => t.id === part.id)
      );

      setFormValues((prev) => ({
        ...prev,
        partsTable: updatedParts,
      }));

      send({ type: "CLOSE_MODAL" });
    } finally {
      send({
        type: "SET_MODAL_LOADING",
        loading: false,
      });
    }
  };

  /**
   * Handle parts table data change
   */
  const handlePartsTableChange = (updatedData) => {
    send({
      type: "CLOSE_MODAL",
    });
    const recalculatedData = updatedData.map((part) => {
      const quantity = getQuantityForPartsCalculation(part.quantity);
      const unitPrice = parseFloat(part.unitPrice) || 0;
      const requestedTotalAmount = quantity * unitPrice;
      return {
        ...part,
        requestedTotalAmount,
        totalPartCost: requestedTotalAmount,
      };
    });
    setFormValues((prev) => ({
      ...prev,
      partsTable: recalculatedData,
    }));
  };

  /**
   * Handle charges table data change
   */
  const handleChargesTableChange = (updatedData) => {
    setFormValues((prev) => {
      const previousCharges = prev.chargesTable || [];

      const removedAttachmentIds = previousCharges
        .filter((charge) => {
          const att = charge.attachments;
          return att && typeof att === "object" && att.attachmentId;
        })
        .filter(
          (oldCharge) =>
            !updatedData.some(
              (newCharge) =>
                newCharge.attachments?.attachmentId === oldCharge.attachments.attachmentId
            )
        )
        .map((charge) => charge.attachments.attachmentId);

      return {
        ...prev,
        chargesTable: updatedData,
        deletedAttachmentIds: [...(prev.deletedAttachmentIds || []), ...removedAttachmentIds],
      };
    });
  };

  /**
   * Handle labor table data change
   */
  const handleLaborTableChange = (updatedData) => {
    setFormValues((prev) => ({
      ...prev,
      laborTable: updatedData,
    }));
  };

  /**
   * Handle add charge button click (direct add, no modal)
   */
  const handleAddCharge = () => {
    const newCharge = getDefaultChargeRow();
    const currentCharges = formValues.chargesTable || [];
    const updatedCharges = [...currentCharges, newCharge];

    setFormValues((prev) => ({
      ...prev,
      chargesTable: updatedCharges,
    }));
  };

  /**
   * Handle attachment download for charges table
   */
  const handleDownloadAttachment = async (row, attachment) => {
    if (!attachment || !attachment.attachmentId) {
      return;
    }

    const draftId = machineState?.context?.draftId;
    if (!draftId) {
      return;
    }

    try {
      await AttachmentService.downloadAttachment({
        draftId,
        attachmentId: attachment.attachmentId,
        fileName: attachment.fileName,
      });
    } catch {
      // Silent error handling
    }
  };

  /**
   * Render collapsible summary for parts table
   */
  const renderPartsSummary = (partsData) => {
    return (
      <PartsSummary
        partsData={partsData}
        reimbursementRate={formValues.accountRates?.reimbursementRate}
        isCaseData={machineState?.context?.formData?.isCaseData || false}
      />
    );
  };

  const currency = formValues?.accountRates?.currency || "";

  // Configure the fields with handlers and dynamic data
  const fieldUpdates = {
    isFieldServiceJob: (field) => {
      field.onInputChange = (e) => {
        setFormValues((prev) => ({ ...prev, isFieldServiceJob: e.target.value }));
      };
    },
    partsTable: (field) => {
      field.onModalOpen = handlePartsModalOpen;
      field.onChange = handlePartsTableChange;
      field.columns = getPartsTableColumns(currency);
      field.renderCollapsibleSummary = renderPartsSummary;
      field.disableAddButton = isNewDefectiveServicePart;
      field.allowDelete = !isNewDefectiveServicePart;
    },
    chargesTable: (field) => {
      field.onAddClick = handleAddCharge;
      field.onChange = handleChargesTableChange;
      field.columns = getChargesTableColumns(currency, machineState, handleDownloadAttachment);
    },
    laborTable: (field) => {
      field.onChange = handleLaborTableChange;
      field.columns = getLaborTableColumns(currency, machineState, formValues.isFieldServiceJob);
    },
  };

  // Configure fields with handlers (matrix behaviors already applied)
  const fields = updateFieldsById(fieldsWithBehaviors, fieldUpdates);

  return {
    // Return all handlers for use in the component
    handlers: {
      handlePartsModalOpen,
      handlePartsSelection,
      handlePartsTableChange,
      handleChargesTableChange,
      handleAddCharge,
      handleDownloadAttachment,
    },
    // Return the configured fields ready to use
    fields,
  };
};
