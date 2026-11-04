import { useCallback, useMemo } from "react";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { ORDER_REFERENCE_TYPE } from "../data/ServicePartsSupportProblemFields";

export const SECTION_KEY = "servicePartsSupportProblem";

/** Maximum number of service parts that can be selected on a ticket (PRD technical cap). */
export const MAX_SERVICE_PARTS_SELECTION = 50;

const SERVICE_PARTS_MODAL_ID = "servicePartsSupportParts";
const ORDER_NUMBER_ENTER_TO_SEARCH_HINT = "Press Enter to Search";

/**
 * Normalize draft/API serviceParts values into chip objects.
 * @param {string|string[]|Object[]} value
 * @returns {Array<{id: string, partNumber: string}>}
 */
const normalizeServicePartsSelection = (value) => {
  if (!value) return [];

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    return trimmed
      .split(/[,;\n]+/)
      .map((part) => {
        const partNumber = part.trim();
        return { id: partNumber, partNumber };
      })
      .filter((part) => part.partNumber)
      .slice(0, MAX_SERVICE_PARTS_SELECTION);
  }

  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string") {
        const partNumber = item.trim();
        return partNumber ? { id: partNumber, partNumber } : null;
      }
      const partNumber = item?.partNumber || item?.servicePartNumber || item?.id || "";
      if (!partNumber) return null;
      return {
        ...item,
        id: item.id || partNumber,
        partNumber,
      };
    })
    .filter(Boolean)
    .slice(0, MAX_SERVICE_PARTS_SELECTION);
};

const getServicePartId = (part) => {
  if (typeof part === "string") return part;
  return part?.id || part?.partNumber || "";
};

const getOrderNumberLabel = (orderReferenceType) =>
  orderReferenceType === ORDER_REFERENCE_TYPE.PURCHASE_ORDER
    ? "Purchase Order Number"
    : "Sales Order Number";

const getOrderNotFoundMessage = (orderReferenceType) =>
  orderReferenceType === ORDER_REFERENCE_TYPE.PURCHASE_ORDER
    ? "Purchase order number could not be found"
    : "Sales order number could not be found";

export const buildInitialFormValues = (savedData = {}) => ({
  ...savedData,
  orderReferenceType: savedData.orderReferenceType || ORDER_REFERENCE_TYPE.SALES_ORDER,
  orderReferenceNumber: savedData.orderReferenceNumber || "",
  subject: savedData.subject || "",
  description: savedData.description || "",
  files: savedData.files || [],
  deletedAttachmentIds: savedData.deletedAttachmentIds || [],
  serviceParts: normalizeServicePartsSelection(savedData.serviceParts),
  orderLines: Array.isArray(savedData.orderLines) ? savedData.orderLines : [],
  orderLookupMatched: Boolean(savedData.orderLookupMatched),
});

const clearOrderLookupFields = (prev) => ({
  ...prev,
  orderLines: [],
  orderLookupMatched: false,
});

const applyOrderReferenceTypeChange = (prev, value) => ({
  ...prev,
  orderReferenceType: value,
  orderReferenceNumber: "",
  orderLines: [],
  orderLookupMatched: false,
});

const applyOrderReferenceNumberChange = (prev, value) => ({
  ...prev,
  orderReferenceNumber: value,
  orderLines: [],
  orderLookupMatched: false,
});

const applyOrderLookupSuccess = (prev, lines) => ({
  ...prev,
  orderLines: lines,
  orderLookupMatched: true,
});

const removeServicePartFromSelection = (serviceParts, partId) =>
  normalizeServicePartsSelection(serviceParts).filter(
    (part) => String(getServicePartId(part)) !== String(partId)
  );

const buildServicePartsModalOpenEvent = ({ serviceParts, onMultiSelect }) => ({
  type: "OPEN_MODAL",
  modal: SERVICE_PARTS_MODAL_ID,
  data: {
    currentSelectedParts: normalizeServicePartsSelection(serviceParts),
  },
  modalHandlers: {
    onMultiSelect,
  },
});

