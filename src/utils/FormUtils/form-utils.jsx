import "./form-utils.css";
import FormSectionInput from "../../components/common/FormSectionInput/FormSectionInput";
import FormSectionAutocomplete from "../../components/common/FormSectionAutocomplete/FormSectionAutocomplete";
import FormSectionTextArea from "../../components/common/FormSectionTextArea/FormSectionTextArea";
import FormSectionInfoText from "../../components/common/FormSectionInfoText/FormSectionInfoText";
import FormSectionSelect from "../../components/common/FormSectionSelect/FormSectionSelect";
import FormSectionDate from "../../components/common/FormSectionDate/FormSectionDate";
import FormSectionDropzone from "../../components/common/FormSectionDropzone/FormSectionDropzone";
import FormSectionFileUpload from "../../components/common/FormSectionFileUpload/FormSectionFileUpload";
import FormSectionTableWizard from "../../components/common/FormSectionTableWizard/FormSectionTableWizard";
import FormSectionReadOnlyTable from "../../components/common/FormSectionReadOnlyTable/FormSectionReadOnlyTable";
import FormSectionPolicyBadge from "../../components/common/FormSectionPolicyBadge/FormSectionPolicyBadge";
import FormSectionRadioGroup from "../../components/common/FormSectionRadioGroup/FormSectionRadioGroup";
import FormSectionChipsInput from "../../components/common/FormSectionChipsInput/FormSectionChipsInput";
import FormSectionTokenInput from "../../components/common/FormSectionTokenInput/FormSectionTokenInput";
import FormSectionNumberInput from "../../components/common/FormSectionNumberInput/FormSectionNumberInput";
import {
  ModusWcTextarea,
  ModusWcCheckbox,
  ModusWcTooltip,
  ModusWcIcon,
  ModusWcInputFeedback,
} from "@trimble-oss/moduswebcomponents-react";
import { useMemo } from "react";
import { FIELDS_PER_ROW } from "./constants/constants";
import FeedBackWithoutIcon from "../../components/common/FeedbackWithoutIcon/FeedBackWithoutIcon";

/**
 * Helper function to generate class names for grid rows
 *
 * @param {Object} options - Options for class generation
 * @param {Boolean} options.extraGap - Whether the row has extra gap
 * @param {String} options.baseClass - Base class name (default: 'form-grid')
 * @param {String} options.customClass - Optional custom class
 * @returns {String} Combined class names
 */
export const getGridRowClassName = ({
  extraGap = false,
  baseClass = "form-grid",
  customClass = "",
}) => {
  const classes = [baseClass];

  if (extraGap) {
    classes.push("with-extra-gap");
  }

  if (customClass) {
    classes.push(customClass);
  }

  return classes.join(" ");
};

/**
 * Helper function to generate class names for grid fields
 *
 * @param {Object} options - Options for class generation
 * @param {Boolean} options.fullWidth - Whether the field spans full width
 * @param {String} options.type - Field type
 * @param {String} options.baseClass - Base class name (default: 'form-field')
 * @param {String} options.customClass - Optional custom class
 * @returns {String} Combined class names
 */
export const getFieldClassName = ({
  fullWidth = false,
  baseClass = "form-field",
  customClass = "",
}) => {
  const classes = [baseClass];

  if (fullWidth) {
    classes.push("full-width");
  }

  if (customClass) {
    classes.push(customClass);
  }

  return classes.join(" ");
};

/**
 * Hook to create a form grid with configurable number of columns
 *
 * @param {Object} options - Configuration options
 * @param {Array} options.fields - Field definitions
 * @param {Number} options.fieldsPerRow - Number of fields per row (optional)
 * @returns {Object} Form grid configuration with fieldsPerRow and rows
 */
export const useFormGrid = ({ fields, fieldsPerRow = FIELDS_PER_ROW }) => {
  // Memoize rows to avoid recalculation on every render
  const rows = useMemo(() => getFieldRows(fields, fieldsPerRow), [fields, fieldsPerRow]);

  // Using CSS variable allows for potential theming/overrides while still being scoped
  const columnLayoutStyle = useMemo(
    () => ({
      "--form-grid-columns": `repeat(${fieldsPerRow}, 1fr)`,
    }),
    [fieldsPerRow]
  );

  return {
    fieldsPerRow,
    rows,
    getGridRowClassName,
    getFieldClassName,
    columnLayoutStyle, // Apply this inline to isolate grid layout from global changes
  };
};

