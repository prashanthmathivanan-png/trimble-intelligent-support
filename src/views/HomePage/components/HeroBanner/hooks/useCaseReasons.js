import { useCallback, useState } from "react";
import {
  CASE_REASONS_STORAGE_KEY,
  CASE_REASONS_STORAGE_KEY_V1,
} from "../data/caseReasons";
import {
  addSlot,
  getDefaultConfig,
  hasConfigChanges,
  hasVisibleNavigableItem,
  isDefaultConfig,
  migrateV1Config,
  moveTopLevelBy,
  removeSlot,
  reorderTopLevel,
  sanitizeConfig,
  toggleItemVisibility,
} from "../utils/caseReasonsUtils";

const getSafeLocalStorage = () => {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
};

const readStoredConfig = () => {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return getDefaultConfig();
  }
  try {
    const v2Raw = storage.getItem(CASE_REASONS_STORAGE_KEY);
    if (v2Raw) {
      return sanitizeConfig(JSON.parse(v2Raw));
    }
    const v1Raw = storage.getItem(CASE_REASONS_STORAGE_KEY_V1);
    if (v1Raw) {
      return sanitizeConfig(migrateV1Config(JSON.parse(v1Raw)));
    }
    return getDefaultConfig();
  } catch {
    return getDefaultConfig();
  }
};

export const resetCaseReasonsStorage = () => {
  const storage = getSafeLocalStorage();
  storage?.removeItem(CASE_REASONS_STORAGE_KEY);
  storage?.removeItem(CASE_REASONS_STORAGE_KEY_V1);
};

const useCaseReasons = () => {
  const [savedConfig, setSavedConfig] = useState(readStoredConfig);
  const [draftConfig, setDraftConfig] = useState(null);

  const isCustomizing = draftConfig !== null;
  const hasChanges = isCustomizing && hasConfigChanges(savedConfig, draftConfig);
  const canSave = hasChanges && hasVisibleNavigableItem(draftConfig);
  const isAtDefault = isDefaultConfig(isCustomizing ? draftConfig : savedConfig);

  const startCustomizing = useCallback(() => {
    setDraftConfig({
      slots: savedConfig.slots.map((slot) => ({ ...slot })),
      visibility: { ...savedConfig.visibility },
    });
  }, [savedConfig]);

  const cancelCustomizing = useCallback(() => {
    setDraftConfig(null);
  }, []);

  const saveChanges = useCallback(() => {
    if (!draftConfig || !hasConfigChanges(savedConfig, draftConfig)) {
      return;
    }
    const next = sanitizeConfig(draftConfig);
    if (!hasVisibleNavigableItem(next)) {
      return;
    }
    setSavedConfig(next);
    setDraftConfig(null);
    getSafeLocalStorage()?.setItem(CASE_REASONS_STORAGE_KEY, JSON.stringify(next));
  }, [draftConfig, savedConfig]);

  const toggleVisibility = useCallback((itemId) => {
    setDraftConfig((current) => (current ? toggleItemVisibility(current, itemId) : current));
  }, []);

  const moveReasonTo = useCallback((fromId, toId) => {
    setDraftConfig((current) => (current ? reorderTopLevel(current, fromId, toId) : current));
  }, []);

  const moveReasonBy = useCallback((id, direction) => {
    setDraftConfig((current) => (current ? moveTopLevelBy(current, id, direction) : current));
  }, []);

  const addReasonSlot = useCallback((slotEntry) => {
    setDraftConfig((current) => (current ? addSlot(current, slotEntry) : current));
  }, []);

  const removeReasonSlot = useCallback((slotId) => {
    setDraftConfig((current) => (current ? removeSlot(current, slotId) : current));
  }, []);

  const resetToDefault = useCallback(() => {
    const next = getDefaultConfig();
    getSafeLocalStorage()?.removeItem(CASE_REASONS_STORAGE_KEY);
    getSafeLocalStorage()?.removeItem(CASE_REASONS_STORAGE_KEY_V1);
    setSavedConfig(next);
    if (isCustomizing) {
      setDraftConfig({
        slots: next.slots.map((slot) => ({ ...slot })),
        visibility: { ...next.visibility },
      });
    } else {
      setDraftConfig(null);
    }
  }, [isCustomizing]);

  return {
    savedConfig,
    draftConfig,
    activeConfig: isCustomizing ? draftConfig : savedConfig,
    isCustomizing,
    hasChanges,
    canSave,
    startCustomizing,
    cancelCustomizing,
    saveChanges,
    toggleVisibility,
    moveReasonTo,
    moveReasonBy,
    addReasonSlot,
    removeReasonSlot,
    resetToDefault,
    isAtDefault,
  };
};

export default useCaseReasons;