const applyServicePartsMultiSelect = (prev, selectedRows) => ({
  ...prev,
  serviceParts: normalizeServicePartsSelection(selectedRows),
});

/**
 * Order-status lookup is not wired to a backend API yet.
 * Returns undefined so callers treat lookup as a no-op until the API exists.
 * Held on an object so tests can replace `.lookup` without splitting modules.
 */
export const orderReferenceLookup = {
  lookup: async () => undefined,
};

/**
 * Service Parts Support Problem form hook: race-safe SO/PO order-reference
 * lookup (fills the read-only line table + success icon), field input
 * handlers, parts multi-select modal wiring, and field configuration.
 *
 * @param {Object} params
 * @param {Object} params.formValues
 * @param {Function} params.setFormValues
 * @param {Array} params.fieldsWithBehaviors
 * @param {boolean} params.isDisabled
 * @param {boolean} params.isOrderStatusReason
 * @param {boolean} params.isLookingUpOrder
 * @param {Function} params.setIsLookingUpOrder
 * @param {{ current: number }} params.lookupRequestIdRef
 * @param {Function} params.send
 * @param {Object} params.validationHelpers
 * @param {Function} params.handleFilesChange
 * @returns {{ handlers: { handleOrderReferenceLookup: Function }, fields: Array }}
 */
