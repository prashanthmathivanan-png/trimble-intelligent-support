import "./RmaProblemDescription.css";
import { useState, useMemo, useEffect } from "react";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { renderField, useFormGrid } from "../../../utils/FormUtils/form-utils";
import { filterVisibleFields, applyMatrixBehaviors } from "../../../utils/FieldUtils/fieldUtils";
import {
  rmaProblemDescriptionGridFields,
  rmaProblemDescriptionSections,
} from "./data/RmaProblemDescriptionGridFields";
import { rmaProblemDescriptionConditionMatrix } from "./conditions/RmaProblemDescriptionConditions";
import {
  useRmaProblemDescriptionForm,
  getDefaultQuantity,
  validatePersistedServiceBulletin,
} from "./utils/RmaProblemDescriptionUtils";
import useFieldValidationState from "../../../hooks/ValidationHook/useFieldValidationState";
import { useClearHiddenFieldValues } from "../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues";
import FormSectionHeader from "../../common/FormSectionHeader/FormSectionHeader";
import { useNotifications } from "../../../providers/useNotifications";
import { REQUEST_REASONS } from "../../../enums/requestReasons";

const getPersistedServiceBulletinId = (serviceBulletins = []) => {
  const bulletin = serviceBulletins[0];
  return bulletin?.serviceBulletinNumber || bulletin?.id || "";
};

const buildInitialFormValues = (savedData = {}, rmaProductInformation = {}, isCaseData = false) => {
  const caseReferenceNumber = Array.isArray(savedData?.caseReferenceNumber)
    ? savedData.caseReferenceNumber
    : savedData?.caseReferenceNumber
      ? [savedData.caseReferenceNumber]
      : [];

  return {
    requestReason: "",
    serialNumberForAssociatedPart: "",
    serviceBulletins: [],
    bulletinDescription: "",
    subject: "",
    failureDescription: "",
    symptom: "",
    failure: "",
    stepsTakenToVerifyFailure: "",
    reasonForApprovalRequest: "",
    approverName: "",
    files: [],
    ...savedData,
    caseReferenceNumber,
    quantity: getDefaultQuantity(rmaProductInformation, savedData.quantity),
    isCaseData,
  };
};

