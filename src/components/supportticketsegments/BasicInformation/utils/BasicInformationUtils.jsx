import { useCallback } from "react";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { getSubsetOptions } from "../../../../domain/SupportTicket/businessRules";
import {
  mapChannelOptions,
  mapBusinessAreaOptions,
  findCatalogEntry,
  mapCatalogSelection,
  getAutoSelectedValue,
  EMPTY_OPTION,
} from "../../../../services/DataMappers/SupportMappers/supportCatalogMapper";

const resolveBusinessAreaOptions = (catalogItems, businessSector) => {
  const catalogOptions = mapBusinessAreaOptions(catalogItems, businessSector);
  return catalogOptions.length > 0 ? catalogOptions : getSubsetOptions(businessSector);
};

const resolveChannelOptions = (catalogItems) => {
  const catalogOptions = mapChannelOptions(catalogItems);
  return catalogOptions.length > 0 ? catalogOptions : [EMPTY_OPTION];
};

const optionsForSavedValue = (value) => {
  const trimmed = (value ?? "").toString().trim();
  return trimmed ? [{ label: trimmed, value: trimmed }] : [EMPTY_OPTION];
};

const applyCatalogSelection = (catalogItems, businessSector, coreApplication) =>
  mapCatalogSelection(
    findCatalogEntry(catalogItems, businessSector, coreApplication),
    businessSector,
    coreApplication
  );

/**
 * Wires handlers onto the Basic Information fields.
 * Channel / Business Area options come from the Support catalog when available
 * and fall back to the static industry rules so the form still works offline.
 *
 * @param {Object} componentState - { formValues, coreApplicationOptions, catalogItems, isCaseData }
 * @param {Object} stateSetters - { setFormValues, setCoreApplicationOptions }
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @returns {Object} - { handlers, fields }
 */
export const useBasicInformationForm = (componentState, stateSetters, fieldsWithBehaviors) => {
  const {
    formValues,
    coreApplicationOptions,
    catalogItems = [],
    isCatalogLoading,
    isCaseData = false,
  } = componentState;
  const { setFormValues, setCoreApplicationOptions } = stateSetters;

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleBusinessSectorChange = (event) => {
    const value = event?.detail?.target?.value ?? event?.target?.value ?? "";
    const options = resolveBusinessAreaOptions(catalogItems, value);
    const coreApplication = getAutoSelectedValue(options);
    setCoreApplicationOptions(options);
    setFormValues((prev) => ({
      ...prev,
      ...applyCatalogSelection(catalogItems, value, coreApplication),
    }));
  };

  const handleDraftBusinessSectorChange = useCallback(
    (businessSector, coreApplication, markSectionAsLoaded) => {
      if (!businessSector) {
        markSectionAsLoaded("done");
        return;
      }

      const businessSectorOptions = resolveChannelOptions(catalogItems);

      if (!businessSectorOptions.some((option) => option.value === businessSector)) {
        markSectionAsLoaded("done");
        return;
      }

      const options = resolveBusinessAreaOptions(catalogItems, businessSector);

      if (!options.some((option) => option.value === coreApplication)) {
        setFormValues((prev) => ({
          ...prev,
          businessSector: businessSector,
          coreApplication: getAutoSelectedValue(options),
        }));
        markSectionAsLoaded("done");
        return;
      }

      setCoreApplicationOptions(options);
      setFormValues((prev) => ({
        ...prev,
        ...applyCatalogSelection(catalogItems, businessSector, coreApplication),
      }));
      markSectionAsLoaded("basicInformation");
    },
    [catalogItems, setCoreApplicationOptions, setFormValues]
  );

  const handleCoreApplicationChange = (event) => {
    const value = event?.detail?.target?.value ?? event?.target?.value ?? "";
    setFormValues((prev) => ({
      ...prev,
      ...applyCatalogSelection(catalogItems, formValues.businessSector, value),
    }));
  };

  const fields = updateFieldsById(fieldsWithBehaviors, {
    businessSector: (field) => {
      field.onInputChange = handleBusinessSectorChange;
      if (isCaseData) {
        field.options = optionsForSavedValue(formValues.businessSector);
        field.autoOpen = false;
        field.isLoading = false;
        field.disableWhileLoading = false;
        return;
      }
      field.options = resolveChannelOptions(catalogItems);
      field.autoOpen = field.options.length > 1 && formValues.businessSector === "";
      field.isLoading = isCatalogLoading;
      field.disableWhileLoading = isCatalogLoading;
    },
    coreApplication: (field) => {
      field.onInputChange = handleCoreApplicationChange;
      if (isCaseData) {
        field.options = optionsForSavedValue(formValues.coreApplication);
        field.autoOpen = false;
        field.isLoading = false;
        field.disableWhileLoading = false;
        return;
      }
      field.options = coreApplicationOptions;
      field.autoOpen = coreApplicationOptions.length > 1 && formValues.coreApplication === "";
      field.isLoading = isCatalogLoading;
      field.disableWhileLoading = isCatalogLoading;
    },
  });

  return {
    handlers: {
      handleInputChange,
      handleBusinessSectorChange,
      handleCoreApplicationChange,
      handleDraftBusinessSectorChange,
    },
    fields,
  };
};
