import {
  CASE_REASON_IDS,
  CASE_REASONS,
  MAX_CASE_REASON_SLOTS,
  SLOT_TYPES,
} from "../data/caseReasons";

const reasonById = () => new Map(CASE_REASONS.map((reason) => [reason.id, reason]));

const allItemIds = () => {
  const ids = [];
  for (const reason of CASE_REASONS) {
    ids.push(reason.id);
    for (const child of reason.children || []) {
      ids.push(child.id);
    }
  }
  return ids;
};

const isValidSlotEntry = (slot) => {
  if (!slot || typeof slot !== "object" || !slot.id || !slot.type) {
    return false;
  }
  const map = reasonById();
  if (slot.type === SLOT_TYPES.CATEGORY || slot.type === SLOT_TYPES.SINGLE) {
    return Boolean(map.get(slot.id));
  }
  if (slot.type === SLOT_TYPES.TICKET) {
    const parent = map.get(slot.parentId);
    return Boolean(parent?.children?.some((child) => child.id === slot.id));
  }
  return false;
};

export const getDefaultConfig = () => ({
  slots: [
    { type: SLOT_TYPES.CATEGORY, id: "support" },
    { type: SLOT_TYPES.CATEGORY, id: "rma" },
    { type: SLOT_TYPES.SINGLE, id: "misshipment" },
    { type: SLOT_TYPES.SINGLE, id: "warranty-claim" },
  ],
  visibility: Object.fromEntries(allItemIds().map((id) => [id, true])),
});

/**
 * Picker disable rules:
 * - A category slot already present marks the category row and all its child tickets as disabled ("Added").
 * - A standalone ticket slot disables that ticket and the "Add full category" row for its parent category.
 * - A single top-level item (Misshipment, Warranty Claim) disables only itself when present.
 */
export const isPickerItemDisabled = (config, item) => {
  const occupiedIds = new Set(config.slots.map((slot) => slot.id));
  const occupiedCategoryIds = new Set(
    config.slots.filter((slot) => slot.type === SLOT_TYPES.CATEGORY).map((slot) => slot.id)
  );

  if (item.kind === SLOT_TYPES.CATEGORY) {
    if (occupiedIds.has(item.id)) {
      return true;
    }
    const parent = reasonById().get(item.id);
    return parent?.children?.some((child) => occupiedIds.has(child.id)) ?? false;
  }

  if (item.kind === SLOT_TYPES.TICKET) {
    if (occupiedIds.has(item.id)) {
      return true;
    }
    return occupiedCategoryIds.has(item.parentId);
  }

  if (item.kind === SLOT_TYPES.SINGLE) {
    return occupiedIds.has(item.id);
  }

  return false;
};

const buildCategoryPickerGroup = (config, reason) => {
  const occupiedIds = new Set(config.slots.map((slot) => slot.id));
  if (config.slots.some((slot) => slot.type === SLOT_TYPES.CATEGORY && slot.id === reason.id)) {
    return null;
  }

  const hasSlottedChild = reason.children?.some((child) => occupiedIds.has(child.id)) ?? false;
  const tickets = (reason.children || [])
    .filter((child) => !occupiedIds.has(child.id))
    .map((child) => ({
      kind: SLOT_TYPES.TICKET,
      id: child.id,
      parentId: reason.id,
      label: child.label,
    }));

  if (!hasSlottedChild && !tickets.length) {
    return null;
  }

  return {
    kind: SLOT_TYPES.CATEGORY,
    id: reason.id,
    label: reason.label,
    canAddAll: !hasSlottedChild,
    partialNote: hasSlottedChild,
    tickets,
  };
};