/**
 * Updates the CSS variable for form fields per row
 * @param {Number} count - Number of fields per row
 */
export const setFieldsPerRow = (count) => {
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--form-fields-per-row", count);
  }
};
setFieldsPerRow(FIELDS_PER_ROW);

// Field wrapper styles are defined in form-utils.css

/**
 * Groups fields into rows for grid layout
 * @param {Array} fields - Array of field definitions
 * @param {Number} fieldsPerRow - Number of fields per row (defaults to FIELDS_PER_ROW constant)
 * @returns {Array} Array of row objects, each containing fields for that row
 */
export const getFieldRows = (fields, fieldsPerRow = FIELDS_PER_ROW) => {
  const rows = [];
  let currentRow = [];
  let rowHasExtraGap = false;

  fields.forEach((field) => {
    if (field.fullWidth) {
      // If field is full-width, push current row (if any) and create a separate row for the full-width field
      if (currentRow.length > 0) {
        rows.push({ fields: currentRow, extraGap: rowHasExtraGap });
        currentRow = [];
        rowHasExtraGap = false;
      }
      rows.push({ fields: [field], extraGap: field.extraGap || false });
    } else if (currentRow.length === fieldsPerRow) {
      // If current row is full, push it and start a new one
      rows.push({ fields: currentRow, extraGap: rowHasExtraGap });
      currentRow = [field];
      rowHasExtraGap = field.extraGap || false;
    } else {
      // Add field to current row
      currentRow.push(field);
      rowHasExtraGap = rowHasExtraGap || field.extraGap || false;
    }
  });

  // Add any remaining fields
  if (currentRow.length > 0) {
    rows.push({ fields: currentRow, extraGap: rowHasExtraGap });
  }

  return rows;
};

/**
 * Common renderer for text input fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered text input component
 */
export const renderTextInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const { id, label, bordered, required, iconForSearch, showSuccessIcon, ...fieldEventHandlers } =
    field;

  // Create props for the component
  const props = {
    label,
    bordered: bordered !== false,
    required,
    type: "text",
    name: id,
    id,
    iconForSearch,
    showSuccessIcon,
    size: "sm",
    disabled: fieldDisabled,
    value: formValues[id] || "",
    fieldMessage,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionInput {...props} {...mergedEventHandlers} />;
};

/**
 * Common renderer for number input fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered number input component
 */
export const renderNumberInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const { id, label, required, min, max, placeholder, hideSpinners, ...fieldEventHandlers } = field;

  // Create props for the component
  const props = {
    label,
    required,
    name: id,
    id,
    min,
    max,
    placeholder,
    hideSpinners,
    size: "sm",
    disabled: fieldDisabled,
    value: formValues[id] ?? "",
    fieldMessage,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };
  return <FormSectionNumberInput {...props} {...mergedEventHandlers} />;
};

/**
 * Common renderer for autocomplete input fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered autocomplete component
 */
export const renderAutocompleteInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const { id, label, required, iconForDropdown, iconForSearch, items, ...fieldEventHandlers } =
    field;

  // Create props for the component
  const props = {
    label,
    name: id,
    id,
    disabled: fieldDisabled,
    items: items || [],
    required,
    size: "sm",
    iconForDropdown,
    iconForSearch,
    "debounce-ms": "300",
    "min-chars": "0",
    value: formValues[id] || "",
    fieldMessage,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionAutocomplete {...props} {...mergedEventHandlers} />;
};

/**
 * Common renderer for textarea fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered textarea component
 */
export const renderTextareaInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const { id, label, required, rows, ...fieldEventHandlers } = field;

  // Create props for the component
  const props = {
    label,
    name: id,
    disabled: fieldDisabled,
    value: formValues[id] || "",
    rows: rows || "3",
    required,
    fieldMessage,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionTextArea {...props} {...mergedEventHandlers} />;
  // return <ModusWcTextarea {...props} {...mergedEventHandlers}></ModusWcTextarea>;
};

/**
 * Common renderer for select fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered textarea component
 */
