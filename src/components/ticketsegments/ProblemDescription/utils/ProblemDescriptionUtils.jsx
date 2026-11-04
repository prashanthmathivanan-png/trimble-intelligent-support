import failureService from "../../../../services/ProductManagementServices/failureService";
import { validatePartNumberByServicePart } from "../../../../services/ProductManagementServices/productService";
import AttachmentService from "../../../../services/AttachmentService/attachmentService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { REQUEST_REASONS } from "../../../../enums/requestReasons";
import {
  transformServiceBulletinsFromModal,
  getServiceBulletinsTableColumns,
} from "../data/ServiceBulletinsTableConfig";

/**
 * Creates a complete problem description form configuration with all handlers and state management
 * This is the primary function that the component should use
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Object} machineState - XState machine state
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} validationHelpers - Validation helper functions
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useProblemDescriptionForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  fieldsWithBehaviors,
  validationHelpers
) => {
  const {
    formValues,
    requestReasonItems,
    symptomItems,
    failureItems,
    atlasCaseItems,
    loadingStates,
    isCaseData,
  } = componentState;
  const { setFormValues, setFailureItems, setLoadingStates } = stateSetters;

  const { setFieldValid, setFieldError, setFieldInfo, clearFieldError, clearFieldMessage } =
    validationHelpers || {};

  const getEventFieldValue = (event) => {
    return event?.target?.value || event?.detail?.target?.value || "";
  };

  const parseDateOnly = (value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    if (!match) return null;

    const [, yearStr, monthStr, dayStr] = match;
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() + 1 !== month ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return date;
  };

  const transformRequestReasonItems = (requestReasonItems) => {
    let allOptions = [];
    allOptions.push({ label: "", value: "" });
    allOptions.push(
      ...requestReasonItems.map((requestReason) => ({
        label: requestReason,
        value: requestReason,
      }))
    );
    allOptions.sort((a, b) => a.label.localeCompare(b.label));
    return allOptions;
  };

  /**
   * Handles blur event for the symptom field
   * Fetches failure options based on selected symptom and part number
   * Updates the failure field items with the response
   *
   * @param {Object} event - The blur event
   */
  const handleSymptomSelect = async (e) => {
    const selectedSymptomValue = e?.detail?.target?.value;
    if (!selectedSymptomValue) {
      clearFieldMessage("symptom");
      setFailureItems([]);
      return [];
    }

    const partNumber = machineState.context?.formData?.productInformation?.partNumber;

    const symptoms = machineState.context?.formData?.productInformation?.symptoms || [];
    const selectedSymptom = symptoms.find((s) => s === selectedSymptomValue);

    if (!selectedSymptom || !partNumber) {
      return [];
    }

    try {
      setLoadingStates((prev) => ({ ...prev, failure: true }));
      clearFieldError("symptom");

      const response = await failureService.getFailuresBySymptom(selectedSymptom, partNumber);

      let failureItems = response.data.map((failure) => ({
        label: failure,
        value: failure,
      }));
      failureItems = failureItems.sort((a, b) => a.label.localeCompare(b.label));
      failureItems = [{ label: "", value: "" }, ...failureItems];

      setFailureItems(failureItems);

      setFormValues((prevValues) => ({
        ...prevValues,
        symptom: selectedSymptomValue,
        failure: "",
      }));
      return failureItems;
    } catch {
      setFailureItems([]);
      setFormValues((prevValues) => ({
        ...prevValues,
        symptom: selectedSymptomValue,
        failure: "",
      }));
      setFieldError(
        "symptom",
        "Unable to load failure options for the selected symptom. Please try again."
      );
      return [];
    } finally {
      setLoadingStates((prev) => ({ ...prev, failure: false }));
    }
  };

  const handleFailureSelect = async (e) => {
    const selectedFailureValue = e?.detail?.target?.value;
    setFormValues((prevValues) => ({
      ...prevValues,
      failure: selectedFailureValue,
      failureItems: failureItems,
    }));
  };

  /**
   * Handles input change for all form fields
   * Updates form values and sends UPDATE event to XState machine
   */
  const handleInputChange = (event) => {
    const { name, value, checked } = event.target;
    const newValue = event.target.type === "checkbox" ? checked : value;

    setFormValues((prevValues) => {
      const updatedValues = {
        ...prevValues,
        [name]: newValue,
      };

      return updatedValues;
    });
  };

  /**
   * Handles input change for the repaired product part number field
   * Updates the form values with the new repaired product part number
   *
   * @param {Object} event - The input change event
   */
  const handleRepairedProductPartNumberChange = (event) => {
    const { value } = event.target;
    if (value.trim().length > 0) {
      setFieldInfo("repairedProductPartNumber", "Press 'Enter' to Search for Part Numbers");
    } else {
      clearFieldMessage("repairedProductPartNumber");
    }
    setFormValues((prev) => ({
      ...prev,
      repairedProductPartNumber: value,
      repairedProductDescription: "",
    }));
  };

  /**
   * Handles Enter key press on repaired product part number field
   * Validates the part number against the service part
   */
  const handleRepairedProductPartNumberBlur = async () => {
    const repairedProductPartNumber = formValues.repairedProductPartNumber?.trim();

    if (!repairedProductPartNumber) {
      setFieldError("repairedProductPartNumber", "Please enter a part number");
      return;
    }

    const servicePartName = machineState?.context?.formData?.productInformation?.partNumber;

    if (!servicePartName) {
      setFieldError(
        "repairedProductPartNumber",
        "Service part information not found. Please complete Product Information first."
      );
      return;
    }

    try {
      clearFieldMessage("repairedProductPartNumber");
      setLoadingStates((prev) => ({
        ...prev,
        repairedProductPartNumber: true,
      }));

      const response = await validatePartNumberByServicePart(
        servicePartName,
        repairedProductPartNumber
      );

      if (response && response.data) {
        setFormValues((prev) => ({
          ...prev,
          repairedProductPartNumber: response.data.partNumber || prev.repairedProductPartNumber,
          repairedProductDescription:
            "Product Description: " + (response.data.partDescription || "-"),
        }));
        clearFieldMessage("repairedProductPartNumber");
      }
    } catch (err) {
      if (err.statusCode === 404) {
        setFieldError(
          "repairedProductPartNumber",
          "This part number is not valid for the selected service part"
        );
      } else {
        const errorMessage =
          err.message.includes("Authentication required") ||
          err.message.includes("Unauthorized access")
            ? "Authentication error: Please log in again to continue."
            : "Failed to validate part number. Please try again.";

        setFieldError("repairedProductPartNumber", errorMessage);
      }

      setFormValues((prev) => ({
        ...prev,
        repairedProductDescription: "",
      }));
    } finally {
      setLoadingStates((prev) => ({
        ...prev,
        repairedProductPartNumber: false,
      }));
    }
  };

  /**
   * Handles radio button change
   */
  const handleRadioChange = (event) => {
    const { name, value } = event.target;

    setFormValues((prevValues) => {
      const updatedValues = {
        ...prevValues,
        [name]: value,
      };
      return updatedValues;
    });
  };

  /**
   * Handle attachment download for dropzone
   */
  const handleDownloadAttachment = async (attachment) => {
    if (!attachment || !attachment.attachmentId) {
      return;
    }

    const draftId = machineState?.context?.draftId;
    if (!draftId) {
      return;
    }

    try {
      await AttachmentService.downloadAttachment({
        draftId,
        attachmentId: attachment.attachmentId,
        fileName: attachment.fileName,
      });
    } catch {
      // Silent error handling
    }
  };

  const isAttachmentMetadata = (item) => {
    return item && typeof item === "object" && "attachmentId" in item && "fileName" in item;
  };

  const handleFilesChange = (event) => {
    const { name, value } = event.target;
    const newFiles = Array.isArray(value) ? value : [];

    setFormValues((prev) => {
      const previousFiles = prev.files || [];

      const removedAttachments = previousFiles
        .filter((item) => isAttachmentMetadata(item))
        .filter((item) => !newFiles.some((f) => f.attachmentId === item.attachmentId));

      const deletedAttachmentIds = [
        ...(prev.deletedAttachmentIds || []),
        ...removedAttachments.map((a) => a.attachmentId),
      ];

      return {
        ...prev,
        [name]: newFiles,
        deletedAttachmentIds,
      };
    });
  };

  /**
   * Handle service bulletin modal open (triggered by table wizard)
   * Uses XState to manage modal state
   */
  const handleServiceBulletinModalOpen = () => {
    const partNumber = machineState?.context?.formData?.productInformation?.partNumber;
    const serialNumber = machineState?.context?.formData?.productInformation?.serialNumber;

    send({
      type: "OPEN_MODAL",
      modal: "serviceBulletins",
      data: {
        partNumber,
        serialNumber,
        currentTableData: formValues.serviceBulletin || [],
      },
      modalHandlers: {
        onMultiSelect: handleServiceBulletinSelection,
      },
    });
  };

  /**
   * Handle service bulletin selection from modal
   * This is called when user clicks "Add Selected Bulletins" in the modal
   */
  const handleServiceBulletinSelection = (selectedBulletins) => {
    try {
      const transformedBulletins = transformServiceBulletinsFromModal(selectedBulletins);
      const currentBulletins = formValues.serviceBulletin || [];

      const existingBulletinsMap = new Map(
        currentBulletins.map((bulletin) => [bulletin.id, bulletin])
      );

      const updatedBulletins = transformedBulletins.map((newBulletin) => {
        const existing = existingBulletinsMap.get(newBulletin.id);
        return existing ? { ...existing } : newBulletin;
      });

      setFormValues((prev) => ({
        ...prev,
        serviceBulletin: updatedBulletins,
      }));

      send({ type: "CLOSE_MODAL" });
    } catch {
      send({ type: "CLOSE_MODAL" });
    }
  };

  /**
   * Handle service bulletin table data change
   */
  const handleServiceBulletinTableChange = (updatedData) => {
    send({
      type: "CLOSE_MODAL",
    });
    setFormValues((prev) => ({
      ...prev,
      serviceBulletin: updatedData,
    }));
  };

  const handleRequestReasonSelect = (e) => {
    const selectedRequestReasonValue = e?.detail?.target?.value;
    setFormValues(() => ({
      requestReason: selectedRequestReasonValue,
      dateReceived: "",
      dateRepaired: "",
      dateDelivered: "",
      subject: "",
      failureDescription: "",
      repairDescription: "",
      symptom: "",
      failure: "",
      atlasCaseNumber: "",
      previousAtlasNumber: "",
      datePreviousRepair: "",
      reasonForApprovalRequest: "",
      approverName: "",
      files: [],
      serialNumberForAssociatedPart: "",
      serialized: machineState?.context?.formData?.productInformation?.serialized,
      repairedProductPartNumber: "",
      repairedProductDescription: "",
      caseReferenceNumber: [],
      serviceBulletin: [],
    }));
    send({
      type: "RESET_DOWNSTREAM_SECTIONS",
      sections: ["requestor", "expenses"],
    });
  };

  const handleOpenCaseReferenceModal = () => {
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

  const getCaseReferenceId = (ref) =>
    typeof ref === "string" ? ref : ref?.id != null ? String(ref.id) : "";

  const handleCaseReferenceMultiSelect = (selectedRows, seenIds) => {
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
        setFieldValid?.("caseReferenceNumber");
      }
      return {
        ...prev,
        caseReferenceNumber: [...retainedDraftRefs, ...selectedRows],
      };
    });

    send({ type: "CLOSE_MODAL" });
  };

  const handleRemoveCaseReference = (refId) => {
    setFormValues((prev) => {
      const updated = (prev.caseReferenceNumber || []).filter((ref) => {
        const id = getCaseReferenceId(ref);
        return String(id) !== String(refId);
      });
      return { ...prev, caseReferenceNumber: updated };
    });
  };

  // Configure the fields with handlers and dynamic data
  const configuredFields = updateFieldsById(fieldsWithBehaviors, {
    requestReason: (field) => {
      field.onInput = handleInputChange;
      field.options = transformRequestReasonItems(requestReasonItems);
      field.onInputChange = handleRequestReasonSelect;
    },
    repairedProductPartNumber: (field) => {
      field.onInput = handleRepairedProductPartNumberChange;
      field.onEnterClick = handleRepairedProductPartNumberBlur;
      field.onIconClick = handleRepairedProductPartNumberBlur;
      field.isLoading = loadingStates.repairedProductPartNumber;
    },
    repairedProductDescription: (field) => {
      field.onInput = handleInputChange;
      field.customClass =
        formValues.repairedProductDescription?.trim().length > 0
          ? "problem-description-yellow-info-class"
          : "";
    },
    serialNumberForAssociatedPart: (field) => {
      field.onInput = handleInputChange;
    },
    serviceBulletin: (field) => {
      field.onModalOpen = handleServiceBulletinModalOpen;
      field.onChange = handleServiceBulletinTableChange;
      field.columns = getServiceBulletinsTableColumns();
    },
    atlasCaseNumber: (field) => {
      field.onInput = handleInputChange;
      field.value = formValues.atlasCaseNumber;
      field.isLoading = loadingStates.atlasCaseNumber;
      field.items = atlasCaseItems;
      field.autoOpen =
        atlasCaseItems.length > 0 && !loadingStates.atlasCaseNumber && !formValues.atlasCaseNumber
          ? true
          : false;
      field.onItemSelect = (e) => {
        const selectedValue = e?.detail?.value;
        if (selectedValue) {
          if (e?.target) {
            e.target.value = selectedValue;
          }
          setFormValues((prev) => ({
            ...prev,
            atlasCaseNumber: selectedValue,
          }));
        }
      };
    },
    previousAtlasNumber: (field) => {
      field.onInput = handleInputChange;
      field.value = formValues.previousAtlasNumber;
      field.items = atlasCaseItems;
      field.isLoading = loadingStates.atlasCaseNumber;
      field.autoOpen =
        atlasCaseItems.length > 0 &&
        !loadingStates.atlasCaseNumber &&
        !formValues.previousAtlasNumber
          ? true
          : false;
      field.onItemSelect = (e) => {
        const selectedValue = e?.detail?.value;
        if (selectedValue) {
          if (e?.target) {
            e.target.value = selectedValue;
          }
          setFormValues((prev) => ({
            ...prev,
            previousAtlasNumber: selectedValue,
          }));
        }
      };
    },
    datePreviousRepair: (field) => {
      field.onInput = handleInputChange;
      field.max = new Date().toISOString().split("T")[0];
    },
    dateReceived: (field) => {
      field.onInput = handleInputChange;
      field.max = new Date().toISOString().split("T")[0];
    },
    dateRepaired: (field) => {
      const effectiveDateReceived =
        formValues.dateReceived ||
        machineState?.context?.formData?.productInformation?.dateReceived;

      const handleDateRepairedInputChange = (event) => {
        const value = getEventFieldValue(event);

        // Ignore noisy empty events emitted when the date modal is opened.
        if (value === "" && formValues.dateRepaired) {
          return;
        }

        setFormValues((prevValues) => ({
          ...prevValues,
          dateRepaired: value,
        }));
      };

      const handleDateRepairedInputBlur = (event) => {
        const valueFromEvent = getEventFieldValue(event).trim();
        const valueFromState = (formValues.dateRepaired || "").trim();
        const value = valueFromEvent || valueFromState;

        if (!value || !effectiveDateReceived) {
          return;
        }

        const repairedDate = parseDateOnly(value);
        const receivedDate = parseDateOnly(effectiveDateReceived);

        if (!repairedDate || !receivedDate || repairedDate >= receivedDate) {
          return;
        }

        if (event?.target) {
          event.target.value = effectiveDateReceived;
        }

        setFormValues((prevValues) => ({
          ...prevValues,
          dateRepaired: effectiveDateReceived,
        }));
      };

      field.min = effectiveDateReceived;
      field.max = new Date().toISOString().split("T")[0];
      field.onInputChange = handleDateRepairedInputChange;
      field.onInputBlur = handleDateRepairedInputBlur;
    },
    dateDelivered: (field) => {
      field.min = formValues.dateRepaired;
      field.max = new Date().toISOString().split("T")[0];
      field.onInput = handleInputChange;
    },
    subject: (field) => {
      field.onInput = handleInputChange;
    },
    failureDescription: (field) => {
      field.onInput = handleInputChange;
    },
    repairDescription: (field) => {
      field.onInput = handleInputChange;
    },
    symptom: (field) => {
      field.onInput = handleInputChange;
      field.onInputChange = handleSymptomSelect;
      field.options = symptomItems;
    },
    failure: (field) => {
      field.onInput = handleInputChange;
      field.onInputChange = handleFailureSelect;
      field.options = failureItems;
      field.isLoading = loadingStates.failure;
      field.autoOpen = (failureItems.length && !loadingStates.failure) > 0 ? true : false;
    },
    reasonForApprovalRequest: (field) => {
      field.onInput = handleInputChange;
      field.placeholder =
        formValues.requestReason === REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT || isCaseData
          ? ""
          : "Required because this claim is being submitted more than 60 days after the repair was completed or the warranty is inactive.";
    },
    approverName: (field) => {
      field.onInput = handleInputChange;
    },
    caseReferenceNumber: (field) => {
      field.onIconClick = handleOpenCaseReferenceModal;
      field.onRemoveChip = handleRemoveCaseReference;
    },
    files: (field) => {
      field.onInput = handleInputChange;
      field.onFileSelect = handleFilesChange;
      field.onDownload = handleDownloadAttachment;
    },
  });

  return {
    // Return all handlers in case they're needed elsewhere
    handlers: {
      handleInputChange,
      handleRadioChange,
      handleSymptomSelect,
      handleFailureSelect,
      handleDownloadAttachment,
      handleRepairedProductPartNumberBlur,
      handleOpenCaseReferenceModal,
      handleCaseReferenceMultiSelect,
      handleRemoveCaseReference,
      handleServiceBulletinModalOpen,
      handleServiceBulletinSelection,
      handleServiceBulletinTableChange,
    },
    // Return the configured fields ready to use
    fields: configuredFields,
  };
};
