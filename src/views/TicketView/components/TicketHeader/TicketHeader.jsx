import React, { useMemo, useState } from "react";
import { ModusWcTypography, ModusWcLoader } from "@trimble-oss/moduswebcomponents-react";
import {
  renderField,
  getFieldRows,
  getGridRowClassName,
  getFieldClassName,
} from "../../../../utils/FormUtils/form-utils";
import { filterVisibleFields } from "../../../../utils/FieldUtils/fieldUtils";
import { ticketHeaderFields, ticketHeaderSections } from "./data/TicketHeaderFields";
import { resolveResolutionSectionTitle, useTicketHeaderForm } from "./utils/TicketHeaderUtils";
import FormSectionDropzone from "../../../../components/common/FormSectionDropzone/FormSectionDropzone";
import "./TicketHeader.css";
import ErrorModal from "../../../../components/common/ErrorModal/ErrorModal";
import { CASE_TYPES } from "../../../../enums/caseTypes";
import { isTicketInteractionDisabled } from "../../utils/ticketInteractionUtils";

const RESOLUTION_FIELDS_PER_ROW = {
  [CASE_TYPES.RMA_REPAIR]: 2,
  [CASE_TYPES.RMA_REPLACEMENT]: 2,
  [CASE_TYPES.RMA_UPGRADE]: 2,
  [CASE_TYPES.RMA_MISSHIPMENT]: 2,
  [CASE_TYPES.RMA_SALES_RETURN]: 2,
};

const getFieldsPerRow = (caseType, sectionKey) => {
  if (sectionKey !== "resolution") return 1;
  return RESOLUTION_FIELDS_PER_ROW[caseType] ?? 1;
};

const buildInitialFormValues = (ticketData, headerFields) => {
  const resolution = ticketData.resolution || {};

  const values = {
    origin: ticketData.origin || "",
    attachments: ticketData.attachments || [],
    caseNumber: ticketData.caseNumber || "",
    accountId:
      ticketData.requestor?.distributionPartnerAccountId ||
      ticketData.rmaRequestor?.distributionPartnerAccountId ||
      ticketData.serviceContact?.distributionPartnerAccountId ||
      ticketData.accountId ||
      "",
  };

  headerFields.forEach((field) => {
    values[field.id] = resolution[field.id] ?? "";
  });

  return values;
};

/**
 * Read-only case header shown on the left column of `/ticket-view` when the
 * "Ticket View" switch is off. `headerSections`/`headerFields` are supplied
 * by `CASE_TYPE_CONFIG` per case type (warranty by default) so the same
 * shell renders Warranty, RMA Repair, and RMA Replace layouts.
 */
