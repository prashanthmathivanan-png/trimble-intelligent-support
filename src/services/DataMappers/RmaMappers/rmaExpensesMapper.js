/**
 * Maps RMA Repair view-case expense line items into the `rmaExpenses` section
 * shape consumed by the RMA review panel. Kept separate from warranty claim
 * expense mapping so RMA can evolve independently.
 */

import { toReturnPartLabel } from "../draftDataMapper";

const getAdditionalReimbursementPercentage = (serviceParts = []) => {
  if (serviceParts.length === 0) return 0;

  const partWithReimbursement = serviceParts.find(
    (part) => parseFloat(part.additionalReimbursement) > 0
  );

  return parseFloat(partWithReimbursement?.additionalReimbursement) || 0;
};

const resolveWarrantable = (row = {}) => {
  if (typeof row.isWarrantable === "boolean") return row.isWarrantable;
  if (typeof row.warranty === "boolean") return row.warranty;
  return null;
};

const formatLaborHours = (hours) => {
  if (hours === null || hours === undefined || hours === "") return "";
  const numeric = parseFloat(hours);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "";
};

const formatLaborAmount = (amount) => {
  if (amount === null || amount === undefined || amount === "") return "";
  const numeric = parseFloat(amount);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "";
};

const normalizeLaborRows = (labor) => {
  if (Array.isArray(labor)) return labor;
  if (labor && typeof labor === "object") return [labor];
  return [];
};

const mapLaborRow = (labor, index) => ({
  id: labor.externalId || `labor-${index + 1}`,
  laborHours: formatLaborHours(labor.hours),
  labourChargePerHour: labor.rate ?? "",
  totalLaborCost: formatLaborAmount(labor.totalLaborCost),
  isWarrantable: resolveWarrantable(labor),
});

/**
 * Maps API expense line items into the RMA expenses section shape.
 * @param {Object} data - Parsed `caseData.data` payload
 * @param {Object} caseData - Full case API response
 * @returns {Object} RMA expenses section data
 */
export const mapRmaExpensesSection = (data = {}, caseData = {}) => {
  const serviceParts = data.serviceParts || [];
  const laborRows = normalizeLaborRows(data.labor);
  const otherCosts = data.otherCosts || [];
  const reimbursementPercent = getAdditionalReimbursementPercentage(serviceParts);
  const primaryLabor = laborRows[0] || {};

  return {
    partsTable: serviceParts.map((part, index) => {
      const isWarrantable = resolveWarrantable(part);

      return {
        id: part.externalId || part.partNumber || `part-${index}`,
        partNumber: part.partNumber || "",
        partDescription: part.partDescription || "",
        quantity: part.quantity ?? "",
        unitPrice: part.price ?? "",
        totalPartCost: part.totalPartCost ?? "",
        partReturn: toReturnPartLabel(part.returnPart),
        partType: part.partType || "",
        isWarrantable,
        warranty: isWarrantable ?? false,
      };
    }),

    laborTable: laborRows.map(mapLaborRow),

    chargesTable: otherCosts.map((cost, index) => {
      const amount = cost.amount ?? "";
      const isWarrantable = resolveWarrantable(cost);

      return {
        id: cost.externalId || `charge-${cost.costCategoryType || "other"}-${amount || 0}-${index}`,
        expenseType: cost.costCategoryType || "",
        total: amount,
        isWarrantable,
        warranty: isWarrantable ?? false,
      };
    }),

    totalLabor: data.totalLabor ?? 0,

    customExpensesTitle: "Expense Details",
    sectionNumber: "5",

    accountRates: {
      labourRate: primaryLabor.rate ?? 0,
      currency: caseData.currencyIsoCode || "",
      reimbursementRate: reimbursementPercent || 0,
    },
  };
};

export default {
  mapRmaExpensesSection,
};
