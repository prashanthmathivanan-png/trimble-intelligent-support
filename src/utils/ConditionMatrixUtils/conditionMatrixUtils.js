/**
 * Get nested value from object using dot notation
 *
 * @param {Object} obj - Object to traverse
 * @param {string} path - Dot-notation path (e.g., "productInformation.serialNumber")
 * @returns {*} Value at path or undefined
 *
 * @example
 * const data = { productInformation: { serialNumber: "ABC123" } };
 * getNestedValue(data, "productInformation.serialNumber"); // "ABC123"
 */
export function getNestedValue(obj, path) {
  if (!path || !obj) return undefined;

  return path.split(".").reduce((acc, part) => {
    return acc?.[part];
  }, obj);
}

/**
 * True when a field has a non-empty value from the API or form.
 * Empty strings, whitespace, empty arrays, null, and undefined are not provided.
 */
export function isFieldValueProvided(value) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return (value ?? "").toString().trim().length > 0;
}

/**
 * Check if a rule's conditions match current form data
 *
 * @param {Object} rule - Rule with 'when' conditions
 * @param {Object} formValues - Current section values
 * @param {Object} formData - Global form data (all sections)
 * @returns {boolean} True if all conditions match
 *
 * @example
 * const rule = { when: { hasCompletedRepair: "yes" }, then: { show: [...] } };
 * const formValues = { hasCompletedRepair: "yes" };
 * ruleMatches(rule, formValues, {}); // true
 */
export function ruleMatches(rule, formValues, formData) {
  if (!rule.when || Object.keys(rule.when).length === 0) {
    return true;
  }

  return Object.entries(rule.when).every(([path, expectedValue]) => {
    const isCrossSection = path.includes(".");

    const actualValue = isCrossSection ? getNestedValue(formData, path) : formValues[path];

    if (Array.isArray(expectedValue)) {
      return expectedValue.includes(actualValue);
    }

    if (typeof expectedValue === "function") {
      return expectedValue(actualValue, formValues, formData);
    }

    return actualValue === expectedValue;
  });
}

/**
 * Evaluate condition matrix and return field behaviors
 *
 * @param {Array} conditionMatrix - Array of rules
 * @param {Object} formValues - Current section values
 * @param {Object} formData - Global form data (all sections)
 * @param {Object} options - Evaluation options
 * @param {boolean} options.accumulate - Accumulate rules (true) or first-match (false). Default: true
 * @returns {Object} Field behaviors { fieldId: { visible, required } }
 *
 * @example
 * const matrix = [
 *   { when: { hasCompletedRepair: "yes" }, then: { show: ["atlasCaseNumber"], require: ["atlasCaseNumber"] } }
 * ];
 * const behaviors = evaluateConditionMatrix(matrix, { hasCompletedRepair: "yes" }, {});
 * // { atlasCaseNumber: { visible: true, required: true } }
 */
export function evaluateConditionMatrix(
  conditionMatrix,
  formValues,
  formData,
  options = { accumulate: true }
) {
  const fieldBehaviors = {};

  if (!Array.isArray(conditionMatrix)) {
    return fieldBehaviors;
  }

  conditionMatrix.forEach((rule) => {
    if (!rule.then) {
      return;
    }

    const matches = ruleMatches(rule, formValues, formData);

    if (matches) {
      rule.then.show?.forEach((fieldId) => {
        if (!fieldBehaviors[fieldId]) {
          fieldBehaviors[fieldId] = { visible: false, required: false };
        }
        fieldBehaviors[fieldId].visible = true;
      });

      rule.then.hide?.forEach((fieldId) => {
        if (!fieldBehaviors[fieldId]) {
          fieldBehaviors[fieldId] = { visible: false, required: false };
        }
        fieldBehaviors[fieldId].visible = false;
        fieldBehaviors[fieldId].required = false;
      });

      rule.then.require?.forEach((fieldId) => {
        if (!fieldBehaviors[fieldId]) {
          fieldBehaviors[fieldId] = { visible: true, required: false };
        }
        fieldBehaviors[fieldId].required = true;
        fieldBehaviors[fieldId].visible = true;
      });

      rule.then.optional?.forEach((fieldId) => {
        if (!fieldBehaviors[fieldId]) {
          fieldBehaviors[fieldId] = { visible: true, required: false };
        }
        fieldBehaviors[fieldId].required = false;
      });

      rule.then.secretlyRequired?.forEach((fieldId) => {
        if (!fieldBehaviors[fieldId]) {
          fieldBehaviors[fieldId] = { visible: false, required: true, clearOnHide: false };
        }
        fieldBehaviors[fieldId].required = true;
        fieldBehaviors[fieldId].visible = false;
        fieldBehaviors[fieldId].clearOnHide = false;
      });

      rule.then.clearOnHide?.forEach((fieldId) => {
        if (!fieldBehaviors[fieldId]) {
          fieldBehaviors[fieldId] = { visible: false, required: false };
        }
        fieldBehaviors[fieldId].clearOnHide = true;
      });

      rule.then.showIfProvided?.forEach((fieldId) => {
        if (!fieldBehaviors[fieldId]) {
          fieldBehaviors[fieldId] = { visible: false, required: false };
        }
        const fieldValue =
          formValues?.[fieldId] !== undefined
            ? formValues[fieldId]
            : (formData?.problem?.[fieldId] ?? formData?.rmaProblem?.[fieldId]);
        fieldBehaviors[fieldId].visible = isFieldValueProvided(fieldValue);
      });

      if (!options.accumulate) {
        return;
      }
    }
  });

  return fieldBehaviors;
}

