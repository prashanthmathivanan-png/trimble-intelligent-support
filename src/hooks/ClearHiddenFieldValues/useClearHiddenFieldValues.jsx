import { useEffect, useMemo, useRef } from "react";

/**
 * Returns the type-appropriate empty/default value for a given form field value.
 *
 * @param {*} value - The current value of the field
 * @returns {*} The default empty value matching the original type:
 *   - `null`/`undefined` → `null`
 *   - `Array` → `[]`
 *   - `boolean` → `false`
 *   - `number` → `0`
 *   - `object` → `null`
 *   - `string` (and anything else) → `""`
 */
const getDefaultValue = (value) => {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return [];
  switch (typeof value) {
    case "boolean":
      return false;
    case "number":
      return 0;
    case "object":
      return null;
    case "string":
    default:
      return "";
  }
};

/**
 * Hook that automatically clears form values for fields that become hidden
 * due to condition matrix rule changes.
 *
 * Tracks field visibility transitions and only clears values for fields
 * that are *newly* hidden (not already hidden), preventing infinite
 * re-render loops. Clearing is type-safe — arrays reset to `[]`,
 * booleans to `false`, numbers to `0`, objects to `null`, and strings to `""`.
 *
 * Place this hook between `applyMatrixBehaviors` and `useFieldValidationState`
 * in section components.
 *
 * Fields may declare `clearRelatedOnHide: string[]` to also reset sibling form
 * values that are not themselves hidden (for example a derived `partNumber`
 * written while an isolated serial was visible).
 *
 * @param {Array<{id: string, showWhen: boolean, clearOnHide?: boolean, clearRelatedOnHide?: string[]}>} fieldsWithBehaviors - Fields with
 *   matrix behaviors applied (output of `applyMatrixBehaviors`)
 * @param {Function} setFormValues - React state setter for the section's form values
 *
 * @example
 * const fieldsWithBehaviors = useMemo(
 *   () => applyMatrixBehaviors(fields, formValues, formData, conditionMatrix),
 *   [formValues, formData],
 * );
 *
 * useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);
 *
 * const validationHelpers = useFieldValidationState({
 *   fields: fieldsWithBehaviors,
 *   section: "problemDescription",
 *   send,
 *   formValues,
 * });
 */
export const useClearHiddenFieldValues = (fieldsWithBehaviors, setFormValues) => {
  const hiddenFields = useMemo(
    () => fieldsWithBehaviors.filter((f) => f.showWhen === false && f.clearOnHide !== false),
    [fieldsWithBehaviors]
  );

  const prevHiddenRef = useRef(new Set(hiddenFields.map((f) => f.id)));

  useEffect(() => {
    const newlyHidden = hiddenFields.filter((field) => !prevHiddenRef.current.has(field.id));

    if (newlyHidden.length > 0) {
      setFormValues((prev) => {
        const updated = { ...prev };
        newlyHidden.forEach((field) => {
          if (field.id in updated) {
            updated[field.id] = getDefaultValue(updated[field.id]);
          }
          field.clearRelatedOnHide?.forEach((relatedId) => {
            if (relatedId in updated) {
              updated[relatedId] = getDefaultValue(updated[relatedId]);
            }
          });
        });
        return updated;
      });
    }

    prevHiddenRef.current = new Set(hiddenFields.map((f) => f.id));
  }, [hiddenFields]);
};
