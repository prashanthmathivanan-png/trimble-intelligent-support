/**
 * Per-user table preferences persistence.
 *
 * PROTOTYPE: backed by localStorage behind an async interface so the UI never
 * touches storage directly. To make settings follow a user across devices,
 * replace the bodies of `load` and `save` with calls to a backend
 * user-preferences endpoint. No UI changes required.
 */
const STORAGE_PREFIX = "tis.tablePreferences.v1";

export const TABLE_PREFERENCES_UPDATED = "tis-table-preferences-updated";

const keyFor = (scope, userId) => `${STORAGE_PREFIX}.${userId || "anonymous"}.${scope}`;

export const tablePreferencesStorageKey = keyFor;

const notifyUpdated = (scope, userId, preferences) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(TABLE_PREFERENCES_UPDATED, {
      detail: { scope, userId: userId || "anonymous", preferences },
    })
  );
};

export const TablePreferencesService = {
  async load(scope, userId) {
    try {
      const raw = localStorage.getItem(keyFor(scope, userId));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async save(scope, userId, preferences) {
    try {
      localStorage.setItem(keyFor(scope, userId), JSON.stringify(preferences));
      notifyUpdated(scope, userId, preferences);
    } catch {
      // Silent: preferences are best-effort
    }
  },

  async reset(scope, userId) {
    try {
      localStorage.removeItem(keyFor(scope, userId));
    } catch {
      // Silent
    }
  },
};

export default TablePreferencesService;
