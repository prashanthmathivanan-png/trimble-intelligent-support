import "./Requestor.css";
import FormSectionCollapse from "../../../../components/common/FormSectionCollapse/FormSectionCollapse";
import Stepper from "../../../../components/common/Stepper/Stepper";
import { useState, useEffect } from "react";
import {
  useFormGrid,
  renderField,
} from "../../../../utils/FormUtils/form-utils";
import { FIELDS_PER_ROW } from "../../../../utils/FormUtils/constants/constants";
import { requestorGridFields } from "./data/RequestorGridFields";
import { useRequestorForm } from "./utils/RequestorUtils";
import DistributionPartnerModal from "./components/DistributionPartnerModal/DistributionPartnerModal";
import ContactModal from "./components/ContactModal/ContactModal";
import TechnicianManagementService from "../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import { isExternalUser } from "../../../../utils/PermissionUtils/perm-utils";
import { getUserAccountId } from "../../../../utils/PermissionUtils/perm-utils";
import useFieldValidationState from "../../../../hooks/ValidationHook/useFieldValidationState";

const Requestor = ({
  stepNumber,
  isLast,
  isValid,
  isInvalid,
  isDisabled,
  isExpanded,
  onToggle,
  send,
  machineState,
  showAllErrors,
}) => {
  const initialFormValues = {
    distributionPartner: "",
    contact: "",
    distributionPartnerInfo: "",
    contactInfo: "",
    technicianName: "",
    technicianEmail: "",
  };
  const [formValues, setFormValues] = useState(initialFormValues);
  const [contactOptions, setContactOptions] = useState([]);
  const [technicianNameOptions, setTechnicianNameOptions] = useState([]);
  const [technicianEmailOptions, setTechnicianEmailOptions] = useState([]);
  const [allTechniciansData, setAllTechniciansData] = useState([]); // Store all technicians including duplicates
  const [isDistributionPartnerModalOpen, setIsDistributionPartnerModalOpen] =
    useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [productModelName, setProductModelName] = useState("");
  const [distributionPartnerAccountId, setDistributionPartnerAccountId] =
    useState(""); // Store fchPartyId for technician API calls
  const [loadingStates, setLoadingStates] = useState({
    technicianName: false,
    technicianEmail: false,
  });
  const [technicianNamePagination, setTechnicianNamePagination] = useState({
    nextCursor: null,
    previousCursor: null,
    hasNextPage: false,
    hasPreviousPage: false,
    isLoadingMore: false,
  });
  const [technicianEmailPagination, setTechnicianEmailPagination] = useState({
    nextCursor: null,
    previousCursor: null,
    hasNextPage: false,
    hasPreviousPage: false,
    isLoadingMore: false,
  });

  const validationHelpers = useFieldValidationState({
    fields: requestorGridFields,
    section: "requestor",
    send,
    formValues,
    showAllErrors,
  });

  const componentState = {
    formValues,
    contactOptions,
    technicianNameOptions,
    technicianEmailOptions,
    allTechniciansData,
    isDistributionPartnerModalOpen,
    isContactModalOpen,
    productModelName,
    distributionPartnerAccountId,
    machineState,
    loadingStates,
    technicianNamePagination,
    technicianEmailPagination,
  };

  const stateSetters = {
    setFormValues,
    setContactOptions,
    setTechnicianNameOptions,
    setTechnicianEmailOptions,
    setAllTechniciansData,
    setIsDistributionPartnerModalOpen,
    setIsContactModalOpen,
    setProductModelName,
    setDistributionPartnerAccountId,
    setLoadingStates,
    setTechnicianNamePagination,
    setTechnicianEmailPagination,
  };

  const { handlers, fields: fieldsWithHandlers } = useRequestorForm(
    componentState,
    stateSetters,
    send,
    requestorGridFields,
    validationHelpers,
  );

  const {
    rows: fieldRows,
    getGridRowClassName,
    getFieldClassName,
  } = useFormGrid({
    fields: fieldsWithHandlers,
    fieldsPerRow: FIELDS_PER_ROW,
  });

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
        field: "technicianName",
        condition: formValues.technicianName ? true : false,
      },
      {
        field: "technicianEmail",
        condition: formValues.technicianEmail ? true : false,
      },
    ];
    validations.forEach(({ field, condition }) => {
      condition
        ? validationHelpers.setFieldValid(field)
        : validationHelpers.setFieldInvalid(field);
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
          const address = partner.primaryAddress;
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
          }));
          setDistributionPartnerAccountId(partner.fchPartyId);
        }
      }
    }
    fetchDistributionPartner();
  }, [getUserAccountId, isExternalUser]);

  useEffect(() => {
    if (machineState.context?.sectionStatus?.requestor?.isDisabled) {
      setFormValues(initialFormValues);
      setContactOptions([]);
      setTechnicianNameOptions([]);
      setTechnicianEmailOptions([]);
      setAllTechniciansData([]);
      setIsDistributionPartnerModalOpen(false);
      setIsContactModalOpen(false);
      setProductModelName("");
      setDistributionPartnerAccountId("");
      setLoadingStates({
        technicianName: false,
        technicianEmail: false,
      });
      setTechnicianNamePagination({
        currentPage: 0,
        hasNextPage: false,
        isLoadingMore: false,
      });
      setTechnicianEmailPagination({
        currentPage: 0,
        hasNextPage: false,
        isLoadingMore: false,
      });
    }
  }, [machineState.context?.sectionStatus?.requestor?.isDisabled]);

  return (
    <div className="requestor-formcontent-container">
      <div className="requestor-steppercolumn">
        <Stepper
          stepNumber={stepNumber}
          isLast={isLast ? isLast : false}
          isValid={isValid ? isValid : false}
          isInvalid={isInvalid ? isInvalid : false}
        />
      </div>
      <div className="requestor-formcolumn">
        <FormSectionCollapse
          title="Requestor"
          isExpanded={isExpanded}
          onToggle={onToggle}
        >
          <div className="requestor-content">
            {fieldRows.map((row, rowIndex) => (
              <div
                key={`row-${rowIndex}`}
                className={getGridRowClassName({
                  extraGap: row.extraGap,
                  customClass: "requestor-grid",
                })}
              >
                {row.fields.map((field) => (
                  <div
                    key={field.id}
                    className={getFieldClassName({
                      fullWidth: field.fullWidth,
                      customClass: "requestor-field",
                    })}
                  >
                    {renderField({
                      field,
                      formValues,
                      isDisabled,
                      isLoading: loadingStates[field.id] || false,
                      fieldMessage: validationHelpers.fieldMessages[field.id],
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </FormSectionCollapse>
      </div>

      {/* Distribution Partner Search Modal */}
      <DistributionPartnerModal
        isOpen={handlers.isDistributionPartnerModalOpen}
        onClose={handlers.handleCloseDistributionPartnerModal}
        onSelect={handlers.handleDistributionPartnerSelect}
        searchValue={formValues.distributionPartner}
      />

      {/* Contact Search Modal */}
      <ContactModal
        isOpen={handlers.isContactModalOpen}
        onClose={handlers.handleCloseContactModal}
        onSelect={handlers.handleContactSelect}
        searchValue={formValues.contact}
        accountId={distributionPartnerAccountId}
      />
    </div>
  );
};

export default Requestor;
