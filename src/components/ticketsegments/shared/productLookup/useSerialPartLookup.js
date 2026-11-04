import { useState, useCallback, useRef, useEffect } from "react";
import { getPartNumbers } from "../../../../services/ProductManagementServices/serialToPartService";
import {
  getProductDetails,
  tryGetServicePartDetails,
} from "../../../../services/ProductManagementServices/productService";

const normalizeLookupValue = (value) => String(value ?? "").trim();

/**
 * Shared hook for serial number -> part number lookup orchestration.
 * Both ProductInformation and ServiceProblem consume this to avoid duplicating
 * the serial-search -> populate-parts -> part-details flow.
 *
 * @param {Object} params
 * @param {string} params.caseType - case type value to pass to getProductDetails
 * @param {boolean} [params.enableServicePartFallback=false] - retry service-parts/details on product 404
 * @param {Object} params.callbacks - adapter callbacks for per-section behavior
 * @param {Function} params.callbacks.onSerialSuccess - called with (options) after successful serial lookup
 * @param {Function} params.callbacks.onSerialError - called with (error) on serial lookup failure
 * @param {Function} params.callbacks.onSerialEmpty - called with (serialNumber) when no parts found
 * @param {Function} params.callbacks.onPartSuccess - called with (responseData, partNumber, meta) after successful part details
 * @param {Function} params.callbacks.onPartError - called with (error, partNumber) on part details failure
 * @returns {Object} { loadingStates, partNumberOptions, handleSerialSearch, handlePartSearch, setPartNumberOptions }
 */
export const useSerialPartLookup = ({
  caseType,
  enableServicePartFallback = false,
  callbacks = {},
}) => {
  const [loadingStates, setLoadingStates] = useState({
    serialNumber: false,
    partNumber: false,
  });
  const [partNumberOptions, setPartNumberOptions] = useState([]);
  const latestSerialRequestIdRef = useRef(0);
  const latestPartRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const { onSerialSuccess, onSerialError, onSerialEmpty, onPartSuccess, onPartError } = callbacks;

  const runServicePartFallback = useCallback(
    async (partNumber, requestId) => {
      let servicePartData;
      try {
        servicePartData = await tryGetServicePartDetails(partNumber, caseType);
      } catch (error) {
        const isStillLatest = isMountedRef.current && requestId === latestPartRequestIdRef.current;
        if (!isStillLatest) {
          return { status: "stale" };
        }
        return { status: "error", error };
      }

      const isStillLatest = isMountedRef.current && requestId === latestPartRequestIdRef.current;

      if (!isStillLatest) {
        return { status: "stale" };
      }

      if (servicePartData) {
        if (onPartSuccess) {
          onPartSuccess(servicePartData, partNumber, { isServicePart: true });
        }
        return { status: "success", data: servicePartData };
      }

      return { status: "miss" };
    },
    [caseType, onPartSuccess]
  );

  /**
   * Performs serial number lookup to fetch available part numbers.
   * @param {string} serialNumber - trimmed serial number value
   * @returns {Promise<Array|null>} resolved options or null on failure
   */
  const handleSerialSearch = useCallback(
    async (serialNumber) => {
      const normalizedSerial = normalizeLookupValue(serialNumber);
      if (!normalizedSerial) return null;
      const requestId = ++latestSerialRequestIdRef.current;

      try {
        setLoadingStates((prev) => ({ ...prev, serialNumber: true }));
        setPartNumberOptions([]);

        const options = await getPartNumbers(normalizedSerial);
        const isLatestRequest = requestId === latestSerialRequestIdRef.current;
        if (!isMountedRef.current || !isLatestRequest) {
          return null;
        }

        if (!options || options.length === 0) {
          if (onSerialEmpty) onSerialEmpty(normalizedSerial);
          return null;
        }

        setPartNumberOptions(options);
        if (onSerialSuccess) onSerialSuccess(options);
        return options;
      } catch (err) {
        const isLatestRequest = requestId === latestSerialRequestIdRef.current;
        if (!isMountedRef.current || !isLatestRequest) {
          return null;
        }
        setPartNumberOptions([]);
        if (onSerialError) onSerialError(err);
        return null;
      } finally {
        const isLatestRequest = requestId === latestSerialRequestIdRef.current;
        if (isMountedRef.current && isLatestRequest) {
          setLoadingStates((prev) => ({ ...prev, serialNumber: false }));
        }
      }
    },
    [onSerialSuccess, onSerialError, onSerialEmpty]
  );

  /**
   * Performs part number details lookup.
   * @param {string} serialNumber - current serial number value
   * @param {string} partNumber - selected/entered part number
   * @returns {Promise<Object|null>} response data or null on failure
   */
  const handlePartSearch = useCallback(
    async (serialNumber, partNumber) => {
      const normalizedSerial = normalizeLookupValue(serialNumber);
      const normalizedPart = normalizeLookupValue(partNumber);
      if (!normalizedPart) return null;
      const requestId = ++latestPartRequestIdRef.current;

      try {
        setLoadingStates((prev) => ({ ...prev, partNumber: true }));

        const response = await getProductDetails(normalizedSerial, normalizedPart, caseType);
        const isLatestRequest = requestId === latestPartRequestIdRef.current;
        if (!isMountedRef.current || !isLatestRequest) {
          return null;
        }

        if (response?.data) {
          if (onPartSuccess) onPartSuccess(response.data, normalizedPart);
          return response.data;
        }

        if (enableServicePartFallback) {
          const fallbackResult = await runServicePartFallback(normalizedPart, requestId);
          if (fallbackResult.status === "success") {
            return fallbackResult.data;
          }
          if (fallbackResult.status === "stale") {
            return null;
          }
          if (fallbackResult.status === "error") {
            if (onPartError) onPartError(fallbackResult.error, normalizedPart);
            return null;
          }

          const notFoundError = new Error("Product details not found.");
          notFoundError.statusCode = 404;
          if (onPartError) onPartError(notFoundError, normalizedPart);
          return null;
        }

        return null;
      } catch (err) {
        const isLatestRequest = requestId === latestPartRequestIdRef.current;
        if (!isMountedRef.current || !isLatestRequest) {
          return null;
        }

        if (enableServicePartFallback && err.statusCode === 404) {
          const fallbackResult = await runServicePartFallback(normalizedPart, requestId);
          if (fallbackResult.status === "success") {
            return fallbackResult.data;
          }
          if (fallbackResult.status === "stale") {
            return null;
          }
          if (fallbackResult.status === "error") {
            if (onPartError) onPartError(fallbackResult.error, normalizedPart);
            return null;
          }
        }

        if (onPartError) onPartError(err, normalizedPart);
        return null;
      } finally {
        const isLatestRequest = requestId === latestPartRequestIdRef.current;
        if (isMountedRef.current && isLatestRequest) {
          setLoadingStates((prev) => ({ ...prev, partNumber: false }));
        }
      }
    },
    [caseType, enableServicePartFallback, onPartSuccess, onPartError, runServicePartFallback]
  );

  return {
    loadingStates,
    partNumberOptions,
    setPartNumberOptions,
    handleSerialSearch,
    handlePartSearch,
  };
};
