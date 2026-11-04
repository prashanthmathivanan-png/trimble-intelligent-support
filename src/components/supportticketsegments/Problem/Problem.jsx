import "./Problem.css";
import { useEffect, useState, useMemo } from "react";
import { useInventorySerialTypeahead } from "../../ticketsegments/shared/productLookup/serialTypeaheadField";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import {
  filterVisibleFields,
  applyMatrixBehaviors,
  generateFieldKey,
} from "../../../utils/FieldUtils/fieldUtils";
import { problemGridFields, problemSections } from "./data/ProblemGridFields";
import { problemConditionMatrix } from "./conditions/ProblemConditions";
import { useProblemForm } from "./utils/ProblemUtils";
import { useProblemDraftLoader } from "./hooks/useProblemDraftLoader";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";

const Problem = ({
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
  const savedData = machineState?.context?.formData?.problem || {};
  const isCaseData = machineState?.context?.formData?.isCaseData;
  const basicInformation = machineState?.context?.formData?.basicInformation || {};
  const isBusinessSectorAndCoreApplicationProvided =
    basicInformation?.businessSector && basicInformation?.coreApplication;

  const savedPairedValue = (key) => (isCaseData ? savedData?.[key] : savedData?.[key] || "");
  const serialNumberFallbackValue = () => {
    if (!isCaseData) return "";
    return isBusinessSectorAndCoreApplicationProvided ? savedData?.serialNumber || "" : "";
  };

  const initialFormValues = {
    subject: savedData?.subject || "",
    description: savedData?.description || "",
    files: savedData?.files || savedData?.attachments || [],
    isLicensingIssue: savedData?.isLicensingIssue || "no",
    serialNumberOfTheGNSSReceiver:
      savedPairedValue("serialNumberOfTheGNSSReceiver") ||
      serialNumberFallbackValue("serialNumberOfTheGNSSReceiver"),
    gnssReceiverFirmwareVersion: savedPairedValue("gnssReceiverFirmwareVersion"),
    serialNumberOfTheTotalStation:
      savedPairedValue("serialNumberOfTheTotalStation") ||
      serialNumberFallbackValue("serialNumberOfTheTotalStation"),
    totalStationFirmwareVersion: savedPairedValue("totalStationFirmwareVersion"),
    serialNumberOfTheDataCollector:
      savedData?.serialNumberOfTheDataCollector ||
      serialNumberFallbackValue("serialNumberOfTheDataCollector"),
    siteworksVersionNumber: savedData?.siteworksVersionNumber || "",
    tidOrLicensedSerialNumber: savedData?.tidOrLicensedSerialNumber || "",
    tbcVersionNumber: savedData?.tbcVersionNumber || "",
    trimbleSerialNumbersForAllAffectedDevices:
      savedData?.trimbleSerialNumbersForAllAffectedDevices || [],
    sourceOfDesignOrProjectData: savedData?.sourceOfDesignOrProjectData || "",
    worksManagerAccountName: savedData?.worksManagerAccountName || "",
    shortOrganizationName: savedPairedValue("shortOrganizationName"),
    projectName: savedPairedValue("projectName"),
    machineManufacturer: savedPairedValue("machineManufacturer"),
    machineModel: savedPairedValue("machineModel"),
    machineCondition: savedData?.machineCondition || "",
    machineFactoryFitLevel: savedPairedValue("machineFactoryFitLevel"),
    machineSerialNumber: savedPairedValue("machineSerialNumber"),
    machineType: savedPairedValue("machineType"),
    baseRoverSetup: savedPairedValue("baseRoverSetup"),
    coreApplication: savedData?.coreApplication || "",
    businessSector: savedData?.businessSector || "",
    serialNumber: savedPairedValue("serialNumber"),
    partNumber: savedPairedValue("partNumber"),
    productName: savedData?.productName || "",
    productNameLabel: savedData?.productNameLabel || savedData?.productName || "",
    productNameValue: savedData?.productNameValue || "",
    productFamilyLabel: savedData?.productFamilyLabel || "",
    productFamilyValue: savedData?.productFamilyValue || "",
    serialValidated: !!savedData?.serialNumber,
    partValidated: !!savedData?.partNumber,
    serialNumberOfTheDataCollectorValidated: !!savedData?.serialNumberOfTheDataCollector,
    serialNumberOfTheTotalStationValidated: !!savedData?.serialNumberOfTheTotalStation,
    serialNumberOfTheGNSSReceiverValidated: !!savedData?.serialNumberOfTheGNSSReceiver,
    isCaseData: isCaseData || false,
    isCaseTransferred:
      machineState?.context?.formData?.isCaseTransferred === true ||
      savedData?.isCaseTransferred === true,
  };

  const [formValues, setFormValues] = useState(initialFormValues);
  const [partNumberOptions, setPartNumberOptions] = useState(savedData?.partNumberOptions || []);
  const [disabledFields, setDisabledFields] = useState({
    partNumber: !savedData?.serialNumber,
  });
  const [loadingStates, setLoadingStates] = useState({
    serialNumber: false,
    partNumber: false,
    serialNumberOfTheDataCollector: false,
    serialNumberOfTheTotalStation: false,
    serialNumberOfTheGNSSReceiver: false,
  });
  const [serialSearchCounter, setSerialSearchCounter] = useState(0);
  const serialNumberTypeahead = useInventorySerialTypeahead();
  const gnssReceiverSerialTypeahead = useInventorySerialTypeahead();
  const totalStationSerialTypeahead = useInventorySerialTypeahead();
  const dataCollectorSerialTypeahead = useInventorySerialTypeahead();

  const formData = machineState?.context?.formData || {};

  const gridFields = externalGridFields || problemGridFields;
  const conditionMatrix = externalConditionMatrix || problemConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );
  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "problem",
    send,
    formValues,
  });

  const {
    fieldMessages,
    setFieldValid,
    setFieldInvalid,
    setFieldMessage,
    setFieldWarning,
    setFieldNormal,
    clearFieldMessage,
    requiredFieldIds,
    validationState,
    setFieldError,
  } = validationHelpers;

  useEffect(() => {
    const reports = [
      ["serialNumber", serialNumberTypeahead.errorMessage],
      ["serialNumberOfTheGNSSReceiver", gnssReceiverSerialTypeahead.errorMessage],
      ["serialNumberOfTheTotalStation", totalStationSerialTypeahead.errorMessage],
      ["serialNumberOfTheDataCollector", dataCollectorSerialTypeahead.errorMessage],
    ];
    reports.forEach(([fieldId, message]) => {
      if (message) setFieldError?.(fieldId, message);
    });
  }, [
    dataCollectorSerialTypeahead.errorMessage,
    gnssReceiverSerialTypeahead.errorMessage,
    serialNumberTypeahead.errorMessage,
    setFieldError,
    totalStationSerialTypeahead.errorMessage,
  ]);

  const componentState = {
    formValues,
    partNumberOptions,
    disabledFields,
    loadingStates,
    serialTypeahead: {
      serialNumber: serialNumberTypeahead,
      serialNumberOfTheGNSSReceiver: gnssReceiverSerialTypeahead,
      serialNumberOfTheTotalStation: totalStationSerialTypeahead,
      serialNumberOfTheDataCollector: dataCollectorSerialTypeahead,
    },
  };

  const stateSetters = {
    setFormValues,
    setPartNumberOptions,
    setDisabledFields,
    setLoadingStates,
    setSerialSearchCounter,
  };

  const { handlers, fields: fieldsWithHandlers } = useProblemForm(
    componentState,
    stateSetters,
    machineState,
    send,
    fieldsWithBehaviors,
    validationHelpers
  );

  useEffect(() => {
    setFormValues((prev) => ({
      ...prev,
      coreApplication: machineState?.context?.formData?.basicInformation?.coreApplication || "",
      businessSector: machineState?.context?.formData?.basicInformation?.businessSector || "",
    }));
  }, [
    machineState?.context?.formData?.basicInformation?.coreApplication,
    machineState?.context?.formData?.basicInformation?.businessSector,
  ]);

  useProblemDraftLoader({
    isDraft,
    draftData,
    draftLoadingStatus,
    markSectionAsLoaded,
    setFormValues,
    setDisabledFields,
    handleDraftSerialNumberBlur: handlers.handleDraftSerialNumberBlur,
    handleDraftSerialFieldBlur: handlers.handleDraftSerialFieldBlur,
  });

  // Required-field validation + char-limit hints + push values to the machine.
  useEffect(() => {
    const charLimitFields = [
      { id: "subject", value: formValues.subject },
      { id: "description", value: formValues.description },
    ];

    charLimitFields.forEach(({ id, value }) => {
      const field = problemGridFields.find((f) => f.id === id);
      const currentLength = (value || "").trim().length;
      const maxLength = field?.maxLength;
      if (maxLength) {
        if (currentLength === maxLength) {
          setFieldWarning(id, `Limit of ${maxLength} characters reached`);
        } else {
          setFieldNormal(id, `Limit ${maxLength} characters`);
        }
      }
    });

    const validations = [
      { field: "subject", condition: formValues.subject?.trim().length > 0 },
      { field: "description", condition: formValues.description?.trim().length > 0 },
      { field: "files", condition: formValues.files?.length > 0 },
    ];

    validations.forEach(({ field, condition }) => {
      if (condition) {
        setFieldValid(field);
      } else {
        if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
          setFieldMessage(field, "", "error");
        }
        setFieldInvalid(field);
      }
    });

    const isPartRequired = requiredFieldIds.includes("partNumber");
    const hasPartNumber = Boolean(formValues.partNumber?.trim());
    const serialWithoutPart = Boolean(formValues.serialNumber?.trim()) && !hasPartNumber;

    if (isPartRequired && !hasPartNumber) {
      if (!isDisabled && shouldHighlight) {
        setFieldMessage("partNumber", "", "error");
      }
      setFieldInvalid("partNumber");
    } else if (!isPartRequired && !serialWithoutPart) {
      clearFieldMessage("partNumber");
    }

    send({
      type: "UPDATE",
      section: "problem",
      data: formValues,
    });
  }, [formValues, shouldHighlight]);

  useEffect(() => {
    const gateOptionalField = (fieldId, isProvided, isValidated) => {
      if (!isProvided) {
        return;
      }
      const currentValidity = validationState?.[fieldId];
      if (currentValidity === undefined) {
        return;
      }
      const desiredValidity = !!isValidated;
      if (currentValidity === desiredValidity) {
        return;
      }
      if (desiredValidity) {
        setFieldValid(fieldId);
      } else {
        setFieldInvalid(fieldId);
      }
    };

    gateOptionalField(
      "serialNumber",
      (formValues.serialNumber ?? "").trim().length > 0,
      formValues.serialValidated
    );
    gateOptionalField(
      "partNumber",
      (formValues.partNumber ?? "").trim().length > 0,
      formValues.partValidated
    );
    gateOptionalField(
      "serialNumberOfTheDataCollector",
      (formValues.serialNumberOfTheDataCollector ?? "").trim().length > 0,
      formValues.serialNumberOfTheDataCollectorValidated
    );
    gateOptionalField(
      "serialNumberOfTheTotalStation",
      (formValues.serialNumberOfTheTotalStation ?? "").trim().length > 0,
      formValues.serialNumberOfTheTotalStationValidated
    );
    gateOptionalField(
      "serialNumberOfTheGNSSReceiver",
      (formValues.serialNumberOfTheGNSSReceiver ?? "").trim().length > 0,
      formValues.serialNumberOfTheGNSSReceiverValidated
    );
  }, [
    formValues.serialNumber,
    formValues.partNumber,
    formValues.serialValidated,
    formValues.partValidated,
    formValues.serialNumberOfTheDataCollectorValidated,
    formValues.serialNumberOfTheTotalStationValidated,
    formValues.serialNumberOfTheGNSSReceiverValidated,
    validationState,
  ]);

  const fieldsBySection = useMemo(() => {
    const grouped = {};
    filterVisibleFields(fieldsWithHandlers).forEach((field) => {
      const section = field.section || "default";
      if (!grouped[section]) {
        grouped[section] = [];
      }
      grouped[section].push(field);
    });
    return grouped;
  }, [fieldsWithHandlers]);

  const {
    rows: problemFieldRows,
    getGridRowClassName: getProblemGridRowClassName,
    getFieldClassName: getProblemFieldClassName,
    columnLayoutStyle: problemColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.problem || [],
    fieldsPerRow: 2,
  });

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName, columnLayoutStyle) => {
    return (
      <div className="problem-fields">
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
                customClass: "problem-grid",
              })}
              style={columnLayoutStyle}
            >
              {visibleFields.map((field) => {
                const fieldKey = generateFieldKey(field, "partNumber", serialSearchCounter);
                return (
                  <div
                    key={fieldKey}
                    className={getFieldClassName({
                      fullWidth: field.fullWidth,
                      type: field.type,
                      customClass: "problem-field",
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
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="problem-container">
      {fieldsBySection.problem && fieldsBySection.problem.length > 0 && (
        <div className="problem-section">
          <FormSectionHeader
            number="2"
            name="Problem"
            description={savedData?.customProblemTitle ?? problemSections.problem.title}
          />
          <div className="problem-card">
            {renderFields(
              problemFieldRows,
              getProblemGridRowClassName,
              getProblemFieldClassName,
              problemColumnLayoutStyle
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Problem;
