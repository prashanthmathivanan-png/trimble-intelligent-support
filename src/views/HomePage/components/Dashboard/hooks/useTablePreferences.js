import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import TablePreferencesService, {
  TABLE_PREFERENCES_UPDATED,
  tablePreferencesStorageKey,
} from "../../../../../services/TablePreferencesService/tablePreferencesService";
import { DASHBOARD_SCOPES } from "../utils/dashboardScopeUtils";

const SCOPE = "casesTable";
const SAVE_DEBOUNCE_MS = 300;

export const DENSITIES = ["compact", "comfortable"];

const buildDefaults = (allColumns) => ({
  columnOrder: allColumns.map((c) => c.id),
  hiddenColumns: [],
  pinFirstColumn: false,
  density: "comfortable",
  showAnalytics: true,
  dashboardScope: DASHBOARD_SCOPES.ME,
  views: [],
  activeViewId: null,
});

/** Keep stored prefs valid when columns are added/removed in code later. */
const reconcile = (stored, allColumns) => {
  const defaults = buildDefaults(allColumns);
  if (!stored) return defaults;
  const ids = new Set(allColumns.map((c) => c.id));
  const order = (stored.columnOrder || []).filter((id) => ids.has(id));
  allColumns.forEach((c) => {
    if (!order.includes(c.id)) order.push(c.id);
  });
  const dashboardScope =
    stored.dashboardScope === DASHBOARD_SCOPES.COMPANY
      ? DASHBOARD_SCOPES.COMPANY
      : DASHBOARD_SCOPES.ME;

  return {
    ...defaults,
    ...stored,
    columnOrder: order,
    hiddenColumns: (stored.hiddenColumns || []).filter((id) => ids.has(id)),
    views: stored.views || [],
    showAnalytics: stored.showAnalytics !== false,
    dashboardScope,
  };
};

/**
 * Persisted, per-user preferences for the cases table.
 * @param {Array} allColumns - full column definitions
 * @param {string} [userId]
 */
