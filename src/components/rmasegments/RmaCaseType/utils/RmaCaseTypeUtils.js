import { useState, useRef } from "react";
import { resolveRequestReasons } from "../../../../services/ProductManagementServices/doaResolverService";
import { getProblemTypes } from "../../../../services/ProductManagementServices/problemTypeService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import {
  CASE_TYPES,
  isRmaDefectivePartCaseType,
  isRmaMisshipmentCaseType,
  isRmaNonDefectiveCaseType,
  isRmaSalesReturnCaseType,
  isRmaUpgradeCaseType,
  normalizeRmaCaseTypeSelection,
} from "../../../../enums/caseTypes";
import { getSerializationType } from "../../../../enums/problemTypes";

const CLASSIFICATION_LABELS = {
  [CASE_TYPES.RMA_REPAIR]: "Repair",
  [CASE_TYPES.RMA_REPLACEMENT]: "Replace",
  [CASE_TYPES.RMA_MISSHIPMENT]: "Mis-shipment",
  [CASE_TYPES.RMA_UPGRADE]: "Upgrade",
  [CASE_TYPES.RMA_SALES_RETURN]: "Sales Return",
};

const CASE_TYPE_SELECT_LABELS = {
  [CASE_TYPES.RMA_REPAIR]: "Repair/Replace",
  [CASE_TYPES.RMA_REPLACEMENT]: "Repair/Replace",
  [CASE_TYPES.RMA_UPGRADE]: "RMA Tech Upgrade",
  [CASE_TYPES.RMA_MISSHIPMENT]: "RMA Misshipment",
  "RMA Mis-Shipment": "RMA Misshipment",
  [CASE_TYPES.RMA_SALES_RETURN]: "Sales Return",
};

const SUPPORTED_INTAKE_TYPES = new Set([
  CASE_TYPES.RMA_REPAIR,
  CASE_TYPES.RMA_REPLACEMENT,
  CASE_TYPES.RMA_UPGRADE,
  CASE_TYPES.RMA_MISSHIPMENT,
  CASE_TYPES.RMA_SALES_RETURN,
  "RMA Mis-Shipment",
]);

const getEntryCaseType = (entry) =>
  normalizeRmaCaseTypeSelection(typeof entry === "string" ? entry : entry?.caseType || "");

export const EMPTY_MISSHIPMENT_PROBLEM = {
  problemType: "",
  subject: "",
  description: "",
  failureDescription: "",
  deliveryShipNumber: "",
  quantity: "1",
  requestReason: "",
  symptom: "",
  failure: "",
  bulletinDescription: "",
  serviceBulletins: [],
  reasonForApprovalRequest: "",
  stepsTakenToVerifyFailure: "",
  approverName: "",
  caseReferenceNumber: [],
  files: [],
};

const ELIGIBILITY_LABELS = {
  [CASE_TYPES.RMA_REPAIR]: "Repair Eligible",
  [CASE_TYPES.RMA_REPLACEMENT]: "Replace Eligible",
  [CASE_TYPES.RMA_UPGRADE]: "Tech Assurance Upgrade Eligible",
};

const ELIGIBILITY_DESCRIPTIONS = {
  [CASE_TYPES.RMA_REPAIR]: "Your device meets the initial criteria for service.",
  [CASE_TYPES.RMA_REPLACEMENT]: "Your device meets the initial criteria for replacement.",
  [CASE_TYPES.RMA_UPGRADE]:
    "Please confirm with your sales rep that newer technology is available before proceeding.",
};

/**
 * Maps a resolved RMA case type (API value) to its short display label.
 * @param {string} resolvedCaseType - API case type value
 * @returns {string} Short label
 */
export const getClassificationLabel = (resolvedCaseType) =>
  CLASSIFICATION_LABELS[resolvedCaseType] || "";

export const isSupportedRmaIntakeType = (caseType) => SUPPORTED_INTAKE_TYPES.has(caseType);

