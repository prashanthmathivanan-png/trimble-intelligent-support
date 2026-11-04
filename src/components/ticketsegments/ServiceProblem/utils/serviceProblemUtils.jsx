import { useMemo } from "react";
import {
  getProductDetailsSerialOverride,
  partNumberMatchesOption,
} from "../../ProductInformation/utils/ProductInformationUtils";
import { attachSerialTypeahead } from "../../shared/productLookup/serialTypeaheadField";

export const getCaseReferenceId = (ref) =>
  typeof ref === "string" ? ref : ref?.id != null ? String(ref.id) : "";

const getLookupErrorMessage = (err, fallback) =>
  err.message?.includes("Authentication required") || err.message?.includes("Unauthorized access")
    ? "Authentication error: Please log in again to continue."
    : fallback;

export const createSerialEmptyHandler =
  ({ setFieldError, setSerialValid }) =>
  (serialNumber) => {
    setSerialValid(false);
    setFieldError("serialNumber", `No part numbers or service parts found for "${serialNumber}"`);
  };

export const createSerialSuccessHandler =
  ({ clearFieldMessage, setSerialValid }) =>
  () => {
    setSerialValid(true);
    clearFieldMessage("serialNumber");
  };

export const createSerialErrorHandler =
  ({ setFormValues, setFieldError, setSerialValid }) =>
  (err) => {
    setSerialValid(false);
    setFormValues((prev) => ({ ...prev, partNumber: "" }));
    setFieldError("serialNumber", getLookupErrorMessage(err, "Failed to retrieve part numbers"));
  };

export const createPartSuccessHandler =
  ({ clearFieldMessage, setPartValid, setFormValues }) =>
  (responseData, _partNumber, meta = {}) => {
    if (!meta.isServicePart && setFormValues) {
      const canonicalSerial = getProductDetailsSerialOverride(responseData);
      if (canonicalSerial !== null) {
        setFormValues((prev) => ({ ...prev, serialNumber: canonicalSerial }));
      }
    }
    setPartValid(true);
    clearFieldMessage("partNumber");
  };

export const createPartErrorHandler =
  ({ setFieldError, setPartValid }) =>
  (err, partNumber) => {
    setPartValid(false);
    if (err.statusCode === 400 && err.message) {
      setFieldError("partNumber", err.message);
      return;
    }

    const fallback =
      err.message?.includes("404") || err.message?.includes("not found")
        ? `No part numbers or service parts found for "${partNumber}"`
        : "Failed to retrieve product details";
    setFieldError("partNumber", getLookupErrorMessage(err, fallback));
  };

export const createPartNumberSearchHandler =
  ({
    formValues,
    setFormValues,
    setFieldError,
    clearFieldMessage,
    handlePartSearch,
    setPartValid,
  }) =>
  async (event, serialNumberOverride = "") => {
    const autoSelectedPartNumber = event?.detail?.value;
    const partNumber = autoSelectedPartNumber || formValues.partNumber?.trim();
    if (!partNumber) {
      setFieldError("partNumber", "Please select a valid part number");
      return;
    }

    setPartValid(false);
    setFormValues((prev) => ({ ...prev, partNumber }));
    clearFieldMessage("partNumber");
    await handlePartSearch(
      serialNumberOverride || formValues.serialNumber?.trim() || "",
      partNumber
    );
  };

export const createSerialNumberSearchHandler =
  ({
    formValues,
    setFormValues,
    setFieldError,
    clearFieldMessage,
    handleSerialSearch,
    handlePartNumberSearch,
    setSerialSearchCounter,
    setSerialValid,
    clearSerialSuggestions = () => {},
  }) =>
  async (serialOverride) => {
    const serialNumber = String(serialOverride ?? formValues.serialNumber ?? "").trim();
    clearSerialSuggestions();
    if (!serialNumber) {
      setFieldError("serialNumber", "Please enter a serial number");
      return;
    }

    setSerialValid(false);
    clearFieldMessage("serialNumber");
    setSerialSearchCounter((prev) => prev + 1);
    setFormValues((prev) => ({ ...prev, serialNumber, partNumber: "" }));

    const options = await handleSerialSearch(serialNumber);
    if (options && options.length === 1) {
      const autoSelectedValue = options[0].value;
      setFormValues((prev) => ({ ...prev, partNumber: autoSelectedValue }));
      await handlePartNumberSearch({ detail: { value: autoSelectedValue } }, serialNumber);
    }
  };