export const renderSelectInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const { id, label, required, items, ...fieldEventHandlers } = field;

  // Create props for the component
  const props = {
    label: label,
    name: id,
    id,
    disabled: fieldDisabled,
    items: items || [],
    required,
    size: "sm",
    value: formValues[id] || "",
    fieldMessage,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };
  return <FormSectionSelect {...props} {...mergedEventHandlers} />;
};

/**
 * Common renderer for checkbox fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered checkbox component with optional tooltip
 */
export const renderCheckboxInput = ({ field, fieldDisabled, formValues, eventHandlers = {} }) => {
  // Extract field properties excluding event handlers
  const { id, label, tooltip, ...fieldEventHandlers } = field;

  // Create props for the component
  const props = {
    name: id,
    label,
    checked: !!formValues[id],
    disabled: fieldDisabled,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return (
    <div className="checkbox-container">
      <ModusWcCheckbox {...props} {...mergedEventHandlers}></ModusWcCheckbox>
      {tooltip && (
        <ModusWcTooltip position="bottom" content={tooltip}>
          <ModusWcIcon name="info" size="sm"></ModusWcIcon>
        </ModusWcTooltip>
      )}
    </div>
  );
};

/**
 * Common renderer for radio group fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @returns {JSX.Element} The rendered radio group component
 */
export const renderRadioGroupInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const { id, label, required, options, size, ...fieldEventHandlers } = field;

  // For radio groups, preserve boolean false as a valid value (e.g., "No" answers)
  // Only coerce to empty string if value is null or undefined
  const radioValue = formValues[id] !== null && formValues[id] !== undefined ? formValues[id] : "";

  // Create props for the component
  const props = {
    label,
    name: id,
    id,
    disabled: fieldDisabled,
    options: options || [],
    required,
    size: size || "md",
    value: radioValue,
    fieldMessage,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionRadioGroup {...props} {...mergedEventHandlers} />;
};

/**
 * Common renderer for file upload fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @returns {JSX.Element} The rendered file upload component
 */
export const renderFileUploadInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const {
    id,
    label,
    acceptFileTypes,
    multiple,
    maxFileCount,
    maxFileNameLength,
    maxTotalFileSizeBytes,
    instructions,
    fileDraggedOverInstructions,
    includeStateIcon,
    successMessage,
    invalidFileTypeMessage,
    customClass,
    ...fieldEventHandlers
  } = field;

  // Create props for the component
  const props = {
    label,
    id,
    disabled: fieldDisabled,
    multiple: multiple !== false,
    value: formValues[id] || [],
    fieldMessage,
  };

  // Add optional props if they exist
  if (acceptFileTypes) props.acceptFileTypes = acceptFileTypes;
  if (maxFileCount) props.maxFileCount = maxFileCount;
  if (maxFileNameLength) props.maxFileNameLength = maxFileNameLength;
  if (maxTotalFileSizeBytes) props.maxTotalFileSizeBytes = maxTotalFileSizeBytes;
  if (instructions) props.instructions = instructions;
  if (fileDraggedOverInstructions) props.fileDraggedOverInstructions = fileDraggedOverInstructions;
  if (includeStateIcon !== undefined) props.includeStateIcon = includeStateIcon;
  if (successMessage) props.successMessage = successMessage;
  if (invalidFileTypeMessage) props.invalidFileTypeMessage = invalidFileTypeMessage;
  if (customClass) props.customClass = customClass;

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionDropzone {...props} {...mergedEventHandlers} />;
};

/**
 * Common renderer for single file upload fields (paperclip button with chip)
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @returns {JSX.Element} The rendered single file upload component
 */
export const renderSingleFileUpload = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const { id, label, required, accept, buttonText, customClass, ...fieldEventHandlers } = field;

  // Create props for the component
  const props = {
    id,
    name: id,
    label,
    required,
    disabled: fieldDisabled,
    accept,
    buttonText,
    customClass,
    value: formValues[id] || null,
    fieldMessage,
  };

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionFileUpload {...props} {...mergedEventHandlers} />;
};

/** Common renderer for info text fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered info text component
 */
export const renderInfoText = ({ field, formValues, fieldMessage = {}, eventHandlers = {} }) => {
  return (
    <FormSectionInfoText
      value={formValues[field.id] || ""}
      label={field.label || ""}
      fieldMessage={fieldMessage || {}}
      eventHandlers={eventHandlers || {}}
      adjacent={field.adjacent}
      adjacentClass={field.adjacentClass}
      customClass={field.customClass}
    />
  );
};