export const buildCaseTypeSelectOptions = (availableCaseTypes = []) => {
  const options = [{ label: "", value: "" }];
  const seen = new Set();

  availableCaseTypes.forEach((entry) => {
    const value = getEntryCaseType(entry);
    if (!value || seen.has(value)) return;

    seen.add(value);
    options.push({
      label: CASE_TYPE_SELECT_LABELS[value] || value,
      value: normalizeRmaCaseTypeSelection(value),
      visibleInMenu: true,
      disabled: !isSupportedRmaIntakeType(value),
    });
  });

  return options;
};

/**
 * Maps a resolved RMA case type to the user-facing eligibility badge label.
 * @param {string} resolvedCaseType - "RMA Repair" | "RMA Replacement" | ""
 * @returns {string} "Repair Eligible" | "Replace Eligible" | ""
 */
export const getEligibilityLabel = (resolvedCaseType) => ELIGIBILITY_LABELS[resolvedCaseType] || "";

/**
 * Maps a resolved RMA case type to the eligibility alert description.
 * @param {string} resolvedCaseType - "RMA Repair" | "RMA Replacement" | ""
 * @returns {string}
 */
export const getEligibilityDescription = (resolvedCaseType) =>
  ELIGIBILITY_DESCRIPTIONS[resolvedCaseType] || "";

/**
 * Builds the DOA Request Reason Resolution request body from the
 * Product Details v2 fields already persisted on `rmaProductInformation`.
 * @param {Object} productInformation - `formData.rmaProductInformation` slice
 * @param {boolean} outOfBoxFailure - The newly selected OOB value
 * @returns {Object} Resolver request context
 */
export const buildResolverContext = (productInformation = {}, outOfBoxFailure) => ({
  serviceType: productInformation.partServiceType ?? null,
  isSerialized: !!productInformation.isSerialized,
  registrationStatus: productInformation.registrationStatus ?? null,
  shipDate: productInformation.shipDate ?? null,
  outOfBoxFailure: !!outOfBoxFailure,
  warranties: productInformation.warranties || [],
});

/**
 * Determines whether the DOA resolution flipped the base classification
 * from Repair to Replacement (tracked for analytics / draft state).
 * @param {string} baseCaseType - Classification before this OOB answer
 * @param {string} resolvedCaseType - Classification returned by the resolver
 * @returns {boolean}
 */
export const didFlipToReplacement = (baseCaseType, resolvedCaseType) =>
  baseCaseType === CASE_TYPES.RMA_REPAIR && resolvedCaseType === CASE_TYPES.RMA_REPLACEMENT;

