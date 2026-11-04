import { useEffect, useMemo, useRef, useState } from "react";
import { applyMatrixBehaviors } from "../../../../utils/FieldUtils/fieldUtils";
import useFieldValidationState from "../../../../hooks/ValidationHook/useFieldValidationState";

export const useProblemForm = ({
  savedData = {},
  gridFields = [],
  conditionMatrix = [],
  showCaseReference = true,
  formData = {},
}) => {
  const initialFormValues = useMemo(
    () => ({
      subject: savedData?.subject || "",
      description: savedData?.description || "",
      stepsToVerify: savedData?.stepsToVerify || "",
      serialNumber: savedData?.serialNumber || "",
      partNumber: savedData?.partNumber || "",
      caseReferenceNumber: savedData?.caseReferenceNumber || [],
      files: savedData?.files || [],
      deletedAttachmentIds: savedData?.deletedAttachmentIds || [],
      ...savedData,
    }),
    [savedData]
  );

  const [formValues, setFormValues] = useState(initialFormValues);

  const effectiveGridFields = useMemo(() => {
    if (showCaseReference) return gridFields;
    return gridFields.filter((field) => field.id !== "caseReferenceNumber");
  }, [gridFields, showCaseReference]);

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(effectiveGridFields, formValues, formData, conditionMatrix),
    [effectiveGridFields, formValues, formData, conditionMatrix]
  );

  const handleInputChange = (event) => {
    const name = event.target?.name;
    const value = event.detail?.value ?? event.target?.value ?? "";
    if (name) {
      setFormValues((prev) => ({ ...prev, [name]: value }));
    }
  };

  return {
    initialFormValues,
    formValues,
    setFormValues,
    effectiveGridFields,
    fieldsWithBehaviors,
    handleInputChange,
  };
};

export const useProblemValidation = ({
  fields,
  sectionKey,
  send,
  formValues,
  shouldHighlight,
  isDisabled,
  validationRules = [],
  directValidationFieldIds = [],
  directValidationErrorMessages = {},
}) => {
  const validationHelpers = useFieldValidationState({
    fields,
    section: sectionKey,
    send,
    formValues,
  });

  const { setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds, fieldMessages } =
    validationHelpers;

  const directValidationSet = useMemo(
    () => new Set(directValidationFieldIds),
    [directValidationFieldIds]
  );

  useEffect(() => {
    validationRules.forEach(({ field, condition }) => {
      if (directValidationSet.has(field)) {
        if (condition) {
          // Direct-validation fields can carry stale error style/text from previous
          // failed lookups; clear them immediately once condition is satisfied.
          setFieldMessage(field, "", null);
          setFieldValid(field);
        } else {
          setFieldInvalid(field);
          const existingMessage = fieldMessages[field];
          const hasInfoMessage = existingMessage?.type === "info" && Boolean(existingMessage?.text);
          if (!shouldHighlight && hasInfoMessage) return;

          if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
            const directErrorMessage = directValidationErrorMessages[field] || "";
            const hasSpecificLookupError =
              existingMessage?.type === "error" &&
              Boolean(existingMessage?.text) &&
              existingMessage.text !== directErrorMessage;

            if (!hasSpecificLookupError) {
              setFieldMessage(field, directErrorMessage, "error");
            }
          }
        }
        return;
      }

      if (condition) {
        // Clear stale required-field highlight/error state once field becomes valid.
        setFieldMessage(field, "", null);
        setFieldValid(field);
      } else {
        if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
          setFieldMessage(field, "", "error");
        }
        setFieldInvalid(field);
      }
    });
  }, [
    isDisabled,
    requiredFieldIds,
    setFieldInvalid,
    setFieldMessage,
    setFieldValid,
    shouldHighlight,
    validationRules,
    directValidationSet,
    directValidationErrorMessages,
    fieldMessages,
  ]);

  useEffect(() => {
    send({
      type: "UPDATE",
      section: sectionKey,
      data: formValues,
    });
  }, [formValues, sectionKey, send]);

  return validationHelpers;
};