const TicketHeader = ({
  ticketData = {},
  caseType = CASE_TYPES.DEALER_WARRANTY_CLAIM,
  headerSections = ticketHeaderSections,
  headerFields = ticketHeaderFields,
}) => {
  const [formValues, setFormValues] = useState(() =>
    buildInitialFormValues(ticketData, headerFields)
  );

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const showExpenseSection =
    caseType === CASE_TYPES.DEALER_WARRANTY_CLAIM || caseType === CASE_TYPES.RMA_REPAIR;
  const isAttachmentUploadDisabled =
    isUploading || isTicketInteractionDisabled(formValues.origin, caseType);

  const [errorModalOpen, setErrorModalOpen] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState("");
  const [dropzoneKey, setDropzoneKey] = useState(0);

  const componentState = { formValues, caseType };
  const stateSetters = {
    setFormValues,
    setIsUploading,
    setUploadProgress,
    setErrorModalOpen,
    setErrorModalMessage,
  };

  const formConfig = useTicketHeaderForm(componentState, stateSetters, headerFields);
  const handlers = formConfig.handlers;
  const fieldsWithHandlers = formConfig.fields;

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

  // Precompute grid rows for every section/subsection declared in the config.
  // Built from plain helpers (not the `useFormGrid` hook) since the number of
  // subsections varies per case type and hooks can't be called a variable
  // number of times.
  const sectionRows = useMemo(() => {
    const rows = {};
    Object.entries(headerSections).forEach(([sectionKey, sectionConfig]) => {
      rows[sectionKey] = {};
      Object.keys(sectionConfig.subsections || {}).forEach((subsectionKey) => {
        const fields = fieldsBySection[sectionKey]?.[subsectionKey] || [];
        rows[sectionKey][subsectionKey] = getFieldRows(
          fields,
          getFieldsPerRow(caseType, sectionKey)
        );
      });
    });
    return rows;
  }, [headerSections, fieldsBySection, caseType]);

  const renderFields = (fieldRows, fieldsPerRow = 1) => {
    const allFields = fieldRows.flatMap((row) => filterVisibleFields(row.fields));
    if (allFields.length === 0) return null;

    const renderFieldCell = (field) => (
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
    );

    if (fieldsPerRow > 1) {
      return (
        <div className="ticket-header-fields">
          <div
            className={getGridRowClassName({
              customClass: "ticket-header-grid rma-resolution-grid",
            })}
            style={{ "--form-grid-columns": `repeat(${fieldsPerRow}, 1fr)` }}
          >
            {allFields.map(renderFieldCell)}
          </div>
        </div>
      );
    }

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
              style={{ "--form-grid-columns": `repeat(${fieldsPerRow}, 1fr)` }}
            >
              {visibleFields.map(renderFieldCell)}
            </div>
          );
        })}
      </div>
    );
  };

  const renderSubsection = (subsectionKey, subsectionTitle, rows, fieldsPerRow = 1) => {
    if (!rows || rows.length === 0) return null;

    return (
      <div className="subsection" key={subsectionKey}>
        {subsectionTitle ? (
          <ModusWcTypography key={`${subsectionTitle}-title`} size="2xl" weight="normal">
            {subsectionTitle}
          </ModusWcTypography>
        ) : null}
        {renderFields(rows, fieldsPerRow)}
      </div>
    );
  };

  const renderExpenseColumn = (subsectionKey, columnTitle, rows, fieldsPerRow = 1) => {
    if (!rows || rows.length === 0) return null;

    return (
      <div className="expense-column" key={subsectionKey}>
        {columnTitle ? (
          <ModusWcTypography size="md" weight="semibold">
            {columnTitle}
          </ModusWcTypography>
        ) : null}
        {renderFields(rows, fieldsPerRow)}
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
      {Object.entries(headerSections).map(([sectionKey, sectionConfig]) => {
        const isExpenseSection = sectionKey === "expense";
        if (isExpenseSection && !showExpenseSection) return null;

        const subsectionEntries = Object.entries(sectionConfig.subsections || {});
        const hasVisibleContent = subsectionEntries.some(
          ([subsectionKey]) => (sectionRows[sectionKey]?.[subsectionKey] || []).length > 0
        );
        if (!hasVisibleContent) return null;

        // Service Support case types show "Resolution Details" instead of
        // "Resolution" for this section; every other section keeps its
        // config-provided title as-is.
        const sectionTitle =
          sectionKey === "resolution"
            ? resolveResolutionSectionTitle(caseType)
            : sectionConfig.title;

        return (
          <div className="section" key={sectionKey}>
            <ModusWcTypography
              key={`${sectionTitle}-title`}
              size={isExpenseSection ? "xl" : "2xl"}
              weight="light"
            >
              {sectionTitle}
            </ModusWcTypography>
            <div className="section-content">
              {isExpenseSection ? (
                <div className="expense-columns">
                  {subsectionEntries.map(([subsectionKey, subsectionConfig]) =>
                    renderExpenseColumn(
                      subsectionKey,
                      subsectionConfig.title,
                      sectionRows[sectionKey]?.[subsectionKey],
                      getFieldsPerRow(caseType, sectionKey)
                    )
                  )}
                </div>
              ) : (
                subsectionEntries.map(([subsectionKey, subsectionConfig]) =>
                  renderSubsection(
                    subsectionKey,
                    subsectionConfig.title,
                    sectionRows[sectionKey]?.[subsectionKey],
                    getFieldsPerRow(caseType, sectionKey)
                  )
                )
              )}
            </div>
          </div>
        );
      })}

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
            chipsAboveDropzone={true}
            showDeleteButton={false}
            disabled={isAttachmentUploadDisabled}
            subText="Upload up to 10 files, 50MB each."
          />
        </div>
      </div>

      {isUploading && (
        <div className="upload-overlay">
          <ModusWcLoader size="lg" color="white" variant="spinner" aria-label="Uploading files" />
          <ModusWcTypography size="lg" weight="light">
            {uploadProgress}
          </ModusWcTypography>
        </div>
      )}
    </div>
  );
};

export default TicketHeader;