/**
 * Common renderer for policy badge fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered policy badge component
 */
export const renderPolicyBadge = ({ field, formValues, fieldMessage = {}, eventHandlers = {} }) => {
  // Extract startDate and endDate field IDs from field config
  const startDateFieldId = field.startDateField || `${field.id}StartDate`;
  const endDateFieldId = field.endDateField || `${field.id}EndDate`;

  return (
    <FormSectionPolicyBadge
      value={formValues[field.id] || ""}
      label={field.label || ""}
      startDate={formValues[startDateFieldId] || ""}
      endDate={formValues[endDateFieldId] || ""}
      fieldMessage={fieldMessage || {}}
      {...eventHandlers}
    />
  );
};

/**
 * Common renderer for date fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @returns {JSX.Element} The rendered date component
 */
export const renderDateInput = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  // Extract field properties excluding event handlers
  const {
    id,
    label,
    required,
    format,
    min,
    max,
    statusIconName,
    statusIconClassName,
    statusIconSize,
    ...fieldEventHandlers
  } = field;

  // Create props for the component
  const props = {
    label,
    name: id,
    id,
    disabled: fieldDisabled,
    required,
    size: "sm",
    format: format || "yyyy-mm-dd",
    bordered: true,
    value: formValues[id] || "",
    fieldMessage,
    statusIconName,
    statusIconClassName,
    statusIconSize,
  };

  // Add optional props if they exist
  if (min) props.min = min;
  if (max) props.max = max;

  // Merge event handlers from field and parent, prioritizing parent handlers
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionDate {...props} {...mergedEventHandlers} />;
};

/**
 * Build props for table wizard component
 * @private
 */
const buildTableWizardProps = (field, formValues, fieldDisabled, fieldMessage) => {
  const { id, label, required, columns } = field;

  const baseProps = {
    id,
    label,
    required,
    disabled: fieldDisabled,
    columns: columns || [],
    data: formValues[id] || [],
    fieldMessage,
  };

  const optionalFields = [
    "addButtonText",
    "showAddButton",
    "showRowNumbers",
    "allowDelete",
    "allowEdit",
    "emptyState",
    "minRows",
    "maxRows",
    "useModal",
    "customClass",
    "alwaysEditable",
    "tableTitle",
    "tableSummary",
    "tableTitleClass",
    "tableSummaryClass",
    "showColumnHeaders",
    "renderCollapsibleSummary",
  ];

  optionalFields.forEach((fieldName) => {
    if (field[fieldName] !== undefined) {
      baseProps[fieldName] = field[fieldName];
    }
  });

  return baseProps;
};

/**
 * Common renderer for table wizard fields
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.eventHandlers - Custom event handlers passed from parent
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @returns {JSX.Element} The rendered table wizard component
 */
export const renderTableWizard = ({
  field,
  fieldDisabled,
  formValues,
  eventHandlers = {},
  fieldMessage,
}) => {
  const {
    id: _id,
    label: _label,
    required: _required,
    columns: _columns,
    addButtonText: _addButtonText,
    showAddButton: _showAddButton,
    showRowNumbers: _showRowNumbers,
    allowDelete: _allowDelete,
    allowEdit: _allowEdit,
    emptyState: _emptyState,
    minRows: _minRows,
    maxRows: _maxRows,
    useModal: _useModal,
    customClass: _customClass,
    alwaysEditable: _alwaysEditable,
    tableTitle: _tableTitle,
    tableSummary: _tableSummary,
    tableTitleClass: _tableTitleClass,
    tableSummaryClass: _tableSummaryClass,
    showColumnHeaders: _showColumnHeaders,
    renderCollapsibleSummary: _renderCollapsibleSummary,
    ...fieldEventHandlers
  } = field;

  const props = buildTableWizardProps(field, formValues, fieldDisabled, fieldMessage);
  const mergedEventHandlers = { ...fieldEventHandlers, ...eventHandlers };

  return <FormSectionTableWizard {...props} {...mergedEventHandlers} />;
};

/**
 * Common renderer for chips input fields (clickable container with chips and search icon)
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @returns {JSX.Element} The rendered chips input component
 */