export const buildPickerGroups = (config) => {
  const singles = [];
  const occupiedIds = new Set(config.slots.map((slot) => slot.id));

  const leftColumn = [];
  const rightColumn = [];

  for (const reason of CASE_REASONS) {
    if (reason.children?.length) {
      const group = buildCategoryPickerGroup(config, reason);
      if (!group) {
        continue;
      }
      if (reason.id === CASE_REASON_IDS.SUPPORT) {
        leftColumn.push(group);
      } else {
        rightColumn.push(group);
      }
      continue;
    }

    if (!occupiedIds.has(reason.id)) {
      singles.push({
        kind: SLOT_TYPES.SINGLE,
        id: reason.id,
        label: reason.label,
      });
    }
  }

  if (singles.length) {
    rightColumn.push({
      kind: "other",
      id: "other",
      label: "Other",
      singles,
    });
  }

  return {
    slotCount: config.slots.length,
    maxSlots: MAX_CASE_REASON_SLOTS,
    leftColumn,
    rightColumn,
  };
};

export const isPickerEmpty = ({ leftColumn, rightColumn }) => {
  const hasCategoryContent = (group) =>
    group.canAddAll || group.tickets.length > 0 || group.partialNote;

  const leftVisible = leftColumn.some(hasCategoryContent);
  const rightVisible = rightColumn.some((group) => {
    if (group.kind === "other") {
      return group.singles.length > 0;
    }
    return hasCategoryContent(group);
  });

  return !leftVisible && !rightVisible;
};

export const buildPickerItems = (config) => {
  const items = [];
  const { leftColumn, rightColumn } = buildPickerGroups(config);

  for (const group of [...leftColumn, ...rightColumn]) {
    if (group.kind === "other") {
      for (const single of group.singles) {
        items.push({ ...single, disabled: false });
      }
      continue;
    }

    if (group.canAddAll) {
      items.push({
        kind: SLOT_TYPES.CATEGORY,
        id: group.id,
        label: group.label,
        sublabel: "Add all",
        disabled: false,
      });
    }

    for (const ticket of group.tickets) {
      items.push({ ...ticket, disabled: false });
    }
  }

  return items;
};

export const pickerItemToSlot = (item) => {
  if (item.kind === SLOT_TYPES.CATEGORY) {
    return { type: SLOT_TYPES.CATEGORY, id: item.id };
  }
  if (item.kind === SLOT_TYPES.TICKET) {
    return { type: SLOT_TYPES.TICKET, id: item.id, parentId: item.parentId };
  }
  return { type: SLOT_TYPES.SINGLE, id: item.id };
};

export const migrateV1Config = (v1Config) => {
  const map = reasonById();
  const slots = [];
  const seen = new Set();
  for (const id of v1Config?.order || []) {
    if (seen.has(id)) {
      continue;
    }
    const reason = map.get(id);
    if (!reason) {
      continue;
    }
    seen.add(id);
    if (reason.children?.length) {
      slots.push({ type: SLOT_TYPES.CATEGORY, id });
    } else {
      slots.push({ type: SLOT_TYPES.SINGLE, id });
    }
  }
  return sanitizeConfig({ slots, visibility: v1Config?.visibility || {} });
};

export const sanitizeConfig = (config) => {
  const defaults = getDefaultConfig();
  const validItems = new Set(allItemIds());

  const slots = [];
  const seenSlotIds = new Set();
  for (const slot of config?.slots || []) {
    if (!isValidSlotEntry(slot) || seenSlotIds.has(slot.id)) {
      continue;
    }
    seenSlotIds.add(slot.id);
    slots.push({ ...slot });
    if (slots.length >= MAX_CASE_REASON_SLOTS) {
      break;
    }
  }

  if (!slots.length) {
    return defaults;
  }

  const visibility = { ...defaults.visibility };
  for (const [id, value] of Object.entries(config?.visibility || {})) {
    if (validItems.has(id)) {
      visibility[id] = Boolean(value);
    }
  }

  return { slots, visibility };
};

export const configsEqual = (left, right) =>
  JSON.stringify(sanitizeConfig(left)) === JSON.stringify(sanitizeConfig(right));

