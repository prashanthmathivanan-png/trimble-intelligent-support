import "./ProblemDescription.css";
import { useEffect, useState, useMemo, useRef } from "react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import { REQUEST_REASONS } from "../../../enums/requestReasons";
import {
  problemDescriptionGridFields,
  problemDescriptionSections,
} from "./data/ProblemDescriptionGridFields";
import {
  problemDescriptionConditionMatrix,
  isCaseDataWithMissingReasonAndException,
} from "./conditions/ProblemDescriptionConditions";
import { useProblemDescriptionForm } from "./utils/ProblemDescriptionUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { getAtlasCases } from "../../../services/ProductManagementServices/atlasService";
import { getServiceBulletins } from "../../../services/ProductManagementServices/productService";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import { SUPPORTED_WARRANTY_EXCEPTIONS } from "./conditions/WarrantyExceptionOverrides";

const ProblemDescription = ({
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
  const serialNumber = machineState?.context?.formData?.productInformation?.serialNumber;
  const partNumber = machineState?.context?.formData?.productInformation?.partNumber;
  const serialized =
    machineState?.context?.formData?.productInformation?.serialized ||
    machineState?.context?.formData?.productInformation?.serialNumber?.trim().length > 0;
  const savedData = machineState?.context?.formData?.problemDescription || {};
  const isNewDefectiveServicePart =
    machineState?.context?.formData?.problemDescription?.requestReason ===
    REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART;
  const isCaseData = machineState?.context?.formData?.isCaseData;

  const initialFormValues = {
    serialNumber: savedData?.serialNumber || "",
    partNumber: savedData?.partNumber || "",
    serialized: serialized || false,
    requestReason: "",
    serialNumberForAssociatedPart: "",
    dateReceived: "",
    dateRepaired: "",
    dateDelivered: "",
    subject: "",
    failureDescription: "",
    repairDescription: "",
    symptom: "",
    failure: "",
    reasonForApprovalRequest: "",
    atlasCaseNumber: "",
    previousAtlasNumber: "",
    datePreviousRepair: "",
    files: [],
    repairedProductPartNumber: "",
    repairedProductDescription: "",
    serviceBulletin: savedData?.serviceBulletinTable || [],
    ...savedData,
    caseReferenceNumber: Array.isArray(savedData?.caseReferenceNumber)
      ? savedData.caseReferenceNumber
      : savedData?.caseReferenceNumber
        ? [savedData.caseReferenceNumber]
        : [],
  };

  const [formValues, setFormValues] = useState(initialFormValues);
  const [requestReasonItems, setRequestReasonItems] = useState(() => {
    const msReqReasons = machineState.context?.formData?.productInformation?.requestReasons;
    if (msReqReasons && msReqReasons.length > 0) return msReqReasons;
    if (savedData.requestReason) return [savedData.requestReason];
    return [];
  });
  const [symptomItems, setSymptomItems] = useState(
    savedData.symptom ? [{ label: savedData.symptom, value: savedData.symptom }] : []
  );
  const [failureItems, setFailureItems] = useState(
    savedData.failure
      ? [{ label: savedData.failure, value: savedData.failure }]
      : savedData?.failureItems || []
  );
  const [atlasCaseItems, setAtlasCaseItems] = useState(savedData?.atlasCaseItems || []);
  const atlasLookupKeyRef = useRef("");
  const pdDraftLoadInFlightRef = useRef(false);
  const pdDraftLoadPendingRerunRef = useRef(false);
  const [pdDraftLoadRerunTick, setPdDraftLoadRerunTick] = useState(0);
  const [loadingStates, setLoadingStates] = useState({
    failure: false,
    atlasCaseNumber: false,
    repairedProductPartNumber: false,
  });

  // Get global form data for cross-section conditions
  const formData = machineState?.context?.formData || {};

  const gridFields = externalGridFields || problemDescriptionGridFields;
  const conditionMatrix = externalConditionMatrix || problemDescriptionConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () => applyMatrixBehaviors(gridFields, formValues, formData, conditionMatrix),
    [gridFields, formValues, formData, conditionMatrix]
  );
  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);
  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "problemDescription",
    send,
    formValues,
    additionalData: {
      requestReasonItems: requestReasonItems,
      atlasCaseItems: atlasCaseItems,
      symptomItems: symptomItems,
      failureItems: failureItems,
    },
  });

  const {
    fieldMessages,
    setFieldValid,
    setFieldInvalid,
    resetValidation,
    setFieldWarning,
    setFieldNormal,
    setFieldInfo,
    setFieldError,
    setFieldMessage,
    requiredFieldIds,
    clearFieldMessage,
  } = validationHelpers;

  // Keep requestReasonItems in sync with requestReasons from Product Information.
  useEffect(() => {
    const apiRequestReasons = machineState?.context?.formData?.productInformation?.requestReasons;
    if (apiRequestReasons && apiRequestReasons.length > 0) {
      setRequestReasonItems(apiRequestReasons);
    }
  }, [machineState?.context?.formData?.productInformation?.requestReasons]);

  useEffect(() => {
    const isDisabled = machineState.context?.sectionStatus?.problemDescription?.isDisabled;

    if (isDisabled) {
      setFormValues(initialFormValues);
      resetValidation();
      return;
    }

    const initSymptom = () => {
      if (savedData?.symptomItems && savedData?.symptomItems.length > 0) {
        return savedData?.symptomItems;
      }
      let symptoms = machineState.context?.formData?.productInformation?.symptoms || [];
      symptoms = ["", ...symptoms];
      return symptoms.map((symptom) => ({
        label: symptom,
        value: symptom,
        visibleInMenu: true,
      }));
    };

    setSymptomItems(initSymptom());
  }, [
    machineState.context?.sectionStatus?.problemDescription?.isDisabled,
    machineState.context?.formData?.productInformation?.symptoms,
    machineState.context?.claimType,
  ]);

  useEffect(() => {
    const selectedRequestReason = formValues.requestReason;
    const isNewDefectiveServicePartSelected =
      selectedRequestReason === REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART;
    const isNewDefectiveServicePartInList = requestReasonItems.some(
      (item) => item === REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART
    );
    const repairedProductDescriptionIsNotEmpty =
      formValues.repairedProductDescription.trim().length > 0;
    const partNumberToUse = isNewDefectiveServicePartSelected
      ? formValues.repairedProductPartNumber
      : partNumber;
    const trimmedPartNumberToUse = partNumberToUse?.trim();
    const lookupKey = `${serialNumber || ""}|${trimmedPartNumberToUse || ""}`;

    const fetchAtlasCases = async () => {
      const today = new Date();
      const oneYearAgo = new Date(today);
      oneYearAgo.setFullYear(today.getFullYear() - 1);
      const dateFrom = oneYearAgo.toISOString().split("T")[0]; // Format: YYYY-MM-DD
      const dateTo = today.toISOString().split("T")[0]; // Format: YYYY-MM-DD

      try {
        setLoadingStates((prev) => ({ ...prev, atlasCaseNumber: true }));
        // This section is only used for Dealer Warranty Claim. If it is reused
        // for another case type, take case type from machine context or the route
        // instead of this hardcoded value.
        const atlasResponse = await getAtlasCases(
          serialNumber,
          trimmedPartNumberToUse,
          dateFrom,
          dateTo,
          "",
          80,
          1,
          CASE_TYPES.DEALER_WARRANTY_CLAIM
        );

        if (atlasResponse && atlasResponse.data && atlasResponse.data.length > 0) {
          const atlasOptions = atlasResponse.data.map((item) => ({
            value: item.atlasCaseNumber,
            label: item.atlasCaseNumber,
            visibleInMenu: true,
            focused: false,
            disabled: false,
            checkbox: false,
          }));
          setAtlasCaseItems(atlasOptions);
        } else {
          setAtlasCaseItems([]);
        }
      } catch {
        setAtlasCaseItems([]);
        setFieldWarning("atlasCaseNumber", "Could not load Atlas Case Numbers");
      } finally {
        setLoadingStates((prev) => ({ ...prev, atlasCaseNumber: false }));
      }
    };

    const hasChangedProductIdentifiers =
      formValues.serialNumber !== serialNumber || formValues.partNumber !== partNumber;

    if (isDisabled) {
      return;
    }

    if (isNewDefectiveServicePartInList && !isNewDefectiveServicePartSelected) {
      setAtlasCaseItems([]);
      atlasLookupKeyRef.current = "";
      return;
    }

    if (isNewDefectiveServicePartSelected && !repairedProductDescriptionIsNotEmpty) {
      setAtlasCaseItems([]);
      atlasLookupKeyRef.current = "";
      return;
    }

    if (!serialNumber?.trim() && !trimmedPartNumberToUse) {
      setAtlasCaseItems([]);
      atlasLookupKeyRef.current = "";
      return;
    }

    if (lookupKey !== atlasLookupKeyRef.current) {
      atlasLookupKeyRef.current = lookupKey;
      fetchAtlasCases();
    }

    if (hasChangedProductIdentifiers) {
      setFormValues((prev) => ({
        ...prev,
        serialNumber: serialNumber,
        partNumber: partNumber,
      }));
    }
  }, [
    serialNumber,
    partNumber,
    isDisabled,
    formValues.repairedProductDescription,
    formValues.repairedProductPartNumber,
    formValues.requestReason,
    requestReasonItems,
  ]);

  const componentState = {
    formValues,
    requestReasonItems,
    symptomItems,
    failureItems,
    atlasCaseItems,
    loadingStates,
    isCaseData,
  };

  const stateSetters = {
    setFormValues,
    setRequestReasonItems,
    setSymptomItems,
    setFailureItems,
    setAtlasCaseItems,
    setLoadingStates,
  };

  const { handlers, fields: fieldsWithHandlers } = useProblemDescriptionForm(
    componentState,
    stateSetters,
    machineState,
    send,
    fieldsWithBehaviors,
    validationHelpers
  );

  // Draft loading
  useEffect(() => {
    const productInfoReady =
      draftLoadingStatus?.productInformation ||
      machineState?.context?.sectionStatus?.productInformation?.isValid ||
      (machineState?.context?.formData?.productInformation?.requestReasons || []).length > 0;

    if (!isDraft || !draftData || draftLoadingStatus?.problemDescription || !productInfoReady) {
      return;
    }

    const {
      subject,
      failureDescription,
      dateReceived,
      dateRepaired,
      dateDelivered,
      requestReason,
      atlasCaseNumber,
      previousAtlasNumber,
      datePreviousRepair,
      failure,
      symptom,
      repairDescription,
      reasonForApprovalRequest,
      approverName,
      attachments,
      repairedProductDescription,
      repairedProductPartNumber,
      serialNumberForAssociatedPart,
      caseReferenceNumber,
      bulletinIds,
    } = draftData;

    const serviceBulletinCheck = async () => {
      if (!bulletinIds || bulletinIds.length === 0) {
        return;
      }

      try {
        setFieldInfo("serviceBulletin", "Validating service bulletins...");
        const response = await getServiceBulletins(partNumber, serialNumber);

        if (response?.data && Array.isArray(response.data)) {
          const matchedBulletins = response.data.filter((bulletin) =>
            bulletinIds.includes(bulletin.serviceBulletinNumber)
          );

          const matchedBulletinIds = matchedBulletins.map(
            (bulletin) => bulletin.serviceBulletinNumber
          );

          const missingBulletinIds = bulletinIds.filter((id) => !matchedBulletinIds.includes(id));

          const mappedBulletins = matchedBulletins.map((bulletin) => ({
            id: bulletin.serviceBulletinNumber,
            serviceBulletinNumber: bulletin.serviceBulletinNumber,
            bulletinOverview: bulletin.bulletinOverview || bulletin.overview || "",
            bulletinType: bulletin.bulletinType || "",
            status: bulletin.status || "",
            expiryDate: bulletin.expiryDate || "",
          }));

          setFormValues((prev) => {
            const updatedValues = {
              ...prev,
              serviceBulletin: mappedBulletins,
            };
            return updatedValues;
          });

          clearFieldMessage("serviceBulletin");

          if (missingBulletinIds.length > 0) {
            const missingIdsList = missingBulletinIds.join(", ");
            setFieldError(
              "serviceBulletin",
              `The following service bulletin(s) are no longer available: "${missingIdsList}"`
            );

            markSectionAsLoaded("problemDescription");
            markSectionAsLoaded("done");
            return;
          }
        }
      } catch {
        setFieldError(
          "serviceBulletin",
          "Could not validate service bulletins. Please verify the bulletins manually."
        );
        markSectionAsLoaded("problemDescription");
        markSectionAsLoaded("done");
        return;
      }
    };

    const symptomFailureOperations = async () => {
      if (!symptom) {
        markSectionAsLoaded("problemDescription");
        markSectionAsLoaded("done");
        return;
      }

      const hasSymptoms = machineState.context?.formData?.productInformation?.symptoms?.length > 0;

      if (!hasSymptoms) {
        return;
      }

      let availableFailureItems = failureItems;

      if (failureItems.length === 0) {
        const fetchedFailureItems = await handlers.handleSymptomSelect({
          detail: { target: { value: symptom } },
        });

        if (Array.isArray(fetchedFailureItems) && fetchedFailureItems.length > 0) {
          availableFailureItems = fetchedFailureItems;
        }
      }

      if (!failure) {
        markSectionAsLoaded("problemDescription");
        markSectionAsLoaded("done");
        return;
      }

      const isValidFailure = availableFailureItems.some((item) => item.value === failure);
      if (isValidFailure) {
        await handlers.handleFailureSelect({
          detail: { target: { value: failure } },
        });

        markSectionAsLoaded("problemDescription");
        markSectionAsLoaded("done");
        return;
      }

      markSectionAsLoaded("problemDescription");
      markSectionAsLoaded("done");
    };

    const loadDraftData = async () => {
      if (pdDraftLoadInFlightRef.current) {
        pdDraftLoadPendingRerunRef.current = true;
        return;
      }
      pdDraftLoadInFlightRef.current = true;

      try {
        const shouldFetchBulletins =
          bulletinIds &&
          bulletinIds.length > 0 &&
          partNumber &&
          formValues.serviceBulletin?.length === 0;

        setFormValues((prev) => ({
          ...prev,
          subject: subject || "",
          serialNumberForAssociatedPart: serialNumberForAssociatedPart || "",
          failureDescription: failureDescription || "",
          dateReceived: dateReceived || "",
          dateRepaired: dateRepaired || "",
          dateDelivered: dateDelivered || "",
          requestReason: requestReason || "",
          atlasCaseNumber: atlasCaseNumber || "",
          previousAtlasNumber: previousAtlasNumber || "",
          datePreviousRepair: datePreviousRepair || "",
          repairDescription: repairDescription || "",
          reasonForApprovalRequest: reasonForApprovalRequest || "",
          repairedProductPartNumber: repairedProductPartNumber || "",
          repairedProductDescription: repairedProductDescription || "",
          approverName: approverName || "",
          files: attachments || [],
          caseReferenceNumber: Array.isArray(caseReferenceNumber)
            ? caseReferenceNumber
            : caseReferenceNumber
              ? [caseReferenceNumber]
              : [],
          // serviceBulletin: serviceBulletin || [],
        }));

        if (shouldFetchBulletins) {
          await serviceBulletinCheck();
        }

        if (symptom && symptom.trim().length > 0) {
          await symptomFailureOperations();
        } else {
          markSectionAsLoaded("problemDescription");
        }
      } finally {
        pdDraftLoadInFlightRef.current = false;
        if (pdDraftLoadPendingRerunRef.current) {
          pdDraftLoadPendingRerunRef.current = false;
          // Re-run through effect guards with a fresh closure instead of replaying
          // the in-flight closure, which may carry stale symptom/failure snapshots.
          setPdDraftLoadRerunTick((prev) => prev + 1);
        }
      }
    };

    loadDraftData();
  }, [
    isDraft,
    draftData,
    failureItems,
    draftLoadingStatus?.problemDescription,
    machineState?.context?.sectionStatus?.problemDescription?.isDisabled,
    machineState?.context?.sectionStatus?.productInformation?.isValid,
    machineState?.context?.formData?.productInformation?.requestReasons,
    draftLoadingStatus?.productInformation,
    pdDraftLoadRerunTick,
  ]);

  const fieldsBySection = useMemo(() => {
    const grouped = {};
    const visibleFields = fieldsWithHandlers.filter((field) => {
      if (typeof field.showWhen === "boolean") {
        return field.showWhen;
      }
      return field.showWhen === undefined ? true : field.showWhen;
    });

    visibleFields.forEach((field) => {
      const section = field.section || "default";
      if (!grouped[section]) {
        grouped[section] = [];
      }
      grouped[section].push(field);

      if (field.subsection) {
        const subsectionKey = `${section}_${field.subsection}`;
        if (!grouped[subsectionKey]) {
          grouped[subsectionKey] = [];
        }
        grouped[subsectionKey].push(field);
      }
    });

    return grouped;
  }, [fieldsWithHandlers]);

  const {
    rows: issueFieldRows,
    getGridRowClassName: getIssueGridRowClassName,
    getFieldClassName: getIssueFieldClassName,
    columnLayoutStyle: issueColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.issue || [],
    fieldsPerRow: 1,
  });

  const {
    rows: previousRepairFieldRows,
    getGridRowClassName: getPreviousRepairGridRowClassName,
    getFieldClassName: getPreviousRepairFieldClassName,
    columnLayoutStyle: previousRepairColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.previousRepair || [],
    fieldsPerRow: 2,
  });

  const {
    rows: repairFieldRows,
    getGridRowClassName: getRepairGridRowClassName,
    getFieldClassName: getRepairFieldClassName,
    columnLayoutStyle: repairColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.repair || [],
    fieldsPerRow: 3,
  });

  const {
    rows: explanationSubjectFieldRows,
    getGridRowClassName: getExplanationSubjectGridRowClassName,
    getFieldClassName: getExplanationSubjectFieldClassName,
    columnLayoutStyle: explanationSubjectColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.explanation_subject || [],
    fieldsPerRow: 1,
  });

  const {
    rows: explanationDatesFieldRows,
    getGridRowClassName: getExplanationDatesGridRowClassName,
    getFieldClassName: getExplanationDatesFieldClassName,
    columnLayoutStyle: explanationDatesColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.explanation_dates || [],
    fieldsPerRow: isNewDefectiveServicePart ? 2 : 3,
  });

  const {
    rows: explanationOtherFieldRows,
    getGridRowClassName: getExplanationOtherGridRowClassName,
    getFieldClassName: getExplanationOtherFieldClassName,
    columnLayoutStyle: explanationOtherColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.explanation_other || [],
    fieldsPerRow: 2,
  });

  const hasWarrantyExceptionOverride =
    isCaseData &&
    formData?.problemDescription?.warrantyException &&
    SUPPORTED_WARRANTY_EXCEPTIONS.includes(formData?.problemDescription?.warrantyException);

  const isMissingReasonAndExceptionFallback = useMemo(
    () => isCaseDataWithMissingReasonAndException(undefined, formValues, formData),
    [formValues, formData]
  );

  const showRepairSection =
    hasWarrantyExceptionOverride ||
    isMissingReasonAndExceptionFallback ||
    (formValues.requestReason &&
      formValues.requestReason !== REQUEST_REASONS.SHIPPING_DUTIES_TAXES &&
      formValues.requestReason !== REQUEST_REASONS.FIELD_SERVICE);

  const showExplanationSection =
    hasWarrantyExceptionOverride ||
    isMissingReasonAndExceptionFallback ||
    Boolean(formValues.requestReason?.trim());

  const showPreviousRepairSection =
    formValues.requestReason === REQUEST_REASONS.PREVIOUS_REPAIR ||
    (hasWarrantyExceptionOverride &&
      formValues.warrantyException === REQUEST_REASONS.PREVIOUS_REPAIR) ||
    (isMissingReasonAndExceptionFallback && (fieldsBySection.previousRepair?.length ?? 0) > 0);

  // Field validations
  useEffect(() => {
    const fieldConfigs = [
      { id: "subject", value: formValues.subject },
      { id: "failureDescription", value: formValues.failureDescription },
      { id: "repairDescription", value: formValues.repairDescription },
      {
        id: "reasonForApprovalRequest",
        value: formValues.reasonForApprovalRequest,
      },
    ];

    fieldConfigs.forEach(({ id, value }) => {
      const field = problemDescriptionGridFields.find((f) => f.id === id);
      const currentLength = value.trim().length;
      const maxLength = field.maxLength;

      if (currentLength === maxLength) {
        setFieldWarning(id, `Limit of ${maxLength} characters reached`);
      } else {
        setFieldNormal(id, `Limit ${maxLength} characters`);
      }
    });

    const validations = [
      {
        field: "requestReason",
        condition: formValues.requestReason?.trim().length > 0,
      },
      {
        field: "repairedProductPartNumber",
        condition: formValues.repairedProductPartNumber?.trim().length > 0,
      },
      {
        field: "repairedProductDescription",
        condition: formValues.repairedProductDescription?.trim().length > 0,
      },
      {
        field: "serialNumberForAssociatedPart",
        condition: formValues.serialNumberForAssociatedPart?.trim().length > 0,
      },
      {
        field: "atlasCaseNumber",
        condition: formValues.atlasCaseNumber?.trim().length > 0,
      },
      {
        field: "datePreviousRepair",
        condition: formValues.datePreviousRepair?.trim().length > 0,
      },
      { field: "subject", condition: formValues.subject.trim().length > 0 },
      {
        field: "failureDescription",
        condition: formValues.failureDescription?.trim().length > 0,
      },
      {
        field: "repairDescription",
        condition: formValues.repairDescription?.trim().length > 0,
      },
      {
        field: "symptom",
        condition: formValues.symptom?.trim().length > 0,
      },
      {
        field: "failure",
        condition: formValues.failure?.trim().length > 0,
      },
      {
        field: "dateReceived",
        condition: formValues.dateReceived?.trim().length > 0,
      },
      {
        field: "dateRepaired",
        condition: formValues.dateRepaired?.trim().length > 0,
      },
      {
        field: "dateDelivered",
        condition: formValues.dateDelivered?.trim().length > 0,
      },
      {
        field: "reasonForApprovalRequest",
        condition: formValues.reasonForApprovalRequest?.trim().length > 0,
      },
      {
        field: "files",
        condition: formValues.files?.length > 0,
      },
      {
        field: "serviceBulletin",
        condition: formValues.serviceBulletin?.length > 0,
      },
      {
        field: "approverName",
        condition: formValues.approverName?.trim().length > 0,
      },
      {
        field: "caseReferenceNumber",
        condition: formValues.caseReferenceNumber?.length > 0,
      },
    ];
    validations.forEach(({ field, condition }) => {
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

    send({
      type: "UPDATE",
      section: "problemDescription",
      data: formValues,
    });
  }, [formValues, shouldHighlight]);

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName, columnLayoutStyle) => {
    return (
      <div className="problem-description-fields">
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
                customClass: "problem-description-grid",
              })}
              style={columnLayoutStyle}
            >
              {visibleFields.map((field) => (
                <div
                  key={field.id}
                  className={getFieldClassName({
                    fullWidth: field.fullWidth,
                    type: field.type,
                    customClass: "problem-description-field",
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
    <div className="problem-description-container">
      {fieldsBySection.issue && fieldsBySection.issue.length > 0 && (
        <div className="problem-description-section">
          <FormSectionHeader
            number="2"
            name="Problem"
            description={
              savedData?.customProblemDescriptionTitle ?? "Tell us more about your problem"
            }
          />
          <div className="problem-description-card">
            <ModusWcTypography size="2xl" weight="normal">
              {problemDescriptionSections.issue.title}
            </ModusWcTypography>
            {renderFields(
              issueFieldRows,
              getIssueGridRowClassName,
              getIssueFieldClassName,
              issueColumnLayoutStyle
            )}
          </div>
        </div>
      )}

      {fieldsBySection.repair && fieldsBySection.repair.length > 0 && showRepairSection && (
        <div className="problem-description-section">
          <div className="problem-description-card">
            <ModusWcTypography size="2xl" weight="normal">
              {problemDescriptionSections.repair.title}
            </ModusWcTypography>
            {renderFields(
              repairFieldRows,
              getRepairGridRowClassName,
              getRepairFieldClassName,
              repairColumnLayoutStyle
            )}
          </div>
        </div>
      )}

      {fieldsBySection.previousRepair &&
        fieldsBySection.previousRepair.length > 0 &&
        showPreviousRepairSection && (
          <div className="problem-description-section">
            <div className="problem-description-card">
              <ModusWcTypography size="2xl" weight="normal">
                {problemDescriptionSections.previousRepair.title}
              </ModusWcTypography>
              {renderFields(
                previousRepairFieldRows,
                getPreviousRepairGridRowClassName,
                getPreviousRepairFieldClassName,
                previousRepairColumnLayoutStyle
              )}
            </div>
          </div>
        )}

      {((fieldsBySection.explanation_subject && fieldsBySection.explanation_subject.length > 0) ||
        (fieldsBySection.explanation_dates && fieldsBySection.explanation_dates.length > 0) ||
        (fieldsBySection.explanation_other && fieldsBySection.explanation_other.length > 0)) &&
        showExplanationSection && (
          <div className="problem-description-section">
            <div className="problem-description-card">
              <ModusWcTypography size="2xl" weight="normal">
                {problemDescriptionSections.explanation.title}
              </ModusWcTypography>
              {fieldsBySection.explanation_subject &&
                fieldsBySection.explanation_subject.length > 0 &&
                renderFields(
                  explanationSubjectFieldRows,
                  getExplanationSubjectGridRowClassName,
                  getExplanationSubjectFieldClassName,
                  explanationSubjectColumnLayoutStyle
                )}
              {fieldsBySection.explanation_dates &&
                fieldsBySection.explanation_dates.length > 0 &&
                renderFields(
                  explanationDatesFieldRows,
                  getExplanationDatesGridRowClassName,
                  getExplanationDatesFieldClassName,
                  explanationDatesColumnLayoutStyle
                )}
              {fieldsBySection.explanation_other &&
                fieldsBySection.explanation_other.length > 0 &&
                renderFields(
                  explanationOtherFieldRows,
                  getExplanationOtherGridRowClassName,
                  getExplanationOtherFieldClassName,
                  explanationOtherColumnLayoutStyle
                )}
            </div>
          </div>
        )}
    </div>
  );
};

export default ProblemDescription;
