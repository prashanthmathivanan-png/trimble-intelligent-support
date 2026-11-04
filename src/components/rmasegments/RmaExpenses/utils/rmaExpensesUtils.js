/**
 * Totals helpers for the read-only RMA view-case expense section.
 */

const parseAmount = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  const numeric = parseFloat(value);
  return Number.isFinite(numeric) ? numeric : 0;
};

export const calculateRmaExpensesTotals = (formValues = {}) => {
  const partsData = formValues.partsTable || [];
  const chargesData = formValues.chargesTable || [];
  const laborRows = formValues.laborTable || [];

  const partsTotal = partsData.reduce((sum, part) => sum + parseAmount(part.totalPartCost), 0);

  const laborTotal =
    formValues.totalLabor !== undefined &&
    formValues.totalLabor !== null &&
    formValues.totalLabor !== ""
      ? parseAmount(formValues.totalLabor)
      : laborRows.reduce((sum, row) => sum + parseAmount(row.totalLaborCost), 0);

  const chargesTotal = chargesData.reduce((sum, charge) => sum + parseAmount(charge.total), 0);

  return {
    partsTotal,
    laborTotal,
    chargesTotal,
    grandTotal: partsTotal + laborTotal + chargesTotal,
  };
};

export const calculateRmaExpensesSummary = (data = {}) => {
  const partsData = data.serviceParts || [];
  const otherCosts = data.otherCosts || [];
  const laborRows = Array.isArray(data.labor) ? data.labor : data.labor ? [data.labor] : [];

  const totalParts = partsData.reduce((sum, part) => sum + parseAmount(part.totalPartCost), 0);
  const totalOtherCosts = otherCosts.reduce((sum, cost) => sum + parseAmount(cost.amount), 0);
  const totalLabor =
    data.totalLabor !== undefined && data.totalLabor !== null && data.totalLabor !== ""
      ? parseAmount(data.totalLabor)
      : laborRows.reduce((sum, row) => sum + parseAmount(row.totalLaborCost), 0);
  const grandTotal = totalParts + totalOtherCosts + totalLabor;
  return {
    totalParts,
    totalOtherCosts,
    totalLabor,
    grandTotal,
  };
};
