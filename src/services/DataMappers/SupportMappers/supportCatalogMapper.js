/**
 * Support Catalog mapper
 *
 * The Support catalog API returns a flat list of active industry/subset pairs.
 * Channel  = businessSector (label/value)
 * Business Area = coreApplication (label/value)
 *
 * Select options keep labels as values so existing condition matrices
 * (which match on "Geospatial", "Survey", etc.) continue to work.
 * Catalog codes and Salesforce ids are stored alongside the labels.
 */

export const EMPTY_OPTION = { label: "", value: "" };

const matchesChannel = (item, channel) =>
  item?.businessSectorLabel === channel || item?.businessSectorValue === channel;

const matchesBusinessArea = (item, businessArea) =>
  item?.coreApplicationLabel === businessArea || item?.coreApplicationValue === businessArea;

const toChannelOption = (item) => ({
  label: item.businessSectorLabel || item.businessSectorValue || "",
  value: item.businessSectorLabel || item.businessSectorValue || "",
});

const toBusinessAreaOption = (item) => ({
  label: item.coreApplicationLabel || item.coreApplicationValue || "",
  value: item.coreApplicationLabel || item.coreApplicationValue || "",
});

/**
 * Unique Channel (business sector) options from catalog items.
 *
 * @param {Array} items
 * @returns {Array<{ label: string, value: string }>}
 */
export const mapChannelOptions = (items = []) => {
  const seen = new Set();
  const options = [];

  items.forEach((item) => {
    const option = toChannelOption(item);
    if (!option.value || seen.has(option.value)) {
      return;
    }
    seen.add(option.value);
    options.push(option);
  });

  return options.length > 0 ? [EMPTY_OPTION, ...options] : [];
};

/**
 * Business Area (core application) options for a selected Channel.
 * A single valid subset is returned without a blank placeholder so the UI
 * can auto-select it (same behavior as TAP in the static rules).
 *
 * @param {Array} items
 * @param {string} channel
 * @returns {Array<{ label: string, value: string }>}
 */
export const mapBusinessAreaOptions = (items = [], channel) => {
  if (!channel) {
    return [];
  }

  const seen = new Set();
  const options = [];

  items.forEach((item) => {
    if (!matchesChannel(item, channel)) {
      return;
    }
    const option = toBusinessAreaOption(item);
    if (!option.value || seen.has(option.value)) {
      return;
    }
    seen.add(option.value);
    options.push(option);
  });

  if (options.length === 0) {
    return [];
  }

  return options.length === 1 ? options : [EMPTY_OPTION, ...options];
};

/**
 * Finds the catalog row for a Channel + Business Area pair.
 *
 * @param {Array} items
 * @param {string} channel
 * @param {string} businessArea
 * @returns {Object|null}
 */
export const findCatalogEntry = (items = [], channel, businessArea) => {
  if (!channel || !businessArea) {
    return null;
  }

  return (
    items.find(
      (item) => matchesChannel(item, channel) && matchesBusinessArea(item, businessArea)
    ) || null
  );
};

export const getAutoSelectedValue = (options = []) => {
  const real = options.filter((option) => option.value !== "");
  return real.length === 1 ? real[0].value : "";
};

/**
 * When a Channel has exactly one Business Area, return it for auto-select.
 *
 * @param {Array} items
 * @param {string} channel
 * @returns {string}
 */
export const getAutoBusinessArea = (items = [], channel) =>
  getAutoSelectedValue(mapBusinessAreaOptions(items, channel));

/**
 * Builds the extra classification fields stored with the selected pair.
 *
 * @param {Object|null} entry
 * @param {string} channel
 * @param {string} businessArea
 * @returns {Object}
 */
export const mapCatalogSelection = (entry, channel = "", businessArea = "") => ({
  businessSector: channel,
  businessSectorValue: entry?.businessSectorValue || channel,
  coreApplication: businessArea,
  coreApplicationValue: entry?.coreApplicationValue || businessArea,
  catalogId: entry?.catalogId || "",
  recordTypeId: entry?.recordTypeId || "",
});
