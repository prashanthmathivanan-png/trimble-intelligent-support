import "./ServicePartsContact.css";
import { useState, useEffect, useMemo, useRef } from "react";
import { useFormGrid, renderField } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { isExternalUser, getUserAccountId } from "../../../utils/PermissionUtils/perm-utils";
import { fetchExternalUserDefaults } from "../../ticketsegments/shared/contactLookup/contactLookupHandlers";
import { servicePartsContactGridFields } from "./data/ServicePartsContactFields";
import { servicePartsContactConditionMatrix } from "./conditions/ServicePartsContactConditions";
import {
  SECTION_KEY,
  PREREQUISITE_SECTION_KEY,
  CONTACT_HEADER_NUMBER,
  buildInitialContactValues,
  useServicePartsContactForm,
} from "./utils/servicePartsContactUtils";
import { useServicePartsContactDraftLoader } from "./hooks/useServicePartsContactDraftLoader";
import { useServicePartsContactValidation } from "./hooks/useServicePartsContactValidation";

const EMPTY_OBJECT = {};

const ServicePartsContact = ({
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
  const savedData = machineState?.context?.formData?.[SECTION_KEY] || EMPTY_OBJECT;

  const initialFormValues = useMemo(() => buildInitialContactValues(savedData), [savedData]);

  const [formValues, setFormValues] = useState(initialFormValues);

  const formData = machineState?.context?.formData || EMPTY_OBJECT;
  const isCaseData = Boolean(formData?.isCaseData);

  const gridFields = externalGridFields || servicePartsContactGridFields;
  const conditionMatrix = externalConditionMatrix || servicePartsContactConditionMatrix;
  const isPrerequisiteSectionValid = Boolean(
    machineState.context?.sectionStatus?.[PREREQUISITE_SECTION_KEY]?.isValid
  );
  const shouldDisableContactFields = isDisabled || !isPrerequisiteSectionValid;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: SECTION_KEY,
    send,
    formValues,
  });

  const { fieldMessages } = validationHelpers;

  const { fields: fieldsWithHandlers } = useServicePartsContactForm({
    formValues,
    setFormValues,
    send,
    fieldsWithBehaviors,
    validationHelpers,
    isCaseData,
    shouldDisableContactFields,
  });

  useServicePartsContactDraftLoader({
    isDraft,
    draftData,
    draftLoadingStatus,
    markSectionAsLoaded,
    setFormValues,
    formValues,
    shouldDisableContactFields,
  });

  useServicePartsContactValidation({
    formValues,
    shouldHighlight,
    isDisabled,
    shouldDisableContactFields,
    validationHelpers,
    send,
  });

  const hasFetchedExternalDefaultsRef = useRef(false);

  useEffect(() => {
    if (!isPrerequisiteSectionValid || shouldDisableContactFields) return;
    if (hasFetchedExternalDefaultsRef.current) return;
    // Draft hydration owns DP/contact — never race autofill against saved values.
    if (isDraft) return;

    const accountId = getUserAccountId();
    if (!isExternalUser() || !accountId) return;

    hasFetchedExternalDefaultsRef.current = true;
    return fetchExternalUserDefaults({ accountId, setFormValues });
  }, [shouldDisableContactFields, isDraft, isPrerequisiteSectionValid]);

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
      <div className="service-parts-contact-fields">
        {fieldRows.map((row, rowIndex) => {
          const visibleFields = filterVisibleFields(row.fields);
          if (visibleFields.length === 0) return null;

          return (
            <div
              key={`row-${rowIndex}`}
              className={getGridRowClassName({
                extraGap: row.extraGap,
                customClass: "service-parts-contact-grid",
              })}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "service-parts-contact-field",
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
    <div className="service-parts-contact-container">
      {fieldsBySection.contact && fieldsBySection.contact.length > 0 && (
        <div className="service-parts-contact-section">
          <FormSectionHeader
            number={CONTACT_HEADER_NUMBER}
            name="Contact"
            description="Provide Requestor details"
          />
          <div className="service-parts-contact-card">
            {renderFields(contactFieldRows, getContactGridRowClassName, getContactFieldClassName)}
          </div>
        </div>
      )}
    </div>
  );
};

export default ServicePartsContact;