/**
 * Convert field behaviors to field conditions (for updateFieldsById compatibility)
 *
 * @param {Object} fieldBehaviors - Field behaviors from evaluateConditionMatrix
 * @returns {Object} Field conditions { fieldId: { showWhen, requiredWhen } }
 *
 * @example
 * const behaviors = { atlasCaseNumber: { visible: true, required: true } };
 * const conditions = toFieldConditions(behaviors);
 * // { atlasCaseNumber: { showWhen: () => true, requiredWhen: () => true } }
 */
export function toFieldConditions(fieldBehaviors) {
  const fieldConditions = {};

  Object.entries(fieldBehaviors).forEach(([fieldId, behavior]) => {
    fieldConditions[fieldId] = {
      showWhen: () => behavior.visible,
      requiredWhen: () => behavior.required,
    };
  });

  return fieldConditions;
}

/**
 * Get summary statistics for a condition matrix (useful for debugging/analytics)
 *
 * @param {Array} conditionMatrix - Array of rules
 * @returns {Object} Statistics
 *
 * @example
 * const stats = getMatrixStats(conditionMatrix);
 * console.log(stats);
 * // { totalRules: 5, totalFields: 14, crossSectionRules: 1, alwaysAppliedRules: 1 }
 */
export function getMatrixStats(conditionMatrix) {
  if (!Array.isArray(conditionMatrix)) {
    return {
      totalRules: 0,
      totalFields: 0,
      crossSectionRules: 0,
      alwaysAppliedRules: 0,
    };
  }

  const allFields = new Set();
  let crossSectionRules = 0;

  conditionMatrix.forEach((rule) => {
    rule.then?.show?.forEach((f) => allFields.add(f));
    rule.then?.hide?.forEach((f) => allFields.add(f));
    rule.then?.require?.forEach((f) => allFields.add(f));
    rule.then?.optional?.forEach((f) => allFields.add(f));
    rule.then?.showIfProvided?.forEach((f) => allFields.add(f));

    if (rule.when && Object.keys(rule.when).some((key) => key.includes("."))) {
      crossSectionRules++;
    }
  });

  return {
    totalRules: conditionMatrix.length,
    totalFields: allFields.size,
    crossSectionRules,
    alwaysAppliedRules: conditionMatrix.filter((r) => !r.when || Object.keys(r.when).length === 0)
      .length,
  };
}

/**
 * Debug helper: Get all matching rules for current form state
 *
 * @param {Array} conditionMatrix - Array of rules
 * @param {Object} formValues - Current section values
 * @param {Object} formData - Global form data
 * @returns {Array} Array of matching rules with their names
 */
export function getMatchingRules(conditionMatrix, formValues, formData) {
  if (!Array.isArray(conditionMatrix)) {
    return [];
  }

  return conditionMatrix
    .filter((rule) => ruleMatches(rule, formValues, formData))
    .map((rule) => ({
      ruleName: rule.ruleName || "Unnamed Rule",
      description: rule.description,
    }));
}
