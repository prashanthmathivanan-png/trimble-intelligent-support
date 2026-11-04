import { useRef } from "react";
import { getSerialAutocomplete } from "../../../../services/ProductManagementServices/productAutocompleteService";
import {
  AUTOCOMPLETE_MAX_TERM_LENGTH,
  getAutocompleteMenuState,
  useProductAutocomplete,
} from "./useProductAutocomplete";

export const SERIAL_COMMIT_HINT = "Press 'Enter' to search for part numbers";
export const SUPPORT_SERIAL_COMMIT_HINT = "Press 'Enter' to validate the serial number";

/**
 * Modus autocomplete reports the typed value on detail.target.
 * Plain inputs report it on target.
 * @param {Event} event
 */
export const readAutocompleteTypedValue = (event) => {
  const detailValue = event?.detail?.target?.value;
  if (detailValue !== undefined && detailValue !== null) return String(detailValue);
  if (event?.target?.value !== undefined && event?.target?.value !== null) {
    return String(event.target.value);
  }
  return "";
};

export const isSerialSelectionEcho = (lockRef, value) =>
  lockRef?.ignoreValue != null && value === lockRef.ignoreValue;

export const clearSerialSelectionEcho = (lockRef) => {
  if (lockRef) lockRef.ignoreValue = undefined;
};

/**
 * A suggestion pick and Enter can both fire. The lock skips the duplicate Enter
 * and ignores the selection's echoed input event so the next real edit still resets.
 * @param {{ current: boolean, ignoreValue?: string } | undefined} lockRef
 * @param {(serialOverride?: string) => void} commit
 */
export const createSerialCommitHandlers = (lockRef, commit) => {
  const handleItemSelect = (event) => {
    const serialNumber =
      event?.detail?.inputValue || event?.detail?.serialNumber || event?.detail?.value || "";
    if (lockRef) {
      lockRef.current = true;
      lockRef.ignoreValue = serialNumber;
    }
    commit(serialNumber);
  };

  const handleEnter = () => {
    setTimeout(() => {
      if (lockRef?.current) {
        lockRef.current = false;
        return;
      }
      commit();
    }, 0);
  };

  return { handleItemSelect, handleEnter };
};

/**
 * Warranty serial menu chrome: the hook owns debounce, and a part lookup
 * shows only the field spinner.
 * @param {object} field
 * @param {object} options
 */
export const applySerialTypeaheadField = (
  field,
  {
    suggestions = [],
    status = "idle",
    lookupLoading = false,
    onValueChange,
    onItemSelect,
    onEnterClick,
    onIconClick,
  }
) => {
  const menu = getAutocompleteMenuState(status);
  const loading = Boolean(lookupLoading);
  const handleValueChange = (event) => {
    onValueChange?.(readAutocompleteTypedValue(event));
  };

  field.items = loading ? [] : suggestions;
  field.showSpinner = loading ? false : menu.showSpinner;
  field.noResults = loading ? undefined : menu.noResults;
  field.shouldCloseMenu = loading;
  field["debounce-ms"] = 0;
  field.onInputChange = handleValueChange;
  field.onItemSelect = onItemSelect;
  field.onEnterClick = onEnterClick;
  field.iconForSearch = false;
  field.isLoading = loading;
  field.autocompleteVariant = "serial";
  if (onIconClick) field.onIconClick = onIconClick;
};

/**
 * Ignore a selection echo. Otherwise clear the lock, search the typed term,
 * and keep the Enter hint on a non-empty value.
 * @param {{ enterLockRef?: object, searchSuggestions?: (value: string) => void } | undefined} typeahead
 * @param {string} value
 * @param {{ setFieldInfo?: Function, fieldId?: string, message?: string }} [hint]
 * @returns {boolean} false when the keystroke is the selection echo and should not reset the form
 */
export const beginSerialTypeaheadEdit = (typeahead, value, hint) => {
  if (!typeahead) return true;
  if (isSerialSelectionEcho(typeahead.enterLockRef, value)) return false;
  clearSerialSelectionEcho(typeahead.enterLockRef);
  if (typeahead.enterLockRef) typeahead.enterLockRef.current = false;
  typeahead.searchSuggestions?.(value);
  const trimmedLength = String(value ?? "").trim().length;
  const withinTermLimit = trimmedLength > 0 && trimmedLength <= AUTOCOMPLETE_MAX_TERM_LENGTH;
  if (hint?.setFieldInfo && hint.fieldId && withinTermLimit) {
    hint.setFieldInfo(hint.fieldId, hint.message || SERIAL_COMMIT_HINT);
  }
  return true;
};

/**
 * A non-empty serial keeps the Enter hint. An empty value clears it.
 * Lookup handlers still clear the message after the part-number call.
 * @param {(fieldId: string) => void} clearFieldMessage
 * @param {string} fieldId
 * @param {string} value
 */
export const clearSerialMessageWhenEmpty = (clearFieldMessage, fieldId, value) => {
  if (String(value ?? "").trim().length === 0) clearFieldMessage?.(fieldId);
};

/**
 * Wire one inventory serial field to a typeahead result.
 * @param {object} field
 * @param {object | undefined} typeahead
 * @param {object} options
 */
export const attachSerialTypeahead = (
  field,
  typeahead,
  { lookupLoading = false, commit, onValueChange, onIconClick } = {}
) => {
  const { handleItemSelect, handleEnter } = createSerialCommitHandlers(
    typeahead?.enterLockRef,
    commit
  );
  applySerialTypeaheadField(field, {
    suggestions: typeahead?.items || [],
    status: typeahead?.status || "idle",
    lookupLoading,
    onValueChange,
    onItemSelect: handleItemSelect,
    onEnterClick: handleEnter,
    onIconClick: onIconClick === true ? handleEnter : onIconClick,
  });
};

/** One serial field's suggestions, cache, and selection lock. */
export const useInventorySerialTypeahead = () => {
  const autocomplete = useProductAutocomplete({ search: getSerialAutocomplete });
  const enterLockRef = useRef(false);

  return {
    items: autocomplete.items,
    status: autocomplete.status,
    errorMessage: autocomplete.errorMessage,
    searchSuggestions: autocomplete.searchSuggestions,
    clearSuggestions: autocomplete.clearSuggestions,
    enterLockRef,
  };
};
