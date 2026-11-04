import "./RmaRequestor.css";
import { useState, useMemo, useEffect, useCallback } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import { rmaRequestorGridFields, rmaRequestorSections } from "./data/RmaRequestorGridFields";
import { rmaRequestorConditionMatrix } from "./conditions/RmaRequestorConditions";
import {
  getSavedReturnAddressState,
  isReturnAddressValid,
  useRmaRequestorForm,
} from "./utils/RmaRequestorUtils";
import { isExternalUser, getUserAccountId } from "../../../utils/PermissionUtils/perm-utils";
import { fetchExternalUserDefaults } from "../../ticketsegments/shared/contactLookup/contactLookupHandlers";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import ReturnAddressField from "./components/ReturnAddressField/ReturnAddressField";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";

const buildInitialFormValues = (savedData = {}) => {
  const savedReturnAddress = savedData.returnAddress || {};

  return {
    distributionPartner: savedData?.distributionPartner || "",
    distributionPartnerAccountId: savedData?.distributionPartnerAccountId || "",
    contact: savedData?.contact || "",
    distributionPartnerInfo: savedData?.distributionPartnerInfo || "",
    contactInfo: savedData?.contactInfo || "",
    partnerReferenceNumber: savedData?.partnerReferenceNumber || "",
    ...getSavedReturnAddressState(savedReturnAddress),
  };
};

const buildRequestorPayload = (formValues) => {
  const {
    returnAddressSelection,
    returnAddressUiMode: _returnAddressUiMode,
    returnAddressSource: _returnAddressSource,
    returnAddressFormDraft: _returnAddressFormDraft,
    ...rest
  } = formValues;

  return {
    ...rest,
    returnAddress: returnAddressSelection || {},
  };
};

const RmaRequestor = ({
  send,
  isDisabled,
  machineState,
  shouldHighlight,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  gridFields: externalGridFields,
  conditionMatrix: externalConditionMatrix,
}) => {
  const savedData = machineState?.context?.formData?.rmaRequestor || {};

  const [formValues, setFormValues] = useState(() => buildInitialFormValues(savedData));

  const gridFields = externalGridFields || rmaRequestorGridFields;
  const conditionMatrixResolved = externalConditionMatrix || rmaRequestorConditionMatrix;

  const fieldsWithBehaviors = useMemo(() => {
    const formData = machineState?.context?.formData || {};
    return applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrixResolved);
  }, [gridFields, formValues, machineState?.context?.formData, conditionMatrixResolved]);

  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "rmaRequestor",
    send,
    formValues,
  });

  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers;

  const { fields: fieldsWithHandlers, handlers } = useRmaRequestorForm(
    { formValues, machineState },
    { setFormValues },
    send,
    fieldsWithBehaviors,
    validationHelpers
  );

  const renderReturnAddressComposite = useCallback(
    ({ formValues: currentFormValues, fieldDisabled, fieldMessage }) => (
      <ReturnAddressField
        formValues={currentFormValues}
        disabled={fieldDisabled}
        fieldMessage={fieldMessage}
        handlers={handlers}
      />
    ),
    [handlers]
  );

  const customRenderers = useMemo(
    () => ({
      returnAddressComposite: renderReturnAddressComposite,
    }),
    [renderReturnAddressComposite]
  );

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
    rows: requestorFieldRows,
    getGridRowClassName: getRequestorGridRowClassName,
    getFieldClassName: getRequestorFieldClassName,
  } = useFormGrid({
    fields: fieldsBySection.requestor || [],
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

  useEffect(() => {
    if (machineState?.value === "rmaRequestor") {
      setFormValues((prev) => ({ ...prev }));
    }
  }, [machineState?.value]);

  useEffect(() => {
    const SEARCH_INPUT_FIELDS = ["distributionPartner", "contact", "returnAddress"];

    const validations = [
      {
        field: "distributionPartner",
        condition:
          formValues.distributionPartner &&
          formValues.distributionPartnerAccountId?.trim().length > 0,
      },
      { field: "distributionPartnerInfo", condition: !!formValues.distributionPartnerInfo },
      {
        field: "contact",
        condition: formValues.contact && formValues.contactInfo?.trim().length > 0,
      },
      { field: "contactInfo", condition: !!formValues.contactInfo },
      {
        field: "returnAddress",
        condition: isReturnAddressValid(formValues),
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

    send({ type: "UPDATE", section: "rmaRequestor", data: buildRequestorPayload(formValues) });
  }, [formValues, shouldHighlight]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isDisabled) return;
    const accountId = getUserAccountId();
    if (!isExternalUser() || !accountId) return;
    return fetchExternalUserDefaults({ accountId, setFormValues });
  }, [isDisabled]);

  // Clear stale values when section becomes disabled
  useEffect(() => {
    if (machineState.context?.sectionStatus?.rmaRequestor?.isDisabled) {
      setFormValues(buildInitialFormValues(savedData));
    }
  }, [machineState.context?.sectionStatus?.rmaRequestor?.isDisabled]);

  // Draft reopen: hydrate contact/distribution-partner/return-address fields from the mapped
  // draft. Runs after rmaProblem so the whole RMA reload sequence stays deterministic.
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.rmaRequestor ||
      !draftLoadingStatus?.rmaProblem
    ) {
      return;
    }

    setFormValues(buildInitialFormValues(draftData));
    markSectionAsLoaded("rmaRequestor");
  }, [isDraft, draftLoadingStatus?.rmaProblem]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName) => (
    <div className="rma-requestor-fields">
      {fieldRows.map((row, rowIndex) => {
        const visibleFields = filterVisibleFields(row.fields);
        if (visibleFields.length === 0) return null;

        return (
          <div
            key={`row-${rowIndex}`}
            className={getGridRowClassName({
              extraGap: row.extraGap,
              customClass: "rma-requestor-grid",
            })}
          >
            {visibleFields.map((field) => (
              <div
                key={field.id}
                className={getFieldClassName({
                  fullWidth: field.fullWidth,
                  type: field.type,
                  customClass: "rma-requestor-field",
                })}
              >
                {renderField({
                  field,
                  formValues,
                  isDisabled,
                  fieldMessage: fieldMessages[field.id],
                  customRenderers,
                })}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="rma-requestor-container" data-testid="rma-requestor">
      {fieldsBySection.requestor && fieldsBySection.requestor.length > 0 && (
        <div className="rma-requestor-section">
          <FormSectionHeader
            number="4"
            name="Contact"
            description="Provide Requestor and Customer contact details"
          />
          <div className="rma-requestor-card">
            <ModusWcTypography size="2xl" weight="normal">
              {rmaRequestorSections.requestor.title}
            </ModusWcTypography>
            {renderFields(
              requestorFieldRows,
              getRequestorGridRowClassName,
              getRequestorFieldClassName
            )}
          </div>
        </div>
      )}

      {fieldsBySection.customer && fieldsBySection.customer.length > 0 && (
        <div className="rma-requestor-section">
          <div className="rma-requestor-card">
            <ModusWcTypography size="2xl" weight="normal">
              {rmaRequestorSections.customer.title}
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

export default RmaRequestor;
