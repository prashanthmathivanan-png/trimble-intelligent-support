/**
 * SessionStorage keys for persisting table state
 * @const {Object}
 */
export const STORAGE_KEYS = {
  FILTERS: "casesTable_filters",
  SEARCH_TERM: "casesTable_searchTerm",
  SORT_KEY: "casesTable_sortKey",
};

/**
 * Load persisted state from sessionStorage
 * @param {string} key - Storage key
 * @param {*} defaultValue - Default value if nothing is stored
 * @returns {*} Parsed value from storage or default value
 */
export const loadFromStorage = (key, defaultValue) => {
  try {
    const item = sessionStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error loading ${key} from sessionStorage:`, error);
    return defaultValue;
  }
};

/**
 * Save state to sessionStorage
 * @param {string} key - Storage key
 * @param {*} value - Value to store
 */
export const saveToStorage = (key, value) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error saving ${key} to sessionStorage:`, error);
  }
};