export const createCaseReferenceMultiSelectHandler =
  ({ setFormValues, setFieldValid, send }) =>
  (selectedRows, seenIds) => {
    setFormValues((prev) => {
      const existingRefs = prev.caseReferenceNumber || [];
      const selectedIds = new Set(selectedRows.map((ref) => getCaseReferenceId(ref)));
      const tableSeenIds = new Set(Array.from(seenIds || []).map((ref) => getCaseReferenceId(ref)));
      const retainedDraftRefs = existingRefs.filter((ref) => {
        const refId = getCaseReferenceId(ref);
        return refId && !selectedIds.has(refId) && !tableSeenIds.has(refId);
      });
      const newRefs = [...retainedDraftRefs, ...selectedRows];
      if (newRefs.length > 0) {
        setFieldValid("caseReferenceNumber");
      }
      return { ...prev, caseReferenceNumber: newRefs };
    });
    send({ type: "CLOSE_MODAL" });
  };

export const createOpenCaseReferenceModalHandler =
  ({ send, formValues, handleCaseReferenceMultiSelect }) =>
  () => {
    send({
      type: "OPEN_MODAL",
      modal: "caseReference",
      data: {
        currentSelectedRefs: formValues.caseReferenceNumber || [],
      },
      modalHandlers: {
        onMultiSelect: handleCaseReferenceMultiSelect,
      },
    });
  };

export const createRemoveCaseReferenceHandler =
  ({ setFormValues }) =>
  (refId) => {
    setFormValues((prev) => {
      const updated = (prev.caseReferenceNumber || []).filter((ref) => {
        const id = getCaseReferenceId(ref);
        return String(id) !== String(refId);
      });
      return { ...prev, caseReferenceNumber: updated };
    });
  };

export const buildServiceProblemFieldUpdates = ({
  formValues,
  handleInputChange,
  handleSerialNumberSearch,
  loadingStates,
  partNumberOptions,
  handlePartNumberSearch,
  handleOpenCaseReferenceModal,
  handleRemoveCaseReference,
  handleFilesChange,
  serialTypeahead,
}) => {
  const serialized = Boolean(formValues.serialNumber?.trim());

  return {
    subject: (field) => {
      field.onInput = handleInputChange;
    },
    description: (field) => {
      field.onInput = handleInputChange;
    },
    stepsToVerify: (field) => {
      field.onInput = handleInputChange;
    },
    serialNumber: (field) => {
      attachSerialTypeahead(field, serialTypeahead, {
        lookupLoading: loadingStates.serialNumber,
        commit: handleSerialNumberSearch,
        onValueChange: (value) => handleInputChange({ target: { name: "serialNumber", value } }),
        onIconClick: true,
      });
    },
    partNumber: (field) => {
      field.items = partNumberOptions;
      // Match warranty/repair behavior:
      // auto-open only when serial search returned multiple options and selected part is not yet matched.
      field.autoOpen =
        serialized &&
        partNumberOptions.length > 1 &&
        !partNumberMatchesOption(partNumberOptions, formValues.partNumber);
      // Match warranty claim non-serialized behavior: suppress "No results found" dropdown.
      field.shouldCloseMenu = !loadingStates.partNumber && !partNumberOptions.length;
      field.onInput = handleInputChange;
      field.onItemSelect = serialized ? handlePartNumberSearch : null;
      field.onEnterClick = !serialized ? handlePartNumberSearch : null;
      field.isLoading = loadingStates.partNumber;
      field.iconForSearch = !loadingStates.partNumber;
    },
    caseReferenceNumber: (field) => {
      field.onIconClick = handleOpenCaseReferenceModal;
      field.onRemoveChip = handleRemoveCaseReference;
    },
    files: (field) => {
      field.onInput = handleInputChange;
      field.onFileSelect = handleFilesChange;
    },
  };
};

export const useServiceProblemFieldUpdates = (params, dependencies) =>
  useMemo(() => buildServiceProblemFieldUpdates(params), dependencies);
