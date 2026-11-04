export const AUTOCOMPLETE_LIMIT_NOTICE_VALUE = "__RESULT_LIMIT_NOTICE__";
export const AUTOCOMPLETE_LIMIT_NOTICE = "Top 20 results are shown in the dropdown";

/**
 * Adds a non-selectable footer when the server returned a full page.
 * `label` stays the typed term so the autocomplete client filter keeps the row.
 * @param {Array} items
 * @param {string} term
 * @param {number} limit
 */
export const appendAutocompleteLimitNotice = (items, term, limit) => {
  if (!Array.isArray(items) || items.length < limit) return items;
  if (items.some((item) => item?.value === AUTOCOMPLETE_LIMIT_NOTICE_VALUE)) return items;

  return [
    ...items,
    {
      label: String(term ?? ""),
      value: AUTOCOMPLETE_LIMIT_NOTICE_VALUE,
      inputValue: "",
      visibleInMenu: true,
      disabled: true,
      focused: false,
      checkbox: false,
      subLabel: "",
      menuLabel: AUTOCOMPLETE_LIMIT_NOTICE,
    },
  ];
};