export const isDefaultConfig = (config) => configsEqual(config, getDefaultConfig());

export const toggleItemVisibility = (config, itemId) => ({
  ...config,
  visibility: {
    ...config.visibility,
    [itemId]: !config.visibility[itemId],
  },
});

export const resolveSlot = (slot) => {
  const map = reasonById();
  if (slot.type === SLOT_TYPES.CATEGORY || slot.type === SLOT_TYPES.SINGLE) {
    return map.get(slot.id) ?? null;
  }
  if (slot.type === SLOT_TYPES.TICKET) {
    const parent = map.get(slot.parentId);
    const child = parent?.children?.find((entry) => entry.id === slot.id);
    if (!child) {
      return null;
    }
    return { ...child };
  }
  return null;
};

export const reorderTopLevel = (config, fromId, toId) => {
  if (!fromId || !toId || fromId === toId) {
    return config;
  }
  const fromIndex = config.slots.findIndex((slot) => slot.id === fromId);
  const toIndex = config.slots.findIndex((slot) => slot.id === toId);
  if (fromIndex === -1 || toIndex === -1) {
    return config;
  }
  const slots = [...config.slots];
  const [moved] = slots.splice(fromIndex, 1);
  slots.splice(toIndex, 0, moved);
  return { ...config, slots };
};

export const moveTopLevelBy = (config, id, direction) => {
  const index = config.slots.findIndex((slot) => slot.id === id);
  if (index === -1) {
    return config;
  }
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= config.slots.length) {
    return config;
  }
  return reorderTopLevel(config, id, config.slots[targetIndex].id);
};

export const addSlot = (config, slotEntry) => {
  if (config.slots.length >= MAX_CASE_REASON_SLOTS || !isValidSlotEntry(slotEntry)) {
    return config;
  }
  if (config.slots.some((slot) => slot.id === slotEntry.id)) {
    return config;
  }
  const candidate = { kind: slotEntry.type, id: slotEntry.id, parentId: slotEntry.parentId };
  if (isPickerItemDisabled(config, candidate)) {
    return config;
  }
  return { ...config, slots: [...config.slots, { ...slotEntry }] };
};

export const removeSlot = (config, slotId) => ({
  ...config,
  slots: config.slots.filter((slot) => slot.id !== slotId),
});

const isChildVisible = (config, child) => config.visibility[child.id] !== false;

const isReasonVisibleInView = (config, reason) => {
  if (config.visibility[reason.id] === false) {
    return false;
  }
  if (!reason.children?.length) {
    return true;
  }
  return reason.children.some((child) => isChildVisible(config, child));
};

export const getVisibleReasons = (config) => {
  const items = [];
  for (const slot of config.slots) {
    const reason = resolveSlot(slot);
    if (!reason) {
      continue;
    }
    if (slot.type === SLOT_TYPES.TICKET) {
      if (config.visibility[reason.id] !== false) {
        items.push(reason);
      }
      continue;
    }
    if (isReasonVisibleInView(config, reason)) {
      items.push(reason);
    }
  }
  return items;
};

export const getVisibleChildren = (config, reason) =>
  (reason.children || []).filter((child) => isChildVisible(config, child));

export const getOrderedReasons = (config) =>
  config.slots
    .map((slot) => ({ slot, reason: resolveSlot(slot) }))
    .filter((entry) => entry.reason)
    .map((entry) => entry.reason);

export const getOrderedSlotEntries = (config) =>
  config.slots
    .map((slot) => ({ slot, reason: resolveSlot(slot) }))
    .filter((entry) => entry.reason);

export const hasVisibleNavigableItem = (config) =>
  getVisibleReasons(config).some(
    (reason) =>
      (!reason.children?.length && reason.path) ||
      getVisibleChildren(config, reason).some((child) => child.path)
  );

export const hasConfigChanges = (savedConfig, draftConfig) =>
  !configsEqual(savedConfig, draftConfig);