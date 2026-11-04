import "./BasicInformation.css";
import { useState, useMemo, useEffect } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import {
  basicInformationGridFields,
  basicInformationSections,
} from "./data/BasicInformationGridFields";
import { basicInformationConditionMatrix } from "./conditions/BasicInformationConditions";
import { useBasicInformationForm } from "./utils/BasicInformationUtils";
import { useBasicInformationDraftLoader } from "./hooks/useBasicInformationDraftLoader";
import { useSupportCatalog } from "./hooks/useSupportCatalog";
import {
  mapBusinessAreaOptions,
  findCatalogEntry,
  mapCatalogSelection,
} from "../../../services/DataMappers/SupportMappers/supportCatalogMapper";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";

const BasicInformation = ({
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
  const savedData = machineState?.context?.formData?.basicInformation || {};
  const isCaseData = machineState?.context?.formData?.isCaseData;

  const initialFormValues = {
    businessSector: savedData?.businessSector || "",
    coreApplication: savedData?.coreApplication || "",
    businessSectorValue: savedData?.businessSectorValue || "",
    coreApplicationValue: savedData?.coreApplicationValue || "",
    catalogId: savedData?.catalogId || "",
    recordTypeId: savedData?.recordTypeId || "",
  };

  const [formValues, setFormValues] = useState(initialFormValues);
  const [coreApplicationOptions, setCoreApplicationOptions] = useState([]);
  const { items: catalogItems, isLoading: isCatalogLoading } = useSupportCatalog({
    enabled: !isCaseData,
  });

  const formData = machineState?.context?.formData || {};

  const gridFields = externalGridFields || basicInformationGridFields;
  const conditionMatrix = externalConditionMatrix || basicInformationConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );
  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "basicInformation",
    send,
    formValues,
  });

  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers;

  const componentState = {
    formValues,
    coreApplicationOptions,
    catalogItems,
    isCatalogLoading,
    isCaseData: Boolean(isCaseData),
  };

  const stateSetters = {
    setFormValues,
    setCoreApplicationOptions,
  };

  const { handlers, fields: fieldsWithHandlers } = useBasicInformationForm(
    componentState,
    stateSetters,
    fieldsWithBehaviors
  );

  useEffect(() => {
    if (isCaseData || !catalogItems.length || !formValues.businessSector) {
      return;
    }

    const catalogOptions = mapBusinessAreaOptions(catalogItems, formValues.businessSector);
    if (catalogOptions.length > 0) {
      setCoreApplicationOptions(catalogOptions);
    }

    if (!formValues.coreApplication) {
      return;
    }

    const selection = mapCatalogSelection(
      findCatalogEntry(catalogItems, formValues.businessSector, formValues.coreApplication),
      formValues.businessSector,
      formValues.coreApplication
    );

    setFormValues((prev) => {
      if (
        prev.catalogId === selection.catalogId &&
        prev.recordTypeId === selection.recordTypeId &&
        prev.businessSectorValue === selection.businessSectorValue &&
        prev.coreApplicationValue === selection.coreApplicationValue
      ) {
        return prev;
      }
      return { ...prev, ...selection };
    });
  }, [isCaseData, catalogItems, formValues.businessSector, formValues.coreApplication]);

  useBasicInformationDraftLoader({
    isDraft,
    draftData,
    draftLoadingStatus,
    markSectionAsLoaded,
    handleDraftBusinessSectorChange: handlers.handleDraftBusinessSectorChange,
    isCatalogLoading,
  });

  // Required-field validation + push values to the machine.
  useEffect(() => {
    const validations = [
      { field: "businessSector", condition: formValues.businessSector?.trim().length > 0 },
      { field: "coreApplication", condition: formValues.coreApplication?.trim().length > 0 },
    ];

    validations.forEach(({ field, condition }) => {
      setFieldMessage(field, "", null);
      if (condition) {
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
      section: "basicInformation",
      data: formValues,
    });
  }, [formValues, shouldHighlight]);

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
    rows: basicFieldRows,
    getGridRowClassName: getBasicGridRowClassName,
    getFieldClassName: getBasicFieldClassName,
    columnLayoutStyle: basicColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.basic || [],
    fieldsPerRow: 2,
  });

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName, columnLayoutStyle) => {
    return (
      <div className="basic-information-fields">
        {fieldRows.map((row, rowIndex) => {
          const visibleFields = filterVisibleFields(row.fields);

          if (visibleFields.length === 0) {
            return null;
          }

          return (
            <div
              key={`row-${rowIndex}`}
              className={getGridRowClassName({
                extraGap: row.extraGap,
                customClass: "basic-information-grid",
              })}
              style={columnLayoutStyle}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "basic-information-field",
                  })}
                >
                  {renderField({
                    field,
                    formValues,
                    isDisabled,
                    isLoading: false,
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
    <div className="basic-information-container">
      {fieldsBySection.basic && fieldsBySection.basic.length > 0 && (
        <div className="basic-information-section">
          <FormSectionHeader
            number="1"
            name="Basic Information"
            description={
              savedData?.customBasicInformationTitle ?? basicInformationSections.basic.title
            }
          />
          <div className="basic-information-card">
            {renderFields(
              basicFieldRows,
              getBasicGridRowClassName,
              getBasicFieldClassName,
              basicColumnLayoutStyle
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BasicInformation;
