import "../../ticketsegments/Expenses/Expenses.css";
import "./RmaExpenses.css";
import { useMemo } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, updateFieldsById } from "../../../utils/FieldUtils/fieldUtils";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import AccountSummary from "../../ticketsegments/Expenses/components/AccountSummary/AccountSummary";
import { calculateRmaExpensesTotals } from "./utils/rmaExpensesUtils";
import {
  getRmaChargesTableColumns,
  getRmaLaborTableColumns,
  getRmaPartsTableColumns,
} from "./data/rmaExpensesTableConfig";
import { rmaExpensesGridFields } from "./data/rmaExpensesGridFields";

const RmaExpenses = ({ machineState, isDisabled = false }) => {
  const savedData = machineState?.context?.formData?.rmaExpenses || {};
  const formValues = useMemo(
    () => ({
      partsTable: savedData.partsTable || [],
      chargesTable: savedData.chargesTable || [],
      laborTable: savedData.laborTable || [],
      accountRates: savedData.accountRates || null,
      totalLabor: savedData.totalLabor ?? 0,
    }),
    [savedData]
  );

  const currency = formValues.accountRates?.currency || "";

  const configuredFields = useMemo(() => {
    const fieldUpdates = {
      partsTable: (field) => {
        field.columns = getRmaPartsTableColumns(currency);
      },
      chargesTable: (field) => {
        field.columns = getRmaChargesTableColumns(currency);
      },
      laborTable: (field) => {
        field.columns = getRmaLaborTableColumns(currency);
      },
    };

    return updateFieldsById(rmaExpensesGridFields, fieldUpdates);
  }, [currency]);

  const {
    rows: fieldRows,
    getGridRowClassName,
    getFieldClassName,
  } = useFormGrid({
    fields: configuredFields,
    fieldsPerRow: 1,
  });

  const expensesTotals = useMemo(() => calculateRmaExpensesTotals(formValues), [formValues]);

  const isSectionDisabled = isDisabled || machineState?.context?.formData?.isCaseData || false;

  return (
    <div className="rma-expenses-container expenses-container" data-testid="rma-expenses">
      <div className="expenses-content">
        <FormSectionHeader
          number={savedData.sectionNumber || "5"}
          name="Expense"
          description={savedData.customExpensesTitle ?? "Expense Details"}
        />
        {fieldRows.map((row, rowIndex) => {
          const visibleFields = filterVisibleFields(row.fields);
          if (visibleFields.length === 0) return null;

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
                    isDisabled: isSectionDisabled,
                    isLoading: false,
                  })}
                </div>
              ))}
            </div>
          );
        })}

        <AccountSummary
          partsTotal={expensesTotals.partsTotal}
          labourTotal={expensesTotals.laborTotal}
          otherTotal={expensesTotals.chargesTotal}
          currency={currency}
        />
      </div>
    </div>
  );
};

export default RmaExpenses;