export const useTablePreferences = (allColumns, userId) => {
  const [prefs, setPrefs] = useState(() => buildDefaults(allColumns));
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    let cancelled = false;
    TablePreferencesService.load(SCOPE, userId).then((stored) => {
      if (cancelled) return;
      setPrefs(reconcile(stored, allColumns));
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, allColumns]);

  useEffect(() => {
    if (!loaded) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(
      () => TablePreferencesService.save(SCOPE, userId, prefs),
      SAVE_DEBOUNCE_MS
    );
    return () => clearTimeout(saveTimer.current);
  }, [prefs, loaded, userId]);

  useEffect(() => {
    const storageKey = tablePreferencesStorageKey(SCOPE, userId);
    const applyStored = (stored) => {
      if (!stored) return;
      setPrefs((prev) => {
        const next = reconcile(stored, allColumns);
        if (
          prev.dashboardScope === next.dashboardScope &&
          JSON.stringify(prev) === JSON.stringify(next)
        ) {
          return prev;
        }
        return next;
      });
    };

    const onCustom = (event) => {
      const { scope, userId: eventUserId, preferences } = event.detail || {};
      if (scope !== SCOPE || (userId || "anonymous") !== eventUserId) return;
      applyStored(preferences);
    };

    const onStorage = (event) => {
      if (event.key !== storageKey || !event.newValue) return;
      try {
        applyStored(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed preference payloads.
      }
    };

    window.addEventListener(TABLE_PREFERENCES_UPDATED, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(TABLE_PREFERENCES_UPDATED, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, [allColumns, userId]);

  const update = useCallback((patch) => {
    setPrefs((p) => ({ ...p, ...patch, activeViewId: patch.activeViewId ?? null }));
  }, []);

  const toggleColumn = useCallback((id) => {
    setPrefs((p) => {
      const hidden = p.hiddenColumns.includes(id)
        ? p.hiddenColumns.filter((h) => h !== id)
        : [...p.hiddenColumns, id];
      return { ...p, hiddenColumns: hidden, activeViewId: null };
    });
  }, []);

  const moveColumn = useCallback((fromId, toId) => {
    if (fromId === toId) return;
    setPrefs((p) => {
      const order = [...p.columnOrder];
      const from = order.indexOf(fromId);
      const to = order.indexOf(toId);
      if (from < 0 || to < 0) return p;
      order.splice(from, 1);
      order.splice(to, 0, fromId);
      return { ...p, columnOrder: order, activeViewId: null };
    });
  }, []);

  const setDensity = useCallback((density) => update({ density }), [update]);
  const setShowAnalytics = useCallback(
    (showAnalytics) => setPrefs((p) => ({ ...p, showAnalytics: showAnalytics !== false })),
    []
  );
  const setDashboardScope = useCallback(
    (dashboardScope) => {
      setPrefs((p) => {
        const next = {
          ...p,
          dashboardScope:
            dashboardScope === DASHBOARD_SCOPES.COMPANY
              ? DASHBOARD_SCOPES.COMPANY
              : DASHBOARD_SCOPES.ME,
        };
        if (loaded) {
          void TablePreferencesService.save(SCOPE, userId, next);
        }
        return next;
      });
    },
    [loaded, userId]
  );
  const setPinFirstColumn = useCallback((pinFirstColumn) => update({ pinFirstColumn }), [update]);

  const resetLayout = useCallback(() => {
    setPrefs((p) => ({
      ...buildDefaults(allColumns),
      views: p.views,
      dashboardScope: p.dashboardScope || DASHBOARD_SCOPES.ME,
    }));
  }, [allColumns]);

  const saveView = useCallback((name, { filters, sortKey }) => {
    const id = `view_${Date.now()}`;
    setPrefs((p) => ({
      ...p,
      activeViewId: id,
      views: [
        ...p.views,
        {
          id,
          name,
          filters,
          sortKey,
          columnOrder: p.columnOrder,
          hiddenColumns: p.hiddenColumns,
          pinFirstColumn: p.pinFirstColumn,
          density: p.density,
        },
      ],
    }));
  }, []);

  const deleteView = useCallback((id) => {
    setPrefs((p) => ({
      ...p,
      views: p.views.filter((v) => v.id !== id),
      activeViewId: p.activeViewId === id ? null : p.activeViewId,
    }));
  }, []);

  /** Applies layout part of a view; caller applies filters/sort. */
  const applyViewLayout = useCallback(
    (view) => {
      setPrefs((p) => {
        const merged = reconcile(view, allColumns);
        return {
          ...p,
          columnOrder: merged.columnOrder,
          hiddenColumns: merged.hiddenColumns,
          pinFirstColumn: !!view.pinFirstColumn,
          density: view.density || "comfortable",
          activeViewId: view.id,
        };
      });
    },
    [allColumns]
  );

  const defaults = useMemo(() => buildDefaults(allColumns), [allColumns]);
  const isCustomized = useMemo(
    () =>
      JSON.stringify([prefs.columnOrder, prefs.hiddenColumns, prefs.pinFirstColumn, prefs.density, prefs.showAnalytics]) !==
      JSON.stringify([
        defaults.columnOrder,
        defaults.hiddenColumns,
        defaults.pinFirstColumn,
        defaults.density,
        defaults.showAnalytics,
      ]),
    [prefs, defaults]
  );

  const visibleColumns = useMemo(() => {
    const byId = new Map(allColumns.map((c) => [c.id, c]));
    return prefs.columnOrder
      .filter((id) => !prefs.hiddenColumns.includes(id))
      .map((id) => byId.get(id))
      .filter(Boolean);
  }, [allColumns, prefs.columnOrder, prefs.hiddenColumns]);

  return {
    prefs,
    visibleColumns,
    isCustomized,
    toggleColumn,
    moveColumn,
    setDensity,
    setPinFirstColumn,
    setShowAnalytics,
    setDashboardScope,
    resetLayout,
    saveView,
    deleteView,
    applyViewLayout,
  };
};

export default useTablePreferences;
