import { useCallback, useEffect, useRef, useState } from "react";
import { AUTOCOMPLETE_DEFAULT_LIMIT } from "../../../../services/ProductManagementServices/productAutocompleteService";
import { appendAutocompleteLimitNotice } from "../../../common/FormSectionAutocomplete/autocompleteLimitNotice";
import { getAutocompleteSessionCache } from "./autocompleteResultCache";

export const AUTOCOMPLETE_MIN_TERM_LENGTH = 3;
export const AUTOCOMPLETE_MAX_TERM_LENGTH = 255;
export const AUTOCOMPLETE_DEBOUNCE_MS = 300;

export const AUTOCOMPLETE_COPY = {
  tooShort: "Type at least 3 characters",
  empty: "No matches",
  authError: "Authentication error: Please log in again to continue.",
  invalidTerm: "Enter between 3 and 255 characters.",
  searching: "Searching...",
};

/**
 * Menu chrome for a typeahead status. Empty HTTP results are not field errors.
 * @param {string} status
 */
export const getAutocompleteMenuState = (status) => {
  if (status === "loading") {
    return {
      showSpinner: false,
      noResults: {
        ariaLabel: AUTOCOMPLETE_COPY.searching,
        label: AUTOCOMPLETE_COPY.searching,
        subLabel: "",
      },
    };
  }

  if (status === "too-short") {
    return {
      showSpinner: false,
      noResults: {
        ariaLabel: AUTOCOMPLETE_COPY.tooShort,
        label: AUTOCOMPLETE_COPY.tooShort,
        subLabel: "",
      },
    };
  }

  if (status === "empty") {
    return {
      showSpinner: false,
      noResults: {
        ariaLabel: AUTOCOMPLETE_COPY.empty,
        label: AUTOCOMPLETE_COPY.empty,
        subLabel: "",
      },
    };
  }

  return { showSpinner: false, noResults: undefined };
};

const isAbortError = (error) => error?.name === "AbortError";

/**
 * Debounced, cancellable typeahead. Call `searchSuggestions` on each keystroke.
 * The hook trims only to decide whether to call; the search function receives the raw term.
 *
 * @param {object} params
 * @param {(term: string, options: { signal: AbortSignal }) => Promise<Array>} params.search
 * @param {boolean} [params.enabled=true]
 * @param {number} [params.debounceMs=300]
 */
export const useProductAutocomplete = ({
  search,
  enabled = true,
  debounceMs = AUTOCOMPLETE_DEBOUNCE_MS,
} = {}) => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const requestIdRef = useRef(0);
  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const lastGoodItemsRef = useRef([]);
  const resultCacheRef = useRef(null);
  if (!resultCacheRef.current) {
    resultCacheRef.current = getAutocompleteSessionCache();
  }
  const enabledRef = useRef(enabled);
  const isMountedRef = useRef(true);
  const searchRef = useRef(search);

  enabledRef.current = enabled;
  searchRef.current = search;

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const abortInFlight = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };

  const clearSuggestions = useCallback(() => {
    clearTimer();
    abortInFlight();
    requestIdRef.current += 1;
    lastGoodItemsRef.current = [];
    setItems([]);
    setStatus("idle");
    setErrorMessage("");
  }, []);

  useEffect(() => {
    if (enabled) return undefined;

    clearTimer();
    abortInFlight();
    requestIdRef.current += 1;
    setItems([]);
    setStatus("idle");
    setErrorMessage("");
    return undefined;
  }, [enabled]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimer();
      abortInFlight();
    };
  }, []);

  const applyError = (error, requestId) => {
    if (!isMountedRef.current || requestId !== requestIdRef.current) return;

    const statusCode = error?.statusCode;
    if (statusCode === 401 || /Authentication required|Unauthorized/i.test(error?.message || "")) {
      setItems(lastGoodItemsRef.current);
      setStatus(lastGoodItemsRef.current.length > 0 ? "ready" : "error");
      setErrorMessage(AUTOCOMPLETE_COPY.authError);
      return;
    }

    // A failed suggestion search stays off the field. Enter still reports
    // a failed part lookup. A signed-out session is the one message we keep.
    setErrorMessage("");
    if (statusCode >= 500 && lastGoodItemsRef.current.length > 0) {
      setItems(lastGoodItemsRef.current);
      setStatus("ready");
      return;
    }

    setItems([]);
    setStatus("idle");
  };

  const searchSuggestions = useCallback(
    (term) => {
      if (!enabledRef.current) return;

      const rawTerm = String(term ?? "");
      const trimmedLength = rawTerm.trim().length;

      clearTimer();
      abortInFlight();
      const requestId = ++requestIdRef.current;

      if (trimmedLength === 0) {
        lastGoodItemsRef.current = [];
        setItems([]);
        setStatus("idle");
        setErrorMessage("");
        return;
      }

      if (trimmedLength < AUTOCOMPLETE_MIN_TERM_LENGTH) {
        lastGoodItemsRef.current = [];
        setItems([]);
        setStatus("too-short");
        setErrorMessage("");
        return;
      }

      if (trimmedLength > AUTOCOMPLETE_MAX_TERM_LENGTH) {
        setItems([]);
        setStatus("error");
        setErrorMessage(AUTOCOMPLETE_COPY.invalidTerm);
        return;
      }

      const cachedItems = resultCacheRef.current.read(rawTerm);
      if (cachedItems) {
        lastGoodItemsRef.current = cachedItems;
        setItems(appendAutocompleteLimitNotice(cachedItems, rawTerm, AUTOCOMPLETE_DEFAULT_LIMIT));
        setStatus(cachedItems.length === 0 ? "empty" : "ready");
        setErrorMessage("");
        return;
      }

      setErrorMessage("");
      setStatus("loading");
      setItems([]);

      timerRef.current = setTimeout(async () => {
        if (!enabledRef.current || !isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        const controller = new AbortController();
        abortRef.current = controller;

        try {
          const nextItems = await searchRef.current(rawTerm, { signal: controller.signal });
          if (
            !isMountedRef.current ||
            requestId !== requestIdRef.current ||
            controller.signal.aborted
          ) {
            return;
          }

          const list = Array.isArray(nextItems) ? nextItems : [];
          resultCacheRef.current.write(rawTerm, list);
          lastGoodItemsRef.current = list;
          setItems(appendAutocompleteLimitNotice(list, rawTerm, AUTOCOMPLETE_DEFAULT_LIMIT));
          setStatus(list.length === 0 ? "empty" : "ready");
          setErrorMessage("");
        } catch (error) {
          if (isAbortError(error) || requestId !== requestIdRef.current) return;
          applyError(error, requestId);
        }
      }, debounceMs);
    },
    [debounceMs]
  );

  return {
    items,
    status,
    errorMessage,
    isLoading: status === "loading",
    searchSuggestions,
    clearSuggestions,
  };
};
