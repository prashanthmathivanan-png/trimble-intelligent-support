import { describe, expect, it } from "vitest";
import {
  CASE_REASONS_STORAGE_KEY,
  CASE_REASONS_STORAGE_KEY_V1,
  SLOT_TYPES,
} from "../data/caseReasons";
import {
  addSlot,
  buildPickerGroups,
  buildPickerItems,
  getDefaultConfig,
  isPickerEmpty,
  isPickerItemDisabled,
  isDefaultConfig,
  migrateV1Config,
  removeSlot,
  reorderTopLevel,
  sanitizeConfig,
} from "./caseReasonsUtils";

describe("caseReasonsUtils slots", () => {
  it("defaults to four category/single slots in legacy order", () => {
    const config = getDefaultConfig();
    expect(config.slots).toHaveLength(4);
    expect(config.slots.map((slot) => slot.id)).toEqual([
      "support",
      "rma",
      "misshipment",
      "warranty-claim",
    ]);
  });

  it("migrates v1 order and visibility into v2 slots", () => {
    const migrated = migrateV1Config({
      order: ["warranty-claim", "support", "unknown-id"],
      visibility: { rma: false, "technical-support": false },
    });

    expect(migrated.slots.map((slot) => slot.id)).toEqual(["warranty-claim", "support"]);
    expect(migrated.visibility.rma).toBe(false);
    expect(migrated.visibility["technical-support"]).toBe(false);
    expect(migrated.visibility.support).toBe(true);
  });

  it("adds, removes, and reorders slots", () => {
    let config = getDefaultConfig();
    config = removeSlot(config, "support");
    config = addSlot(config, {
      type: SLOT_TYPES.TICKET,
      id: "tpp-support",
      parentId: "support",
    });
    expect(config.slots.some((slot) => slot.id === "tpp-support")).toBe(true);
    config = reorderTopLevel(config, "tpp-support", "rma");
    expect(config.slots[0].id).toBe("tpp-support");
  });

  it("disables picker items when category or child already occupies a slot", () => {
    let config = removeSlot(getDefaultConfig(), "support");
    config = addSlot(config, {
      type: SLOT_TYPES.TICKET,
      id: "tpp-support",
      parentId: "support",
    });

    expect(
      isPickerItemDisabled(config, { kind: SLOT_TYPES.CATEGORY, id: "support" })
    ).toBe(true);
    expect(
      isPickerItemDisabled(config, { kind: SLOT_TYPES.TICKET, id: "tpp-support", parentId: "support" })
    ).toBe(true);
    expect(
      isPickerItemDisabled(config, { kind: SLOT_TYPES.TICKET, id: "technical-support", parentId: "support" })
    ).toBe(false);
  });

  it("hides default slots from the picker and reports empty when nothing remains", () => {
    const groups = buildPickerGroups(getDefaultConfig());
    expect(groups.slotCount).toBe(4);
    expect(groups.leftColumn).toHaveLength(0);
    expect(groups.rightColumn).toHaveLength(0);
    expect(isPickerEmpty(groups)).toBe(true);
    expect(buildPickerItems(getDefaultConfig())).toHaveLength(0);
  });

  it("exposes Add all and tickets after removing a category slot", () => {
    const config = removeSlot(getDefaultConfig(), "support");
    const groups = buildPickerGroups(config);
    const support = groups.leftColumn.find((group) => group.id === "support");
    expect(support?.canAddAll).toBe(true);
    expect(support?.tickets.length).toBeGreaterThan(0);
    expect(buildPickerItems(config).some((item) => item.id === "support")).toBe(true);
  });

  it("sanitizes unknown slot ids safely", () => {
    const next = sanitizeConfig({
      slots: [
        { type: SLOT_TYPES.SINGLE, id: "not-real" },
        { type: SLOT_TYPES.SINGLE, id: "misshipment" },
      ],
      visibility: {},
    });
    expect(next.slots).toHaveLength(1);
    expect(next.slots[0].id).toBe("misshipment");
  });

  it("documents storage keys", () => {
    expect(CASE_REASONS_STORAGE_KEY).toBe("tis.caseReasons.v2");
    expect(CASE_REASONS_STORAGE_KEY_V1).toBe("tis.caseReasons.v1");
  });

  it("detects default config", () => {
    expect(isDefaultConfig(getDefaultConfig())).toBe(true);
    expect(
      isDefaultConfig({
        ...getDefaultConfig(),
        visibility: { ...getDefaultConfig().visibility, rma: false },
      })
    ).toBe(false);
  });
});