export const useServicePartsSupportProblemForm = ({
  formValues,
  setFormValues,
  fieldsWithBehaviors,
  isDisabled,
  isOrderStatusReason,
  isLookingUpOrder,
  setIsLookingUpOrder,
  lookupRequestIdRef,
  send,
  validationHelpers,
  handleFilesChange,
}) => {
  const { setFieldError, setFieldInfo, setFieldMessage, clearFieldMessage } =
    validationHelpers || {};

  const clearOrderLookupResult = useCallback(() => {
    setFormValues((prev) => clearOrderLookupFields(prev));
    clearFieldMessage?.("orderReferenceNumber");
  }, [clearFieldMessage, setFormValues]);

  const handleOrderReferenceLookup = useCallback(
    async (lookupOverrides = {}) => {
      if (isDisabled || !isOrderStatusReason) return;

      const orderReferenceType =
        lookupOverrides.orderReferenceType ?? formValues.orderReferenceType;
      const orderReferenceNumber = (
        lookupOverrides.orderReferenceNumber ??
        formValues.orderReferenceNumber ??
        ""
      )
        .toString()
        .trim();

      if (!orderReferenceNumber) {
        clearOrderLookupResult();
        return;
      }

      const requestId = ++lookupRequestIdRef.current;
      setIsLookingUpOrder(true);

      try {
        const match = await orderReferenceLookup.lookup({
          orderReferenceType,
          orderReferenceNumber,
        });

        if (requestId !== lookupRequestIdRef.current) {
          return;
        }

        // Lookup disabled (real API not wired yet) — leave field state unchanged.
        if (match === undefined) {
          return;
        }

        if (match?.lines?.length) {
          setFormValues((prev) => applyOrderLookupSuccess(prev, match.lines));
          clearFieldMessage?.("orderReferenceNumber");
        } else {
          setFormValues((prev) => clearOrderLookupFields(prev));
          setFieldError?.("orderReferenceNumber", getOrderNotFoundMessage(orderReferenceType));
        }
      } catch {
        if (requestId !== lookupRequestIdRef.current) {
          return;
        }
        setFormValues((prev) => clearOrderLookupFields(prev));
        setFieldMessage?.(
          "orderReferenceNumber",
          "Order lookup failed. Please try again.",
          "error"
        );
      } finally {
        if (requestId === lookupRequestIdRef.current) {
          setIsLookingUpOrder(false);
        }
      }
    },
    [
      clearFieldMessage,
      clearOrderLookupResult,
      formValues.orderReferenceNumber,
      formValues.orderReferenceType,
      isDisabled,
      isOrderStatusReason,
      lookupRequestIdRef,
      setFieldError,
      setFieldMessage,
      setFormValues,
      setIsLookingUpOrder,
    ]
  );

  const handleInputChange = useCallback(
    (event) => {
      const { name, value } = event.target;

      if (name === "orderReferenceType") {
        lookupRequestIdRef.current += 1;
        setIsLookingUpOrder(false);
        setFormValues((prev) => applyOrderReferenceTypeChange(prev, value));
        clearFieldMessage?.("orderReferenceNumber");
        return;
      }

      if (name === "orderReferenceNumber") {
        lookupRequestIdRef.current += 1;
        setIsLookingUpOrder(false);
        setFormValues((prev) => applyOrderReferenceNumberChange(prev, value));
        if (value.trim().length > 0) {
          setFieldInfo?.("orderReferenceNumber", ORDER_NUMBER_ENTER_TO_SEARCH_HINT);
        } else {
          clearFieldMessage?.("orderReferenceNumber");
        }
        return;
      }

      setFormValues((prev) => ({ ...prev, [name]: value }));
    },
    [clearFieldMessage, lookupRequestIdRef, setFieldInfo, setFormValues, setIsLookingUpOrder]
  );

  const handleServicePartsMultiSelect = useCallback(
    (selectedRows) => {
      setFormValues((prev) => applyServicePartsMultiSelect(prev, selectedRows));
      send({ type: "CLOSE_MODAL" });
    },
    [send, setFormValues]
  );

  const handleOpenServicePartsModal = useCallback(() => {
    send(
      buildServicePartsModalOpenEvent({
        serviceParts: formValues.serviceParts,
        onMultiSelect: handleServicePartsMultiSelect,
      })
    );
  }, [formValues.serviceParts, handleServicePartsMultiSelect, send]);

  const handleRemoveServicePart = useCallback(
    (partId) => {
      setFormValues((prev) => ({
        ...prev,
        serviceParts: removeServicePartFromSelection(prev.serviceParts, partId),
      }));
    },
    [setFormValues]
  );

  const fieldsWithHandlers = useMemo(() => {
    const orderNumberLabel = getOrderNumberLabel(formValues.orderReferenceType);

    return updateFieldsById(fieldsWithBehaviors, {
      orderReferenceType: (field) => {
        field.onInput = handleInputChange;
        field.onInputChange = handleInputChange;
      },
      orderReferenceNumber: (field) => {
        field.label = orderNumberLabel;
        field.onChange = handleInputChange;
        field.onInput = handleInputChange;
        field.onBlur = () => handleOrderReferenceLookup();
        field.onEnterClick = () => handleOrderReferenceLookup();
        field.isLoading = isLookingUpOrder;
        field.showSuccessIcon = Boolean(formValues.orderLookupMatched) && !isLookingUpOrder;
      },
      serviceParts: (field) => {
        field.onIconClick = handleOpenServicePartsModal;
        field.onRemoveChip = handleRemoveServicePart;
      },
      subject: (field) => {
        field.onChange = handleInputChange;
        field.onInput = handleInputChange;
      },
      description: (field) => {
        field.onChange = handleInputChange;
        field.onInput = handleInputChange;
      },
      files: (field) => {
        field.onFileSelect = handleFilesChange;
      },
    });
  }, [
    fieldsWithBehaviors,
    formValues.orderReferenceType,
    formValues.orderLookupMatched,
    handleFilesChange,
    handleInputChange,
    handleOpenServicePartsModal,
    handleOrderReferenceLookup,
    handleRemoveServicePart,
    isLookingUpOrder,
  ]);

  return {
    handlers: { handleOrderReferenceLookup },
    fields: fieldsWithHandlers,
  };
};
