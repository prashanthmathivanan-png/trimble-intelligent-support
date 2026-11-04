import "./ServiceContact.css";
import { useState, useEffect, useMemo, useRef } from "react";
import { useFormGrid, renderField } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  applyMatrixBehaviors,
  updateFieldsById,
} from "../../../utils/FieldUtils/fieldUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { isExternalUser, getUserAccountId } from "../../../utils/PermissionUtils/perm-utils";
import {
  fetchExternalUserDefaults,
  createDistributionPartnerInputHandler,
  createContactInputHandler,
  createOpenDistributionPartnerModal,
  createDistributionPartnerSelectHandler,
  createOpenContactModal,
  createContactSelectHandler,
  getContactFieldUpdates,
} from "../shared/contactLookup/contactLookupHandlers";
import { contactLookupFields } from "../shared/contactLookup/contactLookupFields";
import { contactLookupConditions } from "../shared/contactLookup/contactLookupConditions";

const DEFAULT_CONTACT_GRID_FIELDS = contactLookupFields("contact");

const ServiceContact = ({
  send,
  isDisabled,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  shouldHighlight,
  gridFields: externalGridFields,
  conditionMatrix: externalConditionMatrix,
}) => {
  const savedData = machineState?.context?.formData?.serviceContact || {};

  const initialFormValues = useMemo(
    () => ({
      distributionPartner: savedData?.distributionPartner || "",
      distributionPartnerAccountId: savedData?.distributionPartnerAccountId || "",
      distributionPartnerInfo: savedData?.distributionPartnerInfo || "",
      contact: savedData?.contact || "",
      contactInfo: savedData?.contactInfo || "",
      ...savedData,
    }),
    [savedData]
  );

  const [formValues, setFormValues] = useState(initialFormValues);
  const draftHydrationKeyRef = useRef("");
  const wasContactDisabledRef = useRef(false);
  const previousShouldDisableContactFieldsRef = useRef(null);

  const formData = machineState?.context?.formData || {};
  const isCaseData = Boolean(formData?.isCaseData);
  const problemSectionKeyForDraft =
    draftLoadingStatus && Object.prototype.hasOwnProperty.call(draftLoadingStatus, "repairProblem")
      ? "repairProblem"
      : "serviceProblem";

  const gridFields = externalGridFields || DEFAULT_CONTACT_GRID_FIELDS;
  const conditionMatrix = externalConditionMatrix || contactLookupConditions;
  const isRepairAssistanceFlow = Object.prototype.hasOwnProperty.call(formData, "repairProblem");
  const prerequisiteSectionKey = isRepairAssistanceFlow ? "repairProblem" : "serviceProblem";
  const isPrerequisiteSectionActive = Boolean(
    machineState.context?.sectionStatus?.[prerequisiteSectionKey]?.isActive
  );
  const isPrerequisiteSectionValid = Boolean(
    machineState.context?.sectionStatus?.[prerequisiteSectionKey]?.isValid
  );
  const shouldDisableContactFields = isDisabled || !isPrerequisiteSectionValid;
  const contactHeaderNumber = isRepairAssistanceFlow ? "3" : "2";

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "serviceContact",
    send,
    formValues,
  });

  const {
    fieldMessages,
    setFieldValid,
    setFieldInvalid,
    setFieldMessage,
    setFieldError,
    setFieldInfo,
    clearFieldMessage,
    requiredFieldIds,
  } = validationHelpers;

  // Shared contact handlers via shared module
  const handleDistributionPartnerInput = useMemo(
    () =>
      createDistributionPartnerInputHandler({
        setFormValues,
        send,
        validationHelpers: { setFieldInfo, clearFieldMessage },
      }),
    [send, setFieldInfo, clearFieldMessage]
  );

  const handleDistributionPartnerSelect = useMemo(
    () =>
      createDistributionPartnerSelectHandler({
        setFormValues,
        send,
        validationHelpers: { clearFieldMessage },
      }),
    [send, clearFieldMessage]
  );

  const handleOpenDistributionPartnerModal = useMemo(
    () =>
      createOpenDistributionPartnerModal({
        getFormValues: () => formValues,
        send,
        onSelect: handleDistributionPartnerSelect,
      }),
    [formValues, send, handleDistributionPartnerSelect]
  );

  const handleContactInput = useMemo(
    () =>
      createContactInputHandler({
        setFormValues,
        send,
        validationHelpers: { setFieldError, setFieldInfo, clearFieldMessage },
      }),
    [send, setFieldError, setFieldInfo, clearFieldMessage]
  );

  const handleContactSelect = useMemo(
    () =>
      createContactSelectHandler({
        setFormValues,
        send,
        validationHelpers: { clearFieldMessage },
      }),
    [send, clearFieldMessage]
  );

  const handleOpenContactModal = useMemo(
    () =>
      createOpenContactModal({
        getFormValues: () => formValues,
        send,
        onSelect: handleContactSelect,
        validationHelpers: { setFieldError },
      }),
    [formValues, send, handleContactSelect, setFieldError]
  );

  const fieldsWithHandlers = useMemo(() => {
    const contactUpdates = getContactFieldUpdates({
      formValues,
      handleDistributionPartnerInput,
      handleOpenDistributionPartnerModal,
      handleContactInput,
      handleOpenContactModal,
      isCaseData,
      sectionIsDisabled: shouldDisableContactFields,
    });

    return updateFieldsById(fieldsWithBehaviors, contactUpdates);
  }, [
    fieldsWithBehaviors,
    formValues.distributionPartner,
    formValues.distributionPartnerAccountId,
    formValues.contact,
    isCaseData,
    handleDistributionPartnerInput,
    handleOpenDistributionPartnerModal,
    handleContactInput,
    handleOpenContactModal,
    shouldDisableContactFields,
  ]);

  // Draft loading
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.serviceContact ||
      !draftLoadingStatus?.[problemSectionKeyForDraft]
    ) {
      return;
    }

    const draftKey = `${draftData?.distributionPartner || ""}|${draftData?.distributionPartnerAccountId || ""}|${draftData?.contact || ""}|${draftData?.contactInfo || ""}`;
    draftHydrationKeyRef.current = draftKey;

    setFormValues((prev) => ({
      ...prev,
      distributionPartner: draftData?.distributionPartner || "",
      distributionPartnerAccountId: draftData?.distributionPartnerAccountId || "",
      distributionPartnerInfo: draftData?.distributionPartnerInfo || "",
      contact: draftData?.contact || "",
      contactInfo: draftData?.contactInfo || "",
    }));

    markSectionAsLoaded("serviceContact");
    markSectionAsLoaded("done");
  }, [isDraft, draftData, draftLoadingStatus, problemSectionKeyForDraft, markSectionAsLoaded]);

  useEffect(() => {
    if (!isDraft || !draftData) return;
    if (shouldDisableContactFields) return;

    const draftKey = `${draftData?.distributionPartner || ""}|${draftData?.distributionPartnerAccountId || ""}|${draftData?.contact || ""}|${draftData?.contactInfo || ""}`;
    if (draftHydrationKeyRef.current === draftKey) return;

    const needsHydration =
      (!formValues.distributionPartner && !!draftData.distributionPartner) ||
      (!formValues.distributionPartnerAccountId && !!draftData.distributionPartnerAccountId) ||
      (!formValues.contact && !!draftData.contact) ||
      (!formValues.contactInfo && !!draftData.contactInfo);

    if (!needsHydration) return;
    draftHydrationKeyRef.current = draftKey;

    setFormValues((prev) => ({
      ...prev,
      distributionPartner: prev.distributionPartner || draftData?.distributionPartner || "",
      distributionPartnerAccountId:
        prev.distributionPartnerAccountId || draftData?.distributionPartnerAccountId || "",
      distributionPartnerInfo:
        prev.distributionPartnerInfo || draftData?.distributionPartnerInfo || "",
      contact: prev.contact || draftData?.contact || "",
      contactInfo: prev.contactInfo || draftData?.contactInfo || "",
    }));
  }, [isDraft, draftData, formValues, shouldDisableContactFields]);

  // Field validations and machine sync
  useEffect(() => {
    const SEARCH_INPUT_FIELDS = ["distributionPartner", "contact"];

    const validations = [
      {
        field: "distributionPartner",
        condition:
          formValues.distributionPartner?.trim().length > 0 &&
          formValues.distributionPartnerAccountId?.trim().length > 0,
      },
      {
        field: "distributionPartnerInfo",
        condition: !!formValues.distributionPartnerInfo,
      },
      {
        field: "contact",
        condition:
          formValues.contact?.trim().length > 0 && formValues.contactInfo?.trim().length > 0,
      },
      {
        field: "contactInfo",
        condition: !!formValues.contactInfo,
      },
    ];

    validations.forEach(({ field, condition }) => {
      if (SEARCH_INPUT_FIELDS.includes(field)) {
        if (condition) {
          setFieldValid(field);
        } else {
          setFieldInvalid(field);
          if (
            requiredFieldIds.includes(field) &&
            !isDisabled &&
            shouldHighlight &&
            !formValues[field]?.trim()
          ) {
            setFieldMessage(field, "", "error");
          }
        }
        return;
      }

      setFieldMessage(field, "", null);
      if (condition) {
        setFieldMessage(
          field,
          fieldMessages[field]?.text || "",
          fieldMessages[field]?.text ? fieldMessages[field]?.type : null
        );
        setFieldValid(field);
      } else {
        if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
          setFieldMessage(field, "", "error");
        }
        setFieldInvalid(field);
      }
    });

    send({
      type: "UPDATE",
      section: "serviceContact",
      data: formValues,
    });
  }, [formValues, shouldHighlight, shouldDisableContactFields]);

  useEffect(() => {
    if (isCaseData) {
      return;
    }

    if (!shouldDisableContactFields) {
      wasContactDisabledRef.current = false;
      return;
    }

    if (wasContactDisabledRef.current) {
      return;
    }

    wasContactDisabledRef.current = true;
  }, [shouldDisableContactFields, isCaseData]);

  // When upstream invalidation disables this section, the machine marks it invalid.
  // If values are preserved, re-enabling won't change local form values, so emit
  // a fresh VALID/INVALID event to synchronize machine state and progress.
  useEffect(() => {
    const wasDisabled = previousShouldDisableContactFieldsRef.current;
    previousShouldDisableContactFieldsRef.current = shouldDisableContactFields;

    if (wasDisabled !== true || shouldDisableContactFields) {
      return;
    }

    const isContactComplete =
      formValues.distributionPartner?.trim().length > 0 &&
      formValues.distributionPartnerAccountId?.trim().length > 0 &&
      formValues.contact?.trim().length > 0 &&
      formValues.contactInfo?.trim().length > 0;

    send({
      type: isContactComplete ? "SERVICE_CONTACT_VALID" : "SERVICE_CONTACT_INVALID",
      section: "serviceContact",
      data: formValues,
    });
  }, [shouldDisableContactFields, formValues, send]);

  // Auto-populate for external users
  useEffect(() => {
    const shouldAllowDraftAutopopulate = isDraft && isPrerequisiteSectionActive;
    if (!isPrerequisiteSectionValid && !shouldAllowDraftAutopopulate) return;

    if (shouldDisableContactFields && !shouldAllowDraftAutopopulate) return;

    const hasContactDraftValues =
      Boolean(formValues.distributionPartner?.trim()) ||
      Boolean(formValues.distributionPartnerAccountId?.trim()) ||
      Boolean(formValues.distributionPartnerInfo?.trim()) ||
      Boolean(formValues.contact?.trim()) ||
      Boolean(formValues.contactInfo?.trim());

    if (isDraft && hasContactDraftValues) return;

    const accountId = getUserAccountId();
    if (!isExternalUser() || !accountId) return;

    return fetchExternalUserDefaults({ accountId, setFormValues });
  }, [
    shouldDisableContactFields,
    isDraft,
    isPrerequisiteSectionValid,
    isPrerequisiteSectionActive,
    formValues.distributionPartner,
    formValues.distributionPartnerAccountId,
    formValues.distributionPartnerInfo,
    formValues.contact,
    formValues.contactInfo,
  ]);

  const fieldsBySection = useMemo(() => {
    const grouped = {};
    fieldsWithHandlers.forEach((field) => {
      const section = field.section || "default";
      if (!grouped[section]) {
        grouped[section] = [];
      }
      grouped[section].push(field);
    });
    return grouped;
  }, [fieldsWithHandlers]);

  const {
    rows: contactFieldRows,
    getGridRowClassName: getContactGridRowClassName,
    getFieldClassName: getContactFieldClassName,
  } = useFormGrid({
    fields: fieldsBySection.contact || [],
    fieldsPerRow: 2,
  });

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName) => {
    return (
      <div className="service-contact-fields">
        {fieldRows.map((row, rowIndex) => {
          const visibleFields = filterVisibleFields(row.fields);
          if (visibleFields.length === 0) return null;

          return (
            <div
              key={`row-${rowIndex}`}
              className={getGridRowClassName({
                extraGap: row.extraGap,
                customClass: "service-contact-grid",
              })}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "service-contact-field",
                  })}
                >
                  {renderField({
                    field,
                    formValues,
                    isDisabled: shouldDisableContactFields,
                    fieldMessage: fieldMessages[field.id],
                  })}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="service-contact-container">
      {fieldsBySection.contact && fieldsBySection.contact.length > 0 && (
        <div className="service-contact-section">
          <FormSectionHeader
            number={contactHeaderNumber}
            name="Contact"
            description="Provide Requestor details"
          />
          <div className="service-contact-card">
            {renderFields(contactFieldRows, getContactGridRowClassName, getContactFieldClassName)}
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceContact;