const RmaProblemDescription = ({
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
  const savedData = machineState?.context?.formData?.rmaProblem || {};
  const { addToast } = useNotifications();

  const isCaseData = Boolean(machineState?.context?.formData?.isCaseData);

  const [formValues, setFormValues] = useState(() =>
    buildInitialFormValues(
      savedData,
      machineState?.context?.formData?.rmaProductInformation,
      isCaseData
    )
  );
  const [requestReasonItems, setRequestReasonItems] = useState(() => {
    const resolved = machineState?.context?.formData?.rmaProductInformation?.resolvedRequestReasons;
    if (resolved && resolved.length > 0) return resolved;
    if (savedData.requestReason) return [savedData.requestReason];
    return [];
  });
  const [symptomItems, setSymptomItems] = useState(
    savedData.symptom ? [{ label: savedData.symptom, value: savedData.symptom }] : []
  );
  const [failureItems, setFailureItems] = useState(
    savedData.failure ? [{ label: savedData.failure, value: savedData.failure }] : []
  );
  const [loadingStates, setLoadingStates] = useState({ failure: false });

  const gridFields = externalGridFields || rmaProblemDescriptionGridFields;
  const conditionMatrix = externalConditionMatrix || rmaProblemDescriptionConditionMatrix;

  const fieldsWithBehaviors = useMemo(
    () =>
      applyMatrixBehaviors(
        gridFields,
        formValues,
        machineState?.context?.formData || {},
        conditionMatrix
      ),
    [gridFields, formValues, machineState?.context?.formData, conditionMatrix]
  );

  useClearHiddenFieldValues(fieldsWithBehaviors, setFormValues);

  const validationHelpers = useFieldValidationState({
    fields: fieldsWithBehaviors,
    section: "rmaProblem",
    send,
    formValues,
    additionalData: { requestReasonItems, symptomItems, failureItems },
  });

  const {
    fieldMessages,
    setFieldValid,
    setFieldInvalid,
    setFieldMessage,
    setFieldError,
    setFieldInfo,
    requiredFieldIds,
  } = validationHelpers;

  const componentState = {
    formValues,
    requestReasonItems,
    symptomItems,
    failureItems,
    loadingStates,
  };
  const stateSetters = { setFormValues, setFailureItems, setLoadingStates };

  const { fields: fieldsWithHandlers, handlers } = useRmaProblemDescriptionForm(
    componentState,
    stateSetters,
    machineState,
    send,
    fieldsWithBehaviors,
    validationHelpers
  );

  const resolvedCaseType = machineState?.context?.formData?.rmaProductInformation?.resolvedCaseType;
  const doaReconciled =
    machineState?.context?.formData?.rmaProductInformation?.doaReconciled === true;
  const resolvedRequestReasons =
    machineState?.context?.formData?.rmaProductInformation?.resolvedRequestReasons;

  useEffect(() => {
    if (!doaReconciled || !resolvedCaseType) return;
    setFormValues((prev) => ({ ...prev }));
  }, [resolvedCaseType, doaReconciled, resolvedRequestReasons]);

  // Re-run validation when rmaCaseType re-enables this section without wiping values.
  useEffect(() => {
    if (isDisabled) return;
    setFormValues((prev) => ({ ...prev }));
  }, [isDisabled]);

  // Keep requestReasonItems in sync with the DOA resolver's output on the RmaCaseType step.
  // Always sync — including when the resolved list transitions to empty — so stale options
  // from a previous resolution do not remain in the dropdown.
  useEffect(() => {
    const resolved = machineState?.context?.formData?.rmaProductInformation?.resolvedRequestReasons;
    if (Array.isArray(resolved)) {
      setRequestReasonItems(resolved);
    }
  }, [machineState?.context?.formData?.rmaProductInformation?.resolvedRequestReasons]);

  // Sync external requestReason clear (from RmaCaseType DOA resolution) into local form state.
  useEffect(() => {
    const machineRequestReason = machineState?.context?.formData?.rmaProblem?.requestReason;
    if (machineRequestReason === "" && formValues.requestReason !== "") {
      setFormValues((prev) => {
        const orphanedAttachments = (prev.files || [])
          .filter((item) => item && typeof item === "object" && "attachmentId" in item)
          .map((a) => a.attachmentId);

        return {
          ...prev,
          requestReason: "",
          subject: "",
          failureDescription: "",
          symptom: "",
          failure: "",
          quantity: "",
          bulletinDescription: "",
          serviceBulletins: [],
          reasonForApprovalRequest: "",
          stepsTakenToVerifyFailure: "",
          caseReferenceNumber: [],
          files: [],
          deletedAttachmentIds: [...(prev.deletedAttachmentIds || []), ...orphanedAttachments],
        };
      });
    }
  }, [machineState?.context?.formData?.rmaProblem?.requestReason]);

  useEffect(() => {
    const isSectionDisabled = machineState.context?.sectionStatus?.rmaProblem?.isDisabled;
    if (isSectionDisabled) return;

    const symptoms = machineState.context?.formData?.rmaProductInformation?.symptoms || [];
    const options = ["", ...symptoms].map((symptom) => ({
      label: symptom,
      value: symptom,
      visibleInMenu: true,
    }));
    setSymptomItems(options);
  }, [
    machineState.context?.sectionStatus?.rmaProblem?.isDisabled,
    machineState.context?.formData?.rmaProductInformation?.symptoms,
  ]);

  // note : removed clearing of form values when the section is disabled because it was causing the form to reset on DOA flip

  // Draft reopen: wait for RmaCaseType to finish re-resolving eligibility so
  // rmaProductInformation.resolvedRequestReasons reflects the product's current state, then
  // hydrate the saved fields and drop a stale requestReason that's no longer offered.
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.rmaProblem ||
      !draftLoadingStatus?.rmaProductInformation ||
      !draftLoadingStatus?.rmaCaseType
    ) {
      return;
    }

    const {
      requestReason,
      serialNumberForAssociatedPart,
      subject,
      failureDescription,
      symptom,
      failure,
      quantity,
      stepsTakenToVerifyFailure,
      reasonForApprovalRequest,
      approverName,
      serviceBulletins,
      caseReferenceNumber,
      files,
    } = draftData;

    const partNumber = machineState?.context?.formData?.rmaProductInformation?.partNumber;
    const serialNumber = machineState?.context?.formData?.rmaProductInformation?.serialNumber;
    const persistedBulletinId = getPersistedServiceBulletinId(serviceBulletins);

    const resolvedRequestReasons =
      machineState?.context?.formData?.rmaProductInformation?.resolvedRequestReasons || [];
    const doaReconciled =
      machineState?.context?.formData?.rmaProductInformation?.doaReconciled === true;
    const requestReasonIsStale =
      requestReason &&
      doaReconciled &&
      resolvedRequestReasons.length > 0 &&
      !resolvedRequestReasons.includes(requestReason);

    if (requestReasonIsStale) {
      addToast(
        "info",
        "Your previously selected request reason is no longer available for this product's current eligibility. Please choose a new reason."
      );
    }

    const shouldFetchServiceBulletin =
      !requestReasonIsStale &&
      requestReason === REQUEST_REASONS.SERVICE_BULLETIN &&
      Boolean(persistedBulletinId) &&
      Boolean(partNumber);

    const loadDraftData = async () => {
      if (
        requestReason &&
        !requestReasonIsStale &&
        !resolvedRequestReasons.includes(requestReason)
      ) {
        setRequestReasonItems((prev) => {
          const base = resolvedRequestReasons.length > 0 ? resolvedRequestReasons : prev;
          return base.includes(requestReason) ? base : [...base, requestReason];
        });
      }

      setFormValues((prev) => ({
        ...prev,
        requestReason: requestReasonIsStale ? "" : requestReason || "",
        serialNumberForAssociatedPart: serialNumberForAssociatedPart || "",
        subject: subject || "",
        failureDescription: failureDescription || "",
        quantity: getDefaultQuantity(
          machineState?.context?.formData?.rmaProductInformation,
          quantity
        ),
        stepsTakenToVerifyFailure: stepsTakenToVerifyFailure || "",
        reasonForApprovalRequest: reasonForApprovalRequest || "",
        approverName: approverName || "",
        bulletinDescription: "",
        serviceBulletins: shouldFetchServiceBulletin ? [] : serviceBulletins || [],
        caseReferenceNumber: Array.isArray(caseReferenceNumber)
          ? caseReferenceNumber
          : caseReferenceNumber
            ? [caseReferenceNumber]
            : [],
        files: files || [],
      }));

      if (shouldFetchServiceBulletin) {
        await validatePersistedServiceBulletin({
          partNumber,
          serialNumber,
          persistedBulletinId,
          setFormValues,
          setFieldInfo,
          setFieldError,
          setFieldMessage,
          setFieldValid,
        });
      }

      const hasSymptoms =
        machineState.context?.formData?.rmaProductInformation?.symptoms?.length > 0;
      if (!symptom || !hasSymptoms) {
        markSectionAsLoaded("rmaProblem");
        return;
      }

      await handlers.handleSymptomSelect({ detail: { target: { value: symptom } } });

      if (!failure) {
        markSectionAsLoaded("rmaProblem");
        return;
      }

      handlers.handleFailureSelect({ detail: { target: { value: failure } } });
      markSectionAsLoaded("rmaProblem");
    };

    loadDraftData();
  }, [isDraft, draftLoadingStatus?.rmaProductInformation, draftLoadingStatus?.rmaCaseType]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const validations = [
      { field: "requestReason", condition: formValues.requestReason?.trim().length > 0 },
      { field: "subject", condition: formValues.subject?.trim().length > 0 },
      { field: "failureDescription", condition: formValues.failureDescription?.trim().length > 0 },
      { field: "symptom", condition: formValues.symptom?.trim().length > 0 },
      { field: "failure", condition: formValues.failure?.trim().length > 0 },
      {
        field: "quantity",
        condition: (() => {
          const parsed = parseFloat(formValues.quantity);
          return Number.isFinite(parsed) && parsed > 0;
        })(),
      },
      {
        field: "stepsTakenToVerifyFailure",
        condition: formValues.stepsTakenToVerifyFailure?.trim().length > 0,
      },
      { field: "serviceBulletins", condition: formValues.serviceBulletins?.length > 0 },
      {
        field: "reasonForApprovalRequest",
        condition: formValues.reasonForApprovalRequest?.trim().length > 0,
      },
      { field: "caseReferenceNumber", condition: formValues.caseReferenceNumber?.length > 0 },
      { field: "files", condition: formValues.files?.length > 0 },
      {
        field: "serialNumberForAssociatedPart",
        condition: formValues.serialNumberForAssociatedPart?.trim().length > 0,
      },
    ];

    validations.forEach(({ field, condition }) => {
      if (condition) {
        setFieldMessage(field, "", null);
        setFieldValid(field);
        return;
      }

      const existing = fieldMessages[field];
      const hasSpecificError = existing?.type === "error" && Boolean(existing?.text);

      if (!hasSpecificError) {
        if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
          setFieldMessage(field, "", "error");
        } else {
          setFieldMessage(field, "", null);
        }
      }

      setFieldInvalid(field);
    });

    if (machineState.context?.sectionStatus?.rmaProblem?.isDisabled) return;

    send({ type: "UPDATE", section: "rmaProblem", data: formValues });
  }, [formValues, shouldHighlight]); // eslint-disable-line react-hooks/exhaustive-deps

  const fieldsBySection = useMemo(() => {
    return filterVisibleFields(fieldsWithHandlers).reduce((grouped, field) => {
      const section = field.section || "problem";
      if (!grouped[section]) {
        grouped[section] = [];
      }
      grouped[section].push(field);
      return grouped;
    }, {});
  }, [fieldsWithHandlers]);

  const {
    rows: requestReasonFieldRows,
    getGridRowClassName: getRequestReasonGridRowClassName,
    getFieldClassName: getRequestReasonFieldClassName,
    columnLayoutStyle: requestReasonColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.requestReason || [],
    fieldsPerRow: 1,
  });

  const {
    rows: problemFieldRows,
    getGridRowClassName: getProblemGridRowClassName,
    getFieldClassName: getProblemFieldClassName,
    columnLayoutStyle: problemColumnLayoutStyle,
  } = useFormGrid({
    fields: fieldsBySection.problem || [],
    fieldsPerRow: 2,
  });

  const hasRequestReason = Boolean(formValues.requestReason?.trim());
  const showProblemSection =
    (hasRequestReason || isCaseData) && (fieldsBySection.problem || []).length > 0;

  const renderFields = (fieldRows, getGridRowClassName, getFieldClassName, columnLayoutStyle) => (
    <div className="rma-problem-description-fields">
      {fieldRows.map((row, rowIndex) => {
        const visibleFields = filterVisibleFields(row.fields);
        if (visibleFields.length === 0) return null;

        return (
          <div
            key={`row-${rowIndex}`}
            className={getGridRowClassName({
              extraGap: row.extraGap,
              customClass: "rma-problem-description-grid",
            })}
            style={columnLayoutStyle}
          >
            {visibleFields.map((field) => (
              <div
                key={field.id}
                className={getFieldClassName({
                  fullWidth: field.fullWidth,
                  type: field.type,
                  customClass: "rma-problem-description-field",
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

  return (
    <div className="rma-problem-description-container" data-testid="rma-problem-description">
      <div className="rma-problem-description-section">
        <FormSectionHeader
          number="3"
          name="Problem"
          description="Tell us more about the problem with your product"
        />
        <div className="rma-problem-description-card">
          <ModusWcTypography size="2xl" weight="normal">
            {rmaProblemDescriptionSections.requestReason.title}
          </ModusWcTypography>
          {renderFields(
            requestReasonFieldRows,
            getRequestReasonGridRowClassName,
            getRequestReasonFieldClassName,
            requestReasonColumnLayoutStyle
          )}
        </div>
      </div>
      {showProblemSection && (
        <div className="rma-problem-description-section">
          <div className="rma-problem-description-card">
            <ModusWcTypography size="2xl" weight="normal">
              {rmaProblemDescriptionSections.problem.title}
            </ModusWcTypography>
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

export default RmaProblemDescription;
