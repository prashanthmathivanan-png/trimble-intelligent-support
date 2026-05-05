import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  ModusWcTypography,
  ModusWcLoader,
} from "@trimble-oss/moduswebcomponents-react";
import {
  useFormGrid,
  renderField,
} from "../../../../utils/FormUtils/form-utils";
import { filterVisibleFields } from "../../../../utils/FieldUtils/fieldUtils";
import {
  ticketHeaderFields,
  ticketHeaderSections,
} from "./data/TicketHeaderFields";
import { useTicketHeaderForm } from "./utils/TicketHeaderUtils";
import FormSectionDropzone from "../../../../components/common/FormSectionDropzone/FormSectionDropzone";
import "./TicketHeader.css";
import ErrorModal from "../../../../components/common/ErrorModal/ErrorModal";

const TicketHeader = ({ ticketData = {} }) => {
  const resolution = ticketData.resolution || {};

  const [formValues, setFormValues] = useState({
    origin: ticketData.origin || "",
    dateApprovedAndClosed: resolution.dateApprovedAndClosed || "",
    additionalComments: resolution.additionalComments || "",
    totalParts: resolution.totalParts || "",
    totalLabor: resolution.totalLabor || "",
    totalOtherCosts: resolution.totalOtherCosts || "",
    totalAmount: resolution.totalAmount || "",
    attachments: ticketData.attachments || [],
    caseNumber: ticketData.caseNumber || "",
    accountId: ticketData.requestor?.distributionPartnerAccountId || "",
  });

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");

  const [errorModalOpen, setErrorModalOpen] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState("");
  const [dropzoneKey, setDropzoneKey] = useState(0);

  const { handlers, fields: fieldsWithHandlers } = useMemo(() => {
    const componentState = { formValues };
    const stateSetters = {
      setFormValues,
      setIsUploading,
      setUploadProgress,
      setErrorModalOpen,
      setErrorModalMessage,
    };

    return useTicketHeaderForm(
      componentState,
      stateSetters,
      ticketHeaderFields,
    );
  }, [
    formValues,
    setFormValues,
    setIsUploading,
    setUploadProgress,
    errorModalOpen,
  ]);

  const fieldsBySection = useMemo(() => {
    const grouped = {};
    fieldsWithHandlers.forEach((field) => {
      const section = field.section || "default";
      const subsection = field.subsection || "default";

      if (!grouped[section]) {
        grouped[section] = {};
      }
      if (!grouped[section][subsection]) {
        grouped[section][subsection] = [];
      }
      grouped[section][subsection].push(field);
    });
    return grouped;
  }, [fieldsWithHandlers]);

  const resolutionDateInfoGrid = useFormGrid({
    fields: fieldsBySection.resolution?.dateInfo,
    fieldsPerRow: 1,
  });
  const resolutionRepairDetailsGrid = useFormGrid({
    fields: fieldsBySection.resolution?.repairDetails,
    fieldsPerRow: 1,
  });

  const expenseAfterDiscountGrid = useFormGrid({
    fields: fieldsBySection.expense?.afterDiscount,
    fieldsPerRow: 1,
  });

  const renderFields = (
    fieldRows,
    getGridRowClassName,
    getFieldClassName,
    columnLayoutStyle,
  ) => {
    return (
      <div className="ticket-header-fields">
        {fieldRows.map((row, rowIndex) => {
          const visibleFields = filterVisibleFields(row.fields);
          if (visibleFields.length === 0) return null;

          return (
            <div
              key={`row-${rowIndex}`}
              className={getGridRowClassName({
                extraGap: row.extraGap,
                customClass: "ticket-header-grid",
              })}
              style={columnLayoutStyle}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "ticket-header-field",
                  })}
                >
                  {renderField({
                    field,
                    formValues,
                    isDisabled: false,
                    isLoading: false,
                  })}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    );
  };

  const renderSubsection = (subsectionTitle, gridConfig) => {
    if (!gridConfig.rows || gridConfig.rows.length === 0) return null;

    return (
      <div className="subsection">
        <ModusWcTypography
          key={`${subsectionTitle}-title`}
          size="2xl"
          weight="normal"
        >
          {subsectionTitle}
        </ModusWcTypography>
        {renderFields(
          gridConfig.rows,
          gridConfig.getGridRowClassName,
          gridConfig.getFieldClassName,
          gridConfig.columnLayoutStyle,
        )}
      </div>
    );
  };

  const renderExpenseColumn = (columnTitle, gridConfig) => {
    if (!gridConfig.rows || gridConfig.rows.length === 0) return null;

    return (
      <div className="expense-column">
        <ModusWcTypography size="md" weight="semibold">
          {columnTitle}
        </ModusWcTypography>
        {renderFields(
          gridConfig.rows,
          gridConfig.getGridRowClassName,
          gridConfig.getFieldClassName,
          gridConfig.columnLayoutStyle,
        )}
      </div>
    );
  };

  return (
    <div className="ticket-header-container">
      <ErrorModal
        isOpen={errorModalOpen}
        onClose={() => {
          const modalEl = document.getElementById("error-modal");
          if (modalEl?.close) {
            modalEl.close();
          }
          setDropzoneKey((prev) => prev + 1);
          setErrorModalOpen(false);
          setErrorModalMessage("");
        }}
        title="Uploading Failed!"
        description={errorModalMessage}
      />
      {/* Resolution Section */}
      {fieldsBySection.resolution && (
        <div className="section">
          <ModusWcTypography
            key={`${ticketHeaderSections.resolution.title}-title`}
            size="2xl"
            weight="light"
          >
            {ticketHeaderSections.resolution.title}
          </ModusWcTypography>
          <div className="section-content">
            {renderSubsection(
              ticketHeaderSections.resolution.subsections.dateInfo.title,
              resolutionDateInfoGrid,
            )}
            {renderSubsection(
              ticketHeaderSections.resolution.subsections.repairDetails.title,
              resolutionRepairDetailsGrid,
            )}
          </div>
        </div>
      )}

      {/* Repair Expense Section */}
      {fieldsBySection.expense && (
        <div className="section">
          <ModusWcTypography size="xl" weight="light">
            {ticketHeaderSections.expense.title}
          </ModusWcTypography>
          <div className="section-content">
            <div className="expense-columns">
              {renderExpenseColumn(
                ticketHeaderSections.expense.subsections.afterDiscount.title,
                expenseAfterDiscountGrid,
              )}
            </div>
          </div>
        </div>
      )}

      <div className="section">
        <ModusWcTypography size="xl" weight="light">
          Attachments
        </ModusWcTypography>
        <div className="section-content">
          <FormSectionDropzone
            id="attachments"
            key={dropzoneKey}
            name="attachments"
            label=""
            includeStateIcon={false}
            multiple={true}
            value={formValues.attachments || []}
            onFilesAdded={handlers.handleFileUpload}
            onDownload={handlers.handleAttachmentClick}
            acceptFileTypes=".pdf,.jpg,.png,.doc"
            chipsAboveDropzone={true}
            showDeleteButton={false}
            disabled={isUploading || formValues.origin !== "TIS"}
            subText="Supported file types: PDF, DOC, DOCX, TXT, JPG, PNG (Max 50MB)"
          />
        </div>
      </div>

      {isUploading && (
        <div className="upload-overlay">
          <ModusWcLoader
            size="lg"
            color="white"
            variant="spinner"
            aria-label="Uploading files"
          />
          <ModusWcTypography size="lg" weight="light">
            {uploadProgress}
          </ModusWcTypography>
        </div>
      )}
    </div>
  );
};

export default TicketHeader;