export const renderChipsInput = ({ field, fieldDisabled, formValues, fieldMessage }) => {
  return (
    <FormSectionChipsInput
      field={field}
      fieldDisabled={fieldDisabled}
      formValues={formValues}
      fieldMessage={fieldMessage}
    />
  );
};

/**
 * Common renderer for token/chip text input fields.
 * User types text and presses Enter/Space/Comma to convert it into a removable chip.
 * The field value is stored as an array of strings.
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Boolean} params.fieldDisabled - Whether the field is disabled
 * @param {Object} params.formValues - Current form values
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @returns {JSX.Element} The rendered token input component
 */
export const renderTokenInput = ({ field, fieldDisabled, formValues, fieldMessage }) => {
  return (
    <FormSectionTokenInput
      field={field}
      fieldDisabled={fieldDisabled}
      formValues={formValues}
      fieldMessage={fieldMessage}
    />
  );
};

/**
 * Common renderer for read-only data tables (no add/edit/delete).
 * Data comes from formValues[field.id]. Empty / non-array values still mount
 * the table shell; hide the field via the condition matrix when no cue is wanted.
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Object} params.formValues - Current form values
 * @returns {JSX.Element} The rendered read-only table component
 */
export const renderReadOnlyTable = ({ field, formValues }) => {
  const data = formValues?.[field.id];
  return (
    <FormSectionReadOnlyTable
      columns={field.columns}
      data={Array.isArray(data) ? data : []}
      idKey={field.idKey}
      testId={field.testId}
      ariaLabel={field.ariaLabel}
    />
  );
};

/**
 * Renders the appropriate field component based on field type
 *
 * @param {Object} params - Parameters for rendering the field
 * @param {Object} params.field - Field definition object
 * @param {Object} params.formValues - Current form values
 * @param {Boolean} params.isDisabled - Whether the form is disabled
 * @param {Boolean} params.isLoading - Whether the form is loading
 * @param {String} params.errorMessage - Optional error message to display under the field (legacy support)
 * @param {Object} params.fieldMessage - Optional field message object with type and text
 * @param {Object} params.customRenderers - Optional custom renderers to override defaults
 * @param {Object} params - Any additional properties will be treated as event handlers
 * @returns {JSX.Element|null} The rendered field component
 */
export const renderField = ({
  field,
  formValues,
  isDisabled,
  isLoading,
  errorMessage,
  fieldMessage,
  customRenderers = {},
  ...eventHandlers
}) => {
  if (field.type === "empty") {
    return null;
  }

  // Determine if the field should be disabled
  const fieldDisabled =
    isDisabled || (isLoading && field.disableWhileLoading) || field.readonly === true;

  // Get the appropriate renderer, using custom one if provided
  const renderers = {
    text: renderTextInput,
    number: renderNumberInput,
    autocomplete: renderAutocompleteInput,
    textarea: renderTextareaInput,
    checkbox: renderCheckboxInput,
    radio: renderRadioGroupInput,
    fileupload: renderFileUploadInput,
    singlefileupload: renderSingleFileUpload,
    info: renderInfoText,
    select: renderSelectInput,
    date: renderDateInput,
    tablewizard: renderTableWizard,
    readOnlyTable: renderReadOnlyTable,
    policybadge: renderPolicyBadge,
    chipsInput: renderChipsInput,
    tokeninput: renderTokenInput,
    ...customRenderers,
  };

  const renderer = renderers[field.type] || renderers.text;

  const renderedField = renderer({
    field,
    fieldDisabled,
    formValues,
    eventHandlers,
    fieldMessage,
  });

  const excludeFieldMessages = ["tablewizard", "readOnlyTable"];

  // Determine the message to display (support both new fieldMessage object and legacy errorMessage)
  const messageToShow = field.fieldMessage?.text || fieldMessage?.text || errorMessage;
  const messageType =
    field.fieldMessage?.type || fieldMessage?.type || (errorMessage ? "error" : null);

  // Return the field with feedback when needed
  return (
    <div className="field-wrapper">
      {renderedField}
      {messageToShow && !excludeFieldMessages.includes(field.type) && (
        <div className="field-message-container">
          <div className="field-message-wrapper">
            <FeedBackWithoutIcon messageType={messageType} messageToShow={messageToShow} />
          </div>
        </div>
      )}
    </div>
  );
};
