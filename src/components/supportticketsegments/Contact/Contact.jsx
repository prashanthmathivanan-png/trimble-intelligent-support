import "./Contact.css";
import { useState, useEffect, useMemo } from "react";
import { useFormGrid, renderField } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import { contactGridFields, contactSections } from "./data/ContactGridFields";
import { contactConditionMatrix } from "./conditions/ContactConditions";
import { useContactForm } from "./utils/ContactUtils";
import { fetchExternalUserDefaults } from "../../ticketsegments/shared/contactLookup/contactLookupHandlers";
import { isExternalUser, getUserAccountId } from "../../../utils/PermissionUtils/perm-utils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import { useContactDraftLoader } from "./hooks/useContactDraftLoader";

const Contact = ({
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
  const savedData = machineState?.context?.formData?.contact || {};

  const initialFormValues = {
    distributionPartner: savedData?.distributionPartner || "",
    distributionPartnerAccountId: savedData?.distributionPartnerAccountId || "",
    contact: savedData?.contact || "",
    distributionPartnerInfo: savedData?.distributionPartnerInfo || "",
    contactInfo: savedData?.contactInfo || "",
    partnerReferenceNumber: savedData?.partnerReferenceNumber || "",
  };
  const [formValues, setFormValues] = useState(initialFormValues);

  const formData = machineState?.context?.formData || {};

  const gridFields = externalGridFields || contactGridFields;
  const conditionMatrixResolved = externalConditionMatrix || contactConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrixResolved),
    [gridFields, formValues, formData, conditionMatrixResolved]
  );
  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "contact",
    send,
    formValues,
  });

  const { fields: fieldsWithHandlers } = useContactForm(
    { formValues, machineState },
    { setFormValues },
    send,
    fieldsWithBehaviors,
    validationHelpers
  );

  useContactDraftLoader({
    isDraft,
    draftData,
    draftLoadingStatus,
    markSectionAsLoaded,
    setFormValues,
  });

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

  const {
    rows: customerFieldRows,
    getGridRowClassName: getCustomerGridRowClassName,
    getFieldClassName: getCustomerFieldClassName,
  } = useFormGrid({
    fields: fieldsBySection.customer || [],
    fieldsPerRow: 2,
  });

  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers;

  useEffect(() => {
    if (machineState?.value === "contact") {
      setFormValues((prev) => ({ ...prev }));
    }
  }, [machineState?.value]);

  useEffect(() => {
    const SEARCH_INPUT_FIELDS = ["distributionPartner", "contact"];

    const validations = [
      {
        field: "distributionPartner",
        condition: Boolean(
          formValues.distributionPartner &&
          formValues.distributionPartnerAccountId?.trim().length > 0
        ),
      },
      {
        field: "distributionPartnerInfo",
        condition: Boolean(formValues.distributionPartnerInfo),
      },
      {
        field: "contact",
        condition: Boolean(formValues.contact && formValues.contactInfo.trim().length > 0),
      },
      {
        field: "contactInfo",
        condition: Boolean(formValues.contactInfo),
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
      section: "contact",
      data: formValues,
    });
  }, [formValues, shouldHighlight]);

  useEffect(() => {
    if (isDisabled) return;
    const accountId = getUserAccountId();
    if (!isExternalUser() || !accountId) return;

    return fetchExternalUserDefaults({ accountId, setFormValues });
  }, [isDisabled]);

  useEffect(() => {
    if (machineState.context?.sectionStatus?.contact?.isDisabled) {
      setFormValues(initialFormValues);
    }
  }, [machineState.context?.sectionStatus?.contact?.isDisabled]);

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName) => {
    return (
      <div className="contact-fields">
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
                customClass: "contact-grid",
              })}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "contact-field",
                  })}
                >
                  {renderField({
                    field,
                    formValues,
                    isDisabled,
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
    <div className="contact-container">
      {fieldsBySection.contact && fieldsBySection.contact.length > 0 && (
        <div className="contact-section">
          <FormSectionHeader
            number="3"
            name="Contact"
            description={
              savedData?.customContactTitle ?? "Provide Requestor and Customer contact details"
            }
          />
          <div className="contact-card">
            <ModusWcTypography size="2xl" weight="normal">
              {contactSections.contact.title}
            </ModusWcTypography>
            {renderFields(contactFieldRows, getContactGridRowClassName, getContactFieldClassName)}
          </div>
        </div>
      )}

      {fieldsBySection.customer && fieldsBySection.customer.length > 0 && (
        <div className="contact-section">
          <div className="contact-card">
            <ModusWcTypography size="2xl" weight="normal">
              {contactSections.customer.title}
            </ModusWcTypography>
            {renderFields(
              customerFieldRows,
              getCustomerGridRowClassName,
              getCustomerFieldClassName
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Contact;
