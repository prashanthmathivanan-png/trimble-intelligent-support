import "./Requestor.css";
import { useState, useEffect, useRef, useMemo } from "react";
import { useFormGrid, renderField } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  applyMatrixBehaviors,
} from "../../../utils/FieldUtils/fieldUtils";
import {
  requestorGridFields,
  requestorSections,
} from "./data/RequestorGridFields";
import { requestorConditionMatrix } from "./conditions/RequestorConditions";
import { useRequestorForm } from "./utils/RequestorUtils";
import TechnicianManagementService from "../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import {
  isExternalUser,
  getUserAccountId,
  getPermissionCache,
  checkPermissions,
} from "../../../utils/PermissionUtils/perm-utils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";

const Requestor = ({
  send,
  isDisabled,
  machineState,
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  showFieldErrors = false,
}) => {
  const savedData = machineState?.context?.formData?.requestor || {};

  const initialFormValues = {
    distributionPartner: savedData?.distributionPartner || "",
    distributionPartnerAccountId: savedData?.distributionPartnerAccountId || "",
    contact: savedData?.contact || "",
    distributionPartnerInfo: savedData?.distributionPartnerInfo || "",
    contactInfo: savedData?.contactInfo || "",
    technicianName: savedData?.technicianName || "",
    technicianEmail: savedData?.technicianEmail || "",
    customerName: savedData?.customerName || "",
    partnerReferenceNumber: savedData?.partnerReferenceNumber || "",
    requestReason:
      machineState?.context?.formData?.problemDescription?.requestReason || "",
  };
  const [formValues, setFormValues] = useState(initialFormValues);

  // Get global form data for cross-section conditions
  const formData = machineState?.context?.formData || {};

  // Apply matrix behaviors BEFORE validation hook
  const fieldsWithBehaviors = useMemo(
    () =>
      applyMatrixBehaviors(
        requestorGridFields,
        formValues,
        formData,
        requestorConditionMatrix,
      ),
    [formValues, formData],
  );

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors, // Pass matrix-applied fields
    section: "requestor",
    send,
    formValues,
    showAllErrors: showFieldErrors,
  });

  const componentState = {
    formValues,
    machineState,
  };

  const stateSetters = {
    setFormValues,
  };

  const { handlers, fields: fieldsWithHandlers } = useRequestorForm(
    componentState,
    stateSetters,
    send,
    fieldsWithBehaviors, // Pass matrix-applied fields
    validationHelpers,
  );

  // Draft loading
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.requestor ||
      !draftLoadingStatus?.problemDescription
    ) {
      return;
    }

    const {
      technicianEmail,
      technicianName,
      contact,
      contactInfo,
      distributionPartner,
      distributionPartnerAccountId,
      distributionPartnerInfo,
      customerName,
      partnerReferenceNumber,
    } = draftData;

    const loadDraftData = async () => {
      setFormValues((prev) => ({
        ...prev,
        technicianEmail: technicianEmail || "",
        technicianName: technicianName || "",
        contact: contact || "",
        contactInfo: contactInfo || "",
        distributionPartner: distributionPartner || "",
        distributionPartnerAccountId: distributionPartnerAccountId || "",
        distributionPartnerInfo: distributionPartnerInfo || "",
        customerName: customerName || "",
        partnerReferenceNumber: partnerReferenceNumber || "",
      }));

      if (
        !contact ||
        !contactInfo ||
        !technicianName ||
        !technicianEmail ||
        !distributionPartner
      ) {
        markSectionAsLoaded("requestor");
        return;
      }

      if (machineState?.context?.sectionStatus?.requestor?.isValid) {
        markSectionAsLoaded("requestor");
      }
    };

    loadDraftData();
  }, [
    isDraft,
    machineState?.context?.sectionStatus?.requestor?.isValid,
    draftLoadingStatus?.problemDescription,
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

  const { setFieldValid, setFieldInvalid, resetValidation } = validationHelpers;

  useEffect(() => {
    if (machineState?.value === "requestor") {
      setFormValues((prev) => ({ ...prev }));
    }
  }, [machineState?.value]);

  useEffect(() => {
    setFormValues((prev) => ({
      ...prev,
      requestReason:
        machineState?.context?.formData?.problemDescription?.requestReason ||
        "",
    }));
  }, [machineState?.context?.formData?.problemDescription?.requestReason]);

  useEffect(() => {
    const validations = [
      {
        field: "distributionPartner",
        condition: formValues.distributionPartner ? true : false,
      },
      {
        field: "distributionPartnerInfo",
        condition: formValues.distributionPartnerInfo ? true : false,
      },
      {
        field: "contact",
        condition: formValues.contact ? true : false,
      },
      {
        field: "contactInfo",
        condition: formValues.contactInfo ? true : false,
      },
      {
        field: "technicianName",
        condition: formValues.technicianName ? true : false,
      },
      {
        field: "technicianEmail",
        condition: formValues.technicianEmail ? true : false,
      },
    ];
    validations.forEach(({ field, condition }) => {
      condition ? setFieldValid(field) : setFieldInvalid(field);
    });

    send({
      type: "UPDATE",
      section: "requestor",
      data: formValues,
    });
  }, [formValues]);

  useEffect(() => {
    async function fetchDistributionPartner() {
      const accountId = getUserAccountId();
      if (isExternalUser() && accountId) {
        const response =
          await TechnicianManagementService.getDistributorPartners({
            accountNumber: accountId,
          });
        if (response.data && response.data.length > 0) {
          const partner = response.data[0];
          const address = partner.billingAddress;
          const formattedAddress = address
            ? [
                address.street,
                address.city,
                address.state,
                address.postalCode,
                address.country,
              ]
                .filter(Boolean)
                .join("\n")
            : "";
          setFormValues((prev) => ({
            ...prev,
            distributionPartner: partner.name,
            distributionPartnerInfo: formattedAddress,
            distributionPartnerAccountId: partner.fchPartyId,
          }));
        }
      }
    }
    fetchDistributionPartner();
  }, []);

  useEffect(() => {
    if (machineState.context?.sectionStatus?.requestor?.isDisabled) {
      setFormValues(initialFormValues);
    }
  }, [machineState.context?.sectionStatus?.requestor?.isDisabled]);

  // Render fields for a section using pre-computed grid data
  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName) => {
    return (
      <div className="requestor-fields">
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
                customClass: "requestor-grid",
              })}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "requestor-field",
                  })}
                >
                  {renderField({
                    field,
                    formValues,
                    isDisabled,
                    fieldMessage: validationHelpers.fieldMessages[field.id],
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
    <div className="requestor-container">
      {/* Section 1: Distribution Partner */}
      {fieldsBySection.requestor && fieldsBySection.requestor.length > 0 && (
        <div className="requestor-section">
          <ModusWcTypography key="requestor-title" size="2xl" weight="light">
            {savedData?.customRequestorTitle ??
              "Requestor and Customer Details"}
          </ModusWcTypography>
          <div className="requestor-card">
            <ModusWcTypography size="2xl" weight="normal">
              {requestorSections.requestor.title}
            </ModusWcTypography>
            {renderFields(
              requestorFieldRows,
              getRequestorGridRowClassName,
              getRequestorFieldClassName,
            )}
          </div>
        </div>
      )}

      {/* Section 2: Customer */}
      {fieldsBySection.customer && fieldsBySection.customer.length > 0 && (
        <div className="requestor-section">
          <div className="requestor-card">
            <ModusWcTypography size="2xl" weight="normal">
              {requestorSections.customer.title}
            </ModusWcTypography>
            {renderFields(
              customerFieldRows,
              getCustomerGridRowClassName,
              getCustomerFieldClassName,
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Requestor;
