import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import failureService from "../../../../services/ProductManagementServices/failureService";

const toSelectItems = (rawItems) => {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .map((item) =>
      typeof item === "string"
        ? { label: item, value: item }
        : item?.label && item?.value
          ? item
          : item?.name
            ? { label: item.name, value: item.name }
            : item?.value
              ? { label: item.value, value: item.value }
              : null
    )
    .filter(Boolean);
};

const prependEmptyOption = (items) => {
  const nonEmptyItems = (items || []).filter((item) => String(item?.value ?? "").trim() !== "");
  return [{ label: "", value: "" }, ...nonEmptyItems];
};

export const useSymptomFailureLookup = ({
  formData,
  formValues,
  setFormValues,
  clearFieldMessage,
  setFieldError,
  isCaseData = false,
  isSectionDisabled = false,
}) => {
  const [failureItems, setFailureItems] = useState([]);
  const [failureLoading, setFailureLoading] = useState(false);
  const draftFailureHydrationKeyRef = useRef("");
  const wasSectionDisabledRef = useRef(false);

  const symptomOptions = useMemo(
    () =>
      prependEmptyOption(
        toSelectItems(
          formData?.repairProductInfo?.symptoms || formData?.repairProductInfo?.symptomOptions || []
        )
      ),
    [formData?.repairProductInfo?.symptoms, formData?.repairProductInfo?.symptomOptions]
  );

  const initialFailureOptions = useMemo(
    () =>
      toSelectItems(
        formData?.repairProductInfo?.failures || formData?.repairProductInfo?.failureOptions || []
      ),
    [formData?.repairProductInfo?.failures, formData?.repairProductInfo?.failureOptions]
  );

  useEffect(() => {
    if (failureItems.length > 0 || initialFailureOptions.length === 0) return;
    setFailureItems(initialFailureOptions);
  }, [initialFailureOptions, failureItems.length]);

  useEffect(() => {
    if (!isCaseData) return;

    const selectedFailure = String(formValues.failure || "").trim();
    if (!selectedFailure) return;

    const hasSelectedFailure = failureItems.some((item) => item?.value === selectedFailure);
    if (hasSelectedFailure) return;

    setFailureItems((prevItems) => {
      const normalized = toSelectItems(prevItems);
      if (normalized.some((item) => item?.value === selectedFailure)) {
        return prevItems;
      }
      return prependEmptyOption([
        ...normalized,
        { label: selectedFailure, value: selectedFailure },
      ]);
    });
  }, [isCaseData, formValues.failure, failureItems]);

  useEffect(() => {
    if (isCaseData) return;

    const selectedSymptom = String(formValues.symptom || "").trim();
    if (!selectedSymptom) return;

    const hasSelectedSymptom = symptomOptions.some(
      (item) => String(item?.value || "").trim() === selectedSymptom
    );

    if (hasSelectedSymptom) return;

    setFormValues((prev) => ({ ...prev, symptom: "", failure: "" }));
    setFailureItems([]);
    clearFieldMessage("symptom");
    clearFieldMessage("failure");
  }, [formValues.symptom, symptomOptions, clearFieldMessage, setFormValues, isCaseData]);

  useEffect(() => {
    if (isCaseData) return;

    if (isSectionDisabled && !wasSectionDisabledRef.current) {
      setFormValues((prev) => ({ ...prev, symptom: "", failure: "" }));
      setFailureItems([]);
      clearFieldMessage("symptom");
      clearFieldMessage("failure");
    }

    wasSectionDisabledRef.current = isSectionDisabled;
  }, [isCaseData, isSectionDisabled, setFormValues, clearFieldMessage]);

  const loadFailuresForSymptom = useCallback(
    async (symptomValue, partNumberForLookup) => {
      if (!symptomValue || !partNumberForLookup) {
        return [];
      }

      try {
        setFailureLoading(true);
        clearFieldMessage("symptom");

        const response = await failureService.getFailuresBySymptom(
          symptomValue,
          partNumberForLookup
        );

        let items = toSelectItems(response?.data || []);
        items = items.sort((a, b) => a.label.localeCompare(b.label));
        items = [{ label: "", value: "" }, ...items];
        setFailureItems(items);
        return items;
      } catch {
        setFailureItems([]);
        setFieldError(
          "symptom",
          "Unable to load failure options for the selected symptom. Please try again."
        );
        return [];
      } finally {
        setFailureLoading(false);
      }
    },
    [clearFieldMessage, setFieldError]
  );

  const handleSymptomSelect = useCallback(
    async (event, partNumberOverride = "") => {
      const selectedSymptomValue = event?.detail?.target?.value || event?.target?.value || "";

      if (!selectedSymptomValue) {
        setFormValues((prev) => ({ ...prev, symptom: "", failure: "" }));
        setFailureItems([]);
        clearFieldMessage("symptom");
        return [];
      }

      setFormValues((prev) => ({
        ...prev,
        symptom: selectedSymptomValue,
        failure: "",
      }));

      const partNumberForLookup =
        partNumberOverride ||
        formData?.repairProductInfo?.partNumber ||
        formData?.productInformation?.partNumber ||
        formValues.partNumber ||
        "";

      if (!partNumberForLookup) {
        return [];
      }

      return loadFailuresForSymptom(selectedSymptomValue, partNumberForLookup);
    },
    [formData, formValues.partNumber, setFormValues, loadFailuresForSymptom]
  );

  const handleFailureSelect = useCallback(
    (event) => {
      const value = event?.detail?.target?.value || event?.target?.value || "";
      setFormValues((prev) => ({ ...prev, failure: value }));
    },
    [setFormValues]
  );

  const hydrateDraftSymptomFailure = useCallback(
    async ({ sectionKey, draftSymptom, draftFailure, draftPartNumber, isCancelled }) => {
      const draftFailureHydrationKey = `${sectionKey}|${draftSymptom}|${draftPartNumber}|${draftFailure}`;

      if (!draftSymptom || draftFailureHydrationKeyRef.current === draftFailureHydrationKey) {
        return;
      }

      draftFailureHydrationKeyRef.current = draftFailureHydrationKey;

      const loadedFailureItems = await handleSymptomSelect(
        { detail: { target: { value: draftSymptom } } },
        draftPartNumber
      );
      if (isCancelled()) return;

      if (draftFailure) {
        const hasDraftFailure = (loadedFailureItems || []).some(
          (item) => item?.value === draftFailure
        );
        if (hasDraftFailure) {
          setFormValues((prev) => ({ ...prev, failure: draftFailure }));
        }
      }
    },
    [handleSymptomSelect, setFormValues]
  );

  return {
    symptomOptions,
    failureItems,
    failureLoading,
    handleSymptomSelect,
    handleFailureSelect,
    hydrateDraftSymptomFailure,
  };
};
