export const AUTOCOMPLETE_CACHE_LIMIT = 32;

/**
 * Cache of successful autocomplete rows, keyed by the exact typed term.
 * A repeat read moves that term to the newest position. Past the limit, the least
 * recently used term is dropped.
 * @param {{ limit?: number }} [options]
 */
export const createAutocompleteResultCache = ({ limit = AUTOCOMPLETE_CACHE_LIMIT } = {}) => {
  const entries = new Map();

  const read = (term) => {
    const items = entries.get(term);
    if (!items) return undefined;

    entries.delete(term);
    entries.set(term, items);
    return items.slice();
  };

  const write = (term, items) => {
    if (entries.has(term)) entries.delete(term);
    entries.set(term, items.slice());

    while (entries.size > limit) {
      const oldestTerm = entries.keys().next().value;
      entries.delete(oldestTerm);
    }
  };

  return { read, write, size: () => entries.size };
};

/**
 * One cache for the browser tab. It survives leaving a form section and is
 * shared by every serial field until the tab is closed or reloaded.
 */
let sessionCache;

export const getAutocompleteSessionCache = () => {
  if (!sessionCache) {
    sessionCache = createAutocompleteResultCache();
  }
  return sessionCache;
};

export const resetAutocompleteSessionCache = () => {
  sessionCache = null;
};