const mapProblemTypeOptions = (items = []) =>
  [{ label: "", value: "" }].concat(
    items
      .filter((item) => item?.code || item?.displayName)
      .map((item) => ({
        label: item.displayName || item.code,
        value: item.code || item.displayName,
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  );

/**
 * True when Product Details base is Repair but the persisted draft is Replacement (DOA flip).
 * @param {string} productCaseType - Classification from Product Details v2
 * @param {string} draftCaseType - Classification stored on the draft
 * @returns {boolean}
 */
export const isDoaConvertedDraft = (productCaseType, draftCaseType) =>
  productCaseType === CASE_TYPES.RMA_REPAIR && draftCaseType === CASE_TYPES.RMA_REPLACEMENT;

/**
 * When Product Details already classifies as Replacement, or the product is
 * non-serialized (e.g. service part alone), the DOA resolve API must not be
 * called — Replacement/non-serialized products cannot convert via DOA.
 * @param {string} productCaseType - Classification from Product Details v2
 * @param {Object} [productInformation] - `formData.rmaProductInformation` slice
 * @returns {boolean}
 */
export const shouldSkipDoaResolution = (productCaseType, productInformation = {}) =>
  productCaseType === CASE_TYPES.RMA_REPLACEMENT || productInformation.isSerialized === false;

/**
 * True when a DOA-converted Replacement draft is re-resolved back to Repair (30-day window expired).
 * @param {string} resolvedCaseType - Classification returned by the resolver
 * @param {string} draftCaseType - Classification stored on the draft
 * @returns {boolean}
 */
export const isDoaWindowExpired = (resolvedCaseType, draftCaseType) =>
  draftCaseType === CASE_TYPES.RMA_REPLACEMENT && resolvedCaseType === CASE_TYPES.RMA_REPAIR;

/**
 * Applies a resolved Repair/Replacement classification to local form state and rmaProductInformation.
 * @param {Function} send - XState send function
 * @param {Function} setFormValues - rmaCaseType form state setter
 * @param {Object} params
 * @param {string} params.resolvedCaseType
 * @param {string[]} [params.resolvedRequestReasons]
 * @param {boolean} [params.doaFlipped]
 */
export const applyResolvedClassification = (
  send,
  setFormValues,
  { resolvedCaseType, resolvedRequestReasons = [], doaFlipped = false }
) => {
  setFormValues((prev) => ({
    ...prev,
    resolvedCaseType,
    doaFlipped,
  }));

  send({
    type: "UPDATE",
    section: "rmaProductInformation",
    data: {
      resolvedCaseType,
      resolvedRequestReasons,
      doaReconciled: true,
    },
  });
};

/**
 * Wires the Out of Box Failure radio to the DOA Request Reason Resolution API.
 * Persists the resolved classification/request reasons onto `rmaProductInformation`
 * (single source of truth for the mapper) and clears a stale `rmaProblem.requestReason`
 * when it is no longer part of the resolved list.
 *
 * calls via its validation `useEffect`, using `isResolving` and `doaReconciled` from
 * machine state to derive the correct state declaratively.
 *
 * @param {Object} componentState - `{ formValues, machineState }`
 * @param {Object} stateSetters - `{ setFormValues }`
 * @param {Function} send - XState send function
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} [validationHelpers]
 * @returns {{ fields: Array, handlers: Object, isResolving: boolean, resolveCaseType: Function, loadProblemTypes: Function }}
 */
export const useRmaCaseTypeForm = (
  componentState,
  stateSetters,
  send,
  fieldsWithBehaviors,
  validationHelpers,
  options = {}
) => {
  const { formValues, machineState } = componentState;
  const { setFormValues } = stateSetters;
  const { setFieldError, clearFieldMessage } = validationHelpers || {};
  const { caseTypeOptions = [] } = options;

  const [isResolving, setIsResolving] = useState(false);
  const resolveRequestIdRef = useRef(0);
  const problemTypesRequestIdRef = useRef(0);
  const problemTypesInFlightRef = useRef(null);

  const clearProblemSection = () => {
    const previousFiles = machineState?.context?.formData?.rmaProblem?.files || [];
    const orphanedAttachments = previousFiles
      .filter((item) => item && typeof item === "object" && "attachmentId" in item)
      .map((attachment) => attachment.attachmentId);

    send({
      type: "UPDATE",
      section: "rmaProblem",
      data: {
        ...EMPTY_MISSHIPMENT_PROBLEM,
        deletedAttachmentIds: orphanedAttachments,
      },
    });
  };

  const loadProblemTypes = async (isSerialized, options = {}) => {
    if (problemTypesInFlightRef.current) {
      return problemTypesInFlightRef.current;
    }

    // `silent` suppresses field errors on draft reopen (forwarded via applyMisshipmentSelection).
    const { silent = false } = options;
    const request = (async () => {
      const requestId = ++problemTypesRequestIdRef.current;

      try {
        setIsResolving(true);
        setFormValues((prev) => ({ ...prev, problemTypesLoaded: false }));
        const response = await getProblemTypes(getSerializationType(!!isSerialized));

        if (requestId !== problemTypesRequestIdRef.current) return null;

        const problemTypeOptions = mapProblemTypeOptions(response?.data || []);
        setFormValues((prev) => ({ ...prev, problemTypeOptions, problemTypesLoaded: true }));
        clearFieldMessage?.("selectedCaseType");
        return problemTypeOptions;
      } catch {
        if (requestId !== problemTypesRequestIdRef.current) return null;

        setFormValues((prev) => ({ ...prev, problemTypeOptions: [], problemTypesLoaded: false }));
        if (!silent) {
          setFieldError?.(
            "selectedCaseType",
            "Unable to load problem types. Please try selecting this case type again."
          );
        }
        return null;
      } finally {
        if (requestId === problemTypesRequestIdRef.current) {
          setIsResolving(false);
        }
      }
    })();

    problemTypesInFlightRef.current = request;
    try {
      return await request;
    } finally {
      if (problemTypesInFlightRef.current === request) {
        problemTypesInFlightRef.current = null;
      }
    }
  };

  /**
   * Calls the DOA Request Reason Resolution API for a given OOB answer and applies
   * the result to local form state + `rmaProductInformation` (cross-section). Shared by
   * the live radio-button handler and the silent draft-reload re-resolution.
   * @param {boolean} outOfBoxFailure - The OOB answer to resolve against
   * @param {string} baseCaseType - Classification before this OOB answer
   * @param {Object} [options]
   * @param {boolean} [options.silent=false] - Suppress field errors (draft reopen)
   * @param {string} [options.persistedResolvedCaseType=""] - Draft classification to restore on silent failure
   * @returns {Promise<{ resolvedCaseType: string, resolvedRequestReasons: string[], doaReconciled: boolean }|null>}
   */
  const resolveCaseType = async (outOfBoxFailure, baseCaseType, options = {}) => {
    // Intentional: silent draft reopen restores persistedResolvedCaseType without field errors.
    const { silent = false, persistedResolvedCaseType = "" } = options;
    const requestId = ++resolveRequestIdRef.current;
    const productInformation = machineState?.context?.formData?.rmaProductInformation || {};

    if (shouldSkipDoaResolution(baseCaseType, productInformation)) {
      const resolvedCaseType = baseCaseType;
      const resolvedRequestReasons = productInformation.resolvedRequestReasons || [];
      applyResolvedClassification(send, setFormValues, {
        resolvedCaseType,
        resolvedRequestReasons,
        doaFlipped: false,
      });
      return { resolvedCaseType, resolvedRequestReasons, doaReconciled: true };
    }

    try {
      setIsResolving(true);

      if (!silent) {
        // Toggle doaReconciled so downstream sections (e.g. rmaProblem) re-run their
        // post-resolve validation kick when classification stays the same (Repair->Repair).
        send({
          type: "UPDATE",
          section: "rmaProductInformation",
          data: { doaReconciled: false },
        });
      }

      const context = buildResolverContext(productInformation, outOfBoxFailure);
      const result = await resolveRequestReasons(context);

      if (requestId !== resolveRequestIdRef.current) return null;

      const resolvedCaseType = result?.caseType || baseCaseType;
      const resolvedRequestReasons = result?.requestReasons || [];
      const doaFlipped = didFlipToReplacement(baseCaseType, resolvedCaseType);

      applyResolvedClassification(send, setFormValues, {
        resolvedCaseType,
        resolvedRequestReasons,
        doaFlipped,
      });

      return { resolvedCaseType, resolvedRequestReasons, doaReconciled: true };
    } catch {
      if (requestId !== resolveRequestIdRef.current) return null;

      if (silent) {
        const fallbackCaseType = persistedResolvedCaseType || baseCaseType;
        const fallbackRequestReasons = productInformation.resolvedRequestReasons || [];

        setFormValues((prev) => ({
          ...prev,
          resolvedCaseType: fallbackCaseType,
          doaFlipped: false,
        }));

        send({
          type: "UPDATE",
          section: "rmaProductInformation",
          data: {
            resolvedCaseType: fallbackCaseType,
            doaReconciled: true,
          },
        });

        return {
          resolvedCaseType: fallbackCaseType,
          resolvedRequestReasons: fallbackRequestReasons,
          doaReconciled: true,
        };
      }

      send({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: { doaReconciled: false },
      });
      return null;
    } finally {
      if (requestId === resolveRequestIdRef.current) {
        setIsResolving(false);
      }
    }
  };

  const invalidatePendingResolutions = () => {
    resolveRequestIdRef.current += 1;
    problemTypesRequestIdRef.current += 1;
    // Drop the coalesced in-flight fetch so the next caller starts a new request.
    // The discarded promise still ignores its result via requestId; without this,
    // a Misshipment re-select would reuse it, return null, and leave isResolving true.
    problemTypesInFlightRef.current = null;
    setIsResolving(false);
  };

  // Misshipment runs inside the shared RMA flow and swaps the Problem section model.
  const applyMisshipmentSelection = async (selectedCaseType, applyOptions = {}) => {
    resolveRequestIdRef.current += 1;
    const productInformation = machineState?.context?.formData?.rmaProductInformation || {};

    setFormValues((prev) => ({
      ...prev,
      selectedCaseType,
      resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
      resolvedRequestReasons: [],
      baseCaseType: CASE_TYPES.RMA_MISSHIPMENT,
      outOfBoxFailure: null,
      doaFlipped: false,
      problemTypesLoaded: false,
    }));

    send({
      type: "UPDATE",
      section: "rmaProductInformation",
      data: {
        resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
        resolvedRequestReasons: [],
        doaReconciled: true,
      },
    });

    if (!applyOptions.preserveProblem) {
      clearProblemSection();
    }

    return loadProblemTypes(productInformation.isSerialized, applyOptions);
  };

  // Upgrade is a fixed classification path: no DOA resolution and no request reasons.
  const applyUpgradeSelection = (applyOptions = {}) => {
    resolveRequestIdRef.current += 1;

    setFormValues((prev) => ({
      ...prev,
      selectedCaseType: CASE_TYPES.RMA_UPGRADE,
      resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
      resolvedRequestReasons: [],
      baseCaseType: CASE_TYPES.RMA_UPGRADE,
      // Clear leftover Defective Part OOB on live switch; draft reopen can pass a value.
      outOfBoxFailure: "outOfBoxFailure" in applyOptions ? applyOptions.outOfBoxFailure : null,
      doaFlipped: false,
    }));

    send({
      type: "UPDATE",
      section: "rmaProductInformation",
      data: {
        resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
        resolvedRequestReasons: [],
        doaReconciled: true,
      },
    });

    if (!applyOptions.preserveProblem) {
      clearProblemSection();
    }
  };

  const applySalesReturnSelection = (selectedCaseType, options = {}) => {
    invalidatePendingResolutions();

    setFormValues((prev) => ({
      ...prev,
      selectedCaseType,
      resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
      resolvedRequestReasons: [],
      baseCaseType: CASE_TYPES.RMA_SALES_RETURN,
      outOfBoxFailure: null,
      doaFlipped: false,
      problemTypeOptions: [],
      problemTypesLoaded: true,
    }));

    send({
      type: "UPDATE",
      section: "rmaProductInformation",
      data: {
        resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
        resolvedRequestReasons: [],
        doaReconciled: true,
      },
    });

    if (!options.preserveProblem) {
      clearProblemSection();
    }
  };

  const handleSelectedCaseTypeChange = async (event) => {
    const rawSelectedCaseType = event?.detail?.target?.value || event?.target?.value || "";
    const selectedCaseType = normalizeRmaCaseTypeSelection(rawSelectedCaseType);

    if (!selectedCaseType) {
      invalidatePendingResolutions();
      setFormValues((prev) => ({
        ...prev,
        selectedCaseType: "",
        resolvedCaseType: "",
        outOfBoxFailure: null,
        doaFlipped: false,
        resolvedRequestReasons: [],
        problemTypeOptions: [],
        problemTypesLoaded: false,
      }));

      send({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: { resolvedCaseType: "", resolvedRequestReasons: [], doaReconciled: false },
      });

      clearProblemSection();
      return;
    }

    if (isRmaMisshipmentCaseType(selectedCaseType)) {
      await applyMisshipmentSelection(selectedCaseType);
      return;
    }

    if (isRmaUpgradeCaseType(selectedCaseType)) {
      applyUpgradeSelection();
      return;
    }

    if (isRmaSalesReturnCaseType(selectedCaseType)) {
      applySalesReturnSelection(selectedCaseType);
      return;
    }

    if (!isRmaDefectivePartCaseType(selectedCaseType)) {
      return;
    }

    invalidatePendingResolutions();
    const leavingSpecialCaseType =
      isRmaUpgradeCaseType(formValues.selectedCaseType) ||
      isRmaNonDefectiveCaseType(formValues.selectedCaseType);
    const productInformation = machineState?.context?.formData?.rmaProductInformation || {};
    const matchingOption = (productInformation.availableCaseTypes || []).find(
      (entry) => getEntryCaseType(entry) === selectedCaseType
    );
    const matchingRequestReasons =
      typeof matchingOption === "string" ? [] : matchingOption?.requestReasons || [];

    setFormValues((prev) => ({
      ...prev,
      selectedCaseType,
      resolvedCaseType: "",
      baseCaseType: selectedCaseType,
      outOfBoxFailure: null,
      doaFlipped: false,
      problemTypeOptions: [],
      problemTypesLoaded: false,
      resolvedRequestReasons: matchingRequestReasons,
    }));

    send({
      type: "UPDATE",
      section: "rmaProductInformation",
      data: {
        resolvedCaseType: "",
        resolvedRequestReasons: matchingRequestReasons,
        doaReconciled: false,
      },
    });

    if (leavingSpecialCaseType) {
      clearProblemSection();
    }
  };

  const handleOutOfBoxFailureChange = async (event) => {
    const rawValue = event?.target?.value;
    const nextValue = rawValue === true || rawValue === "true";

    setFormValues((prev) => ({ ...prev, outOfBoxFailure: nextValue }));

    if (isRmaUpgradeCaseType(formValues.selectedCaseType)) {
      // Upgrade is a fixed path; OOB must never trigger DOA reclassification.
      send({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
          resolvedRequestReasons: [],
          doaReconciled: true,
        },
      });
      return;
    }

    const productInformation = machineState?.context?.formData?.rmaProductInformation || {};
    const baseCaseType =
      formValues.baseCaseType ||
      formValues.selectedCaseType ||
      productInformation.resolvedCaseType ||
      "";

    if (shouldSkipDoaResolution(baseCaseType, productInformation)) {
      applyResolvedClassification(send, setFormValues, {
        resolvedCaseType: baseCaseType,
        resolvedRequestReasons: productInformation.resolvedRequestReasons || [],
        doaFlipped: false,
      });
      return;
    }

    const result = await resolveCaseType(nextValue, baseCaseType);
    if (!result) return;

    const currentRequestReason = machineState?.context?.formData?.rmaProblem?.requestReason;
    if (currentRequestReason && !result.resolvedRequestReasons.includes(currentRequestReason)) {
      send({
        type: "UPDATE",
        section: "rmaProblem",
        data: { requestReason: "" },
      });
    }
  };

  const fields = updateFieldsById(fieldsWithBehaviors, {
    selectedCaseType: (field) => {
      // RmaCaseType injects labeled options (Repair/Replace / Misshipment / Tech Upgrade).
      // Fall back to Product Details (or the current selection) for callers/tests that
      // don't pass options — preserves Misshipment draft reopen when availableCaseTypes is empty.
      if (caseTypeOptions.length > 0) {
        field.options = caseTypeOptions;
      } else {
        const availableCaseTypes =
          machineState?.context?.formData?.rmaProductInformation?.availableCaseTypes || [];
        const fallbackCaseTypes = availableCaseTypes.length
          ? availableCaseTypes
          : formValues.selectedCaseType
            ? [{ caseType: formValues.selectedCaseType }]
            : [];
        field.options = buildCaseTypeSelectOptions(fallbackCaseTypes);
      }
      field.onInputChange = handleSelectedCaseTypeChange;
      field.onInput = handleSelectedCaseTypeChange;
    },
    outOfBoxFailure: (field) => {
      field.onInputChange = handleOutOfBoxFailureChange;
    },
  });

  return {
    fields,
    handlers: { handleOutOfBoxFailureChange, handleSelectedCaseTypeChange },
    resolveCaseType,
    loadProblemTypes,
    applyMisshipmentSelection,
    applyUpgradeSelection,
    applySalesReturnSelection,
    invalidatePendingResolutions,
    isResolving,
  };
};