export const useProblemDraftHydration = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  sectionKey,
  setFormValues,
  markSectionAsLoaded,
  waitForSectionKey = "",
  onHydrateExtras,
}) => {
  const hydratedDraftKeyRef = useRef("");
  const hydratingDraftKeyRef = useRef("");
  const markSectionAsLoadedRef = useRef(markSectionAsLoaded);
  const onHydrateExtrasRef = useRef(onHydrateExtras);
  markSectionAsLoadedRef.current = markSectionAsLoaded;
  onHydrateExtrasRef.current = onHydrateExtras;
  const isCurrentSectionLoaded = Boolean(draftLoadingStatus?.[sectionKey]);
  const isWaitSectionLoaded = waitForSectionKey
    ? Boolean(draftLoadingStatus?.[waitForSectionKey])
    : true;

  useEffect(() => {
    if (!isDraft || !draftData || draftLoadingStatus?.done || isCurrentSectionLoaded) {
      return;
    }

    if (!isWaitSectionLoaded) {
      return;
    }

    const draftKey = `${sectionKey}|${draftData?.draftId || ""}|${draftData?.updatedAt || ""}|${draftData?.subject || ""}|${draftData?.serialNumber || ""}|${draftData?.partNumber || ""}`;
    if (hydratedDraftKeyRef.current === draftKey) {
      return;
    }
    if (hydratingDraftKeyRef.current === draftKey) {
      return;
    }
    hydratingDraftKeyRef.current = draftKey;

    let isCancelled = false;

    const hydrateDraft = async () => {
      const draftSymptom = draftData?.symptom || "";
      const draftFailure = draftData?.failure || "";
      const draftSerialNumber = draftData?.serialNumber || "";
      const draftPartNumber = draftData?.partNumber || "";
      const draftAtlasCase = draftData?.atlasCase || draftData?.atlasCaseNumber || "";

      if (isCancelled) return;

      setFormValues((prev) => ({
        ...prev,
        subject: draftData?.subject || "",
        description: draftData?.description || "",
        stepsToVerify: draftData?.stepsToVerify || "",
        serialNumber: draftData?.serialNumber || "",
        partNumber: draftPartNumber,
        caseReferenceNumber: draftData?.caseReferenceNumber || [],
        files: draftData?.files || draftData?.attachments || [],
        symptom: draftSymptom,
        failure: draftFailure,
        atlasCase: draftAtlasCase,
        atlasCaseNumber: draftAtlasCase,
        productDescription: draftData?.productDescription || "",
      }));

      if (onHydrateExtrasRef.current) {
        await onHydrateExtrasRef.current({
          draftSerialNumber,
          draftSymptom,
          draftFailure,
          draftPartNumber,
          isCancelled: () => isCancelled,
          setFormValues,
        });
      }

      if (isCancelled) return;
      hydratedDraftKeyRef.current = draftKey;
      markSectionAsLoadedRef.current(sectionKey);
      if (hydratingDraftKeyRef.current === draftKey) {
        hydratingDraftKeyRef.current = "";
      }
    };

    hydrateDraft().catch(() => {
      if (!isCancelled) {
        markSectionAsLoadedRef.current(sectionKey);
      }
      if (hydratingDraftKeyRef.current === draftKey) {
        hydratingDraftKeyRef.current = "";
      }
    });

    return () => {
      isCancelled = true;
      if (hydratingDraftKeyRef.current === draftKey) {
        hydratingDraftKeyRef.current = "";
      }
    };
  }, [
    isDraft,
    draftData,
    draftLoadingStatus?.done,
    isCurrentSectionLoaded,
    isWaitSectionLoaded,
    sectionKey,
    setFormValues,
  ]);
};

export const useCharLimitWarnings = ({
  formValues,
  textFields,
  setFieldWarning,
  setFieldNormal,
}) => {
  useEffect(() => {
    textFields.forEach(({ id, key, maxLength }) => {
      const currentLength = (formValues[key] || "").length;
      if (currentLength === maxLength) {
        setFieldWarning(id, `Limit of ${maxLength} characters reached`);
      } else {
        setFieldNormal(id, `Limit ${maxLength} characters`);
      }
    });
  }, [formValues, textFields, setFieldWarning, setFieldNormal]);
};

export const useSectionReenableMachineSync = ({
  isCaseData = false,
  isSectionDisabled = false,
  isSectionComplete,
  sectionKey,
  validEventType,
  invalidEventType,
  formValues,
  send,
}) => {
  const previousSectionDisabledRef = useRef(null);

  useEffect(() => {
    if (isCaseData) {
      return;
    }

    const wasDisabled = previousSectionDisabledRef.current;
    previousSectionDisabledRef.current = isSectionDisabled;

    if (wasDisabled !== true || isSectionDisabled) {
      return;
    }

    send({
      type: isSectionComplete ? validEventType : invalidEventType,
      section: sectionKey,
      data: formValues,
    });
  }, [
    isCaseData,
    isSectionDisabled,
    isSectionComplete,
    validEventType,
    invalidEventType,
    sectionKey,
    formValues,
    send,
  ]);
};
