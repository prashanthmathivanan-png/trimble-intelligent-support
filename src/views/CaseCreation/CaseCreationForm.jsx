import { useState, useEffect, useRef, useMemo } from "react";
import { useMachine } from "@xstate/react";
import Navbar from "../../components/common/Navbar/Navbar";
import HorizontalStepper from "../../components/common/HorizontalStepper/HorizontalStepper";
import StepNavigation from "../../components/common/StepNavigation/StepNavigation";
import {
  getSectionComponents,
  getRmaProblemComponent,
  getRmaProblemSectionKey,
} from "../../enums/sectionComponents";
import DistributionPartnerPanel from "../../components/ticketsegments/Requestor/components/DistributionPartnerPanel/DistributionPartnerPanel";
import ContactPanel from "../../components/ticketsegments/Requestor/components/ContactPanel/ContactPanel";
import PartsPanel from "../../components/ticketsegments/Expenses/components/PartsPanel/PartsPanel";
import ServicePartsPanel from "../../components/servicepartsticketsegments/ServicePartsSupportProblem/components/ServicePartsPanel/ServicePartsPanel";
import CaseReferencePanel from "../../components/ticketsegments/ProblemDescription/components/CaseReferencePanel/CaseReferencePanel";
import ServiceBulletinsPanel from "../../components/ticketsegments/ProblemDescription/components/ServiceBulletinsPanel/ServiceBulletinsPanel";
import ReturnAddressPanel from "../../components/rmasegments/RmaRequestor/components/ReturnAddressPanel/ReturnAddressPanel";
import SimpleSubmissionOverlay from "../../components/common/SimpleSubmissionOverlay/SimpleSubmissionOverlay";
import { createCaseFormMachine } from "../../machines/caseFormMachineFactory";
import ConfirmationModal from "../../components/common/ConfirmationModal/ConfirmationModal";
import ErrorModal from "../../components/common/ErrorModal/ErrorModal";
import { useDraftHandler } from "./hooks/useDraftHandler";
import { useDraftLoader } from "./hooks/useDraftLoader";
import { CasesService } from "../../services/CaseManagementServices/casesService";
import { useNotifications } from "../../providers/useNotifications";
import "./CaseCreationForm.css";
import { ModusWcIcon, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  CASE_TYPE_CONFIG,
  CASE_TYPES,
  getCaseTypeConfig,
  getCaseUiText,
  getResolvedRmaCaseType,
  resolveCaseTypeConfig,
  isRmaCaseType,
  isRmaNonDefectiveCaseType,
} from "../../enums/caseTypes";
import { getDraftErrorMessage } from "../../hooks/DraftHandler/draftErrorMessage";
import ProductNamePanel from "../../components/supportticketsegments/Problem/components/ProductNamePanel/ProductNamePanel";

const DEFAULT_SECTION_LABELS = {
  productInformation: "Basic Information",
  rmaProductInformation: "Basic Information",
  problemDescription: "Problem",
  requestor: "Contact",
  expenses: "Expense",
  basicInformation: "Basic Information",
  problem: "Problem",
  contact: "Contact",
  serviceProblem: "Problem",
  serviceContact: "Contact",
  repairProductInfo: "Basic Information",
  repairProblem: "Problem",
  rmaCaseType: "Request type",
  rmaProblem: "Problem",
  rmaRequestor: "Contact",
};

const DEFAULT_DISABLED_MESSAGES = {
  problemDescription: "* Complete your product information to proceed",
  requestor: "* Complete your problem description to proceed",
  expenses: "* Complete your contact details to start adding expenses",
  problem: "* Complete your basic information to proceed",
  contact: "* Complete your problem details to proceed",
  serviceContact: "* Complete the problem details to proceed",
  repairProblem: "* Complete your product information to proceed",
  servicePartsSupportProblem: "* Complete your contact details to proceed",
  rmaCaseType: "* Complete your product information to proceed",
  rmaProblem: "* Complete the request type details to proceed",
  rmaRequestor: "* Complete your problem description to proceed",
};

const getCaseTypeFromRoute = (pathname) =>
  Object.keys(CASE_TYPE_CONFIG).find((type) => CASE_TYPE_CONFIG[type]?.route === pathname);

const getCaseTypeKeyByConfig = (config) => {
  if (!config?.key) return "";
  return Object.entries(CASE_TYPE_CONFIG).find(([, value]) => value?.key === config.key)?.[0] || "";
};

const METADATA_ONLY_KEYS = new Set([
  "isCaseData",
  "deletedAttachmentIds",
  "partNumberOptions",
  "requestReasons",
  "symptoms",
  "failures",
]);

const hasMeaningfulValue = (value) => {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value) && value !== 0;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.some((item) => hasMeaningfulValue(item));
  if (typeof value === "object") {
    return Object.entries(value).some(
      ([key, nestedValue]) => !METADATA_ONLY_KEYS.has(key) && hasMeaningfulValue(nestedValue)
    );
  }
  return false;
};

const CaseCreationForm = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const draftId = location.state?.draftId;
  const prefetchedDraftResponse = location.state?.prefetchedDraftResponse || null;
  const routeCaseType = getCaseTypeFromRoute(location.pathname);
  const stateCaseType = location.state?.caseType;
  const stateRecordType = location.state?.recordType;
  const stateCaseTypeConfig = getCaseTypeConfig(stateCaseType);
  const routeCaseTypeConfig = getCaseTypeConfig(routeCaseType);
  const resolvedByRecordType = stateRecordType
    ? resolveCaseTypeConfig(
        stateCaseTypeConfig?.apiValue ||
          stateCaseType ||
          routeCaseTypeConfig?.apiValue ||
          routeCaseType,
        stateRecordType
      )
    : null;
  const resolvedCaseTypeByRecordType = getCaseTypeKeyByConfig(resolvedByRecordType);
  const caseType =
    resolvedCaseTypeByRecordType ||
    stateCaseType ||
    routeCaseType ||
    CASE_TYPES.DEALER_WARRANTY_CLAIM;
  const config = getCaseTypeConfig(caseType);
  const uiText = getCaseUiText(caseType) || {};
  const sectionLabels = uiText.sectionLabels || DEFAULT_SECTION_LABELS;
  const sectionDisabledMessages = uiText.disabledMessages || DEFAULT_DISABLED_MESSAGES;
  const sections = config?.sections || [];
  const sectionComponentKey = isRmaCaseType(caseType) ? config?.filterKey : config?.key;
  const SECTION_COMPONENTS = getSectionComponents(sectionComponentKey);
  const { addToast } = useNotifications();

  const machine = useMemo(() => createCaseFormMachine(sections, "caseCreation"), [sections]);
  const [state, send] = useMachine(machine);

  const sectionStatus = state?.context?.sectionStatus || {};
  const activeModal = state?.context?.ui?.activeModal || null;
  const activeRmaCaseType = getResolvedRmaCaseType(state?.context?.formData, caseType);
  const hideDoaExpiryModal = isRmaNonDefectiveCaseType(activeRmaCaseType);

  const [showOverlay, setShowOverlay] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [submissionType, setSubmissionType] = useState("draft");

  const [highlightedSectionInformation, setHighlightedSectionInformation] = useState(() => {
    const result = {};
    sections.forEach((s) => {
      result[s] = false;
    });
    return result;
  });
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [showSaveProgressModal, setShowSaveProgressModal] = useState(false);
  const [showDoaExpiryModal, setShowDoaExpiryModal] = useState(false);
  const [doaExpiryResult, setDoaExpiryResult] = useState(null);

  const layoutRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const sectionRefs = useRef({});

  const [stepperScrollProgress, setStepperScrollProgress] = useState(() => {
    const result = {};
    sections.forEach((s) => {
      result[s] = 0;
    });
    return result;
  });
  const [sectionScrolledPast, setSectionScrolledPast] = useState(() => {
    const result = {};
    sections.forEach((s) => {
      result[s] = false;
    });
    return result;
  });

  const { saveDraft, deleteDraft } = useDraftHandler(
    state?.context?.formData || {},
    draftId,
    caseType
  );
  const { loadDraft, isLoadingDraft } = useDraftLoader();
  const [draftData, setDraftData] = useState(null);

  const [draftLoadingStatus, setDraftLoadingStatus] = useState(() => {
    const result = { done: false };
    sections.forEach((s) => {
      result[s] = false;
    });
    return result;
  });

  const loadingMessages = uiText.loadingMessages || {
    draft: "Saving draft",
    deletingDraft: "Deleting draft",
    case: "Uploading to Salesforce",
  };

  const successMessages = uiText.successMessages || {
    draft: "Draft saved successfully. You can continue editing the draft later.",
    deletingDraft: "Draft deleted successfully",
    case: (() => {
      if (caseType === CASE_TYPES.ADMINISTRATIVE_ASSISTANCE) {
        return "Your service support ticket is submitted. We will provide your case number shortly";
      }
      if (isRmaCaseType(caseType)) {
        return "Your RMA request is submitted. We will provide your case number shortly";
      }
      return "Your warranty claim is submitted. We will provide your case number shortly";
    })(),
  };

  const markSectionAsLoaded = (section) => {
    setDraftLoadingStatus((prev) => ({
      ...prev,
      [section]: true,
    }));
  };

  useEffect(() => {
    if (!draftId || draftLoadingStatus.done) return;
    const loadDraftData = async () => {
      send({
        type: "SET_DRAFT_ID",
        draftId: draftId,
      });
      const result = await loadDraft(draftId, {
        caseType: config?.apiValue || caseType,
        recordType: config?.recordType,
        prefetchedDraftResponse,
      });
      if (result.success) {
        setDraftData(result.data);
        // Pre-seed the serial number into the first (product-info) section so its
        // draft-loading effect can start the lookup. The key differs by flow
        // (warranty `productInformation` vs RMA `rmaProductInformation`).
        const firstSection = sections[0];
        const firstSectionData = result?.data?.[firstSection];
        if (firstSectionData?.serialNumber) {
          send({
            type: "UPDATE",
            section: firstSection,
            data: {
              serialNumber: firstSectionData.serialNumber,
            },
          });
        }
        const resetStatus = { done: false };
        sections.forEach((s) => {
          resetStatus[s] = false;
        });
        setDraftLoadingStatus(resetStatus);
      } else {
        // If loading fails, mark as done to prevent infinite loading state
        setDraftLoadingStatus((prev) => ({
          ...prev,
          done: true,
        }));
      }
    };

    loadDraftData().catch(() => {
      // If error occurs, mark as done to prevent infinite loading state
      setDraftLoadingStatus((prev) => ({
        ...prev,
        done: true,
      }));
    });
  }, [draftId]);

  // Register scroll listener on the main content container once on mount.
  // Recalculates per-section scroll progress and "scrolled past" state on each scroll.
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    let rafId = null;

    const shallowEqualSectionState = (prev, next) =>
      sections.every((sectionId) => prev[sectionId] === next[sectionId]);

    const handleScroll = () => {
      if (rafId !== null) return;

      rafId = window.requestAnimationFrame(() => {
        const containerRect = container.getBoundingClientRect();
        const newProgress = {};
        const newScrolledPast = {};

        sections.forEach((sectionId) => {
          const el = sectionRefs.current[sectionId];
          if (!el) {
            newProgress[sectionId] = 0;
            newScrolledPast[sectionId] = false;
            return;
          }

          const rect = el.getBoundingClientRect();
          const relTop = rect.top - containerRect.top;
          const relBottom = rect.bottom - containerRect.top;
          const sectionHeight = rect.height;
          const containerHeight = containerRect.height;

          // Fill 0→100 as the section bottom travels from the container bottom
          // up to meet the container bottom (i.e. you've scrolled far enough to
          // see the end of the section).  Stays at 100 once fully past.
          const rawProgress =
            sectionHeight > 0 ? ((containerHeight - relTop) / sectionHeight) * 100 : 0;
          const clampedProgress = Number.isFinite(rawProgress)
            ? Math.max(0, Math.min(100, rawProgress))
            : 0;

          // Rounding prevents tiny layout jitters from causing endless state churn.
          newProgress[sectionId] = Math.round(clampedProgress);

          // "Scrolled past" aligns with the bar reaching 100%:
          // the section bottom has reached (or passed) the container bottom.
          newScrolledPast[sectionId] = relBottom <= containerHeight;
        });

        setStepperScrollProgress((prev) =>
          shallowEqualSectionState(prev, newProgress) ? prev : newProgress
        );
        setSectionScrolledPast((prev) =>
          shallowEqualSectionState(prev, newScrolledPast) ? prev : newScrolledPast
        );

        rafId = null;
      });
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      container.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Forward wheel from side whitespace to the main form scroll container.
  useEffect(() => {
    const layout = layoutRef.current;
    if (!layout) return;

    const handleWheel = (event) => {
      const container = scrollContainerRef.current;
      if (!container) return;

      // Don't interfere with browser zoom (Ctrl/Cmd + wheel).
      if (event.ctrlKey || event.metaKey) return;

      // Let the form area scroll natively to avoid double-speed scrolling.
      if (container.contains(event.target)) return;

      // In split view the modal panel scrolls independently; don't hijack it.
      if (event.target.closest?.(".case-creation-modal-panel")) return;

      // Only prevent default if we actually applied a scroll (not at boundaries).
      const maxScrollTop = container.scrollHeight - container.clientHeight;
      const nextScrollTop = Math.max(0, Math.min(maxScrollTop, container.scrollTop + event.deltaY));

      if (nextScrollTop !== container.scrollTop) {
        container.scrollTop = nextScrollTop;
        event.preventDefault();
      }
    };

    layout.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      layout.removeEventListener("wheel", handleWheel);
    };
  }, []);

  useEffect(() => {
    setHighlightedSectionInformation((prev) => {
      const next = { ...prev };
      let changed = false;

      sections.forEach((sectionId, idx) => {
        const nextSectionId = sections[idx + 1];
        const status = sectionStatus[sectionId];
        if (
          sectionScrolledPast[idx !== 0 ? nextSectionId : sectionId] &&
          status &&
          !status.isValid &&
          !status.isDisabled &&
          !prev[sectionId]
        ) {
          next[sectionId] = true;
          changed = true;
        }
      });

      return changed ? next : prev;
    });
  }, [sectionScrolledPast, sectionStatus, sections]);

  useEffect(() => {
    setHighlightedSectionInformation((prev) => {
      let changed = false;
      const next = { ...prev };
      for (let i = 0; i < sections.length; i++) {
        const sectionId = sections[i];
        const prevSectionId = sections[i - 1];
        const isHighlighted = !!prev[sectionId];

        const sectionValid = !!sectionStatus[sectionId]?.isValid;
        const prevSectionInvalid =
          i > 0 && sectionStatus[prevSectionId] && !sectionStatus[prevSectionId].isValid;

        if ((sectionValid || prevSectionInvalid) && isHighlighted) {
          next[sectionId] = false;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [sectionStatus, sections]);

  const isSectionCompleted = (sectionId) => {
    const isValidated = Boolean(sectionStatus[sectionId]?.isValid);
    const sectionData = state?.context?.formData?.[sectionId];
    const hasSectionValues = hasMeaningfulValue(sectionData || {});
    return isValidated && hasSectionValues;
  };

  const getStepperData = (sectionId) => {
    const isValid = isSectionCompleted(sectionId);
    const isHighlighted = highlightedSectionInformation[sectionId];
    const progress = stepperScrollProgress[sectionId] ?? 0;

    if (isValid) return { scrollProgress: 100, status: "valid" };
    if (isHighlighted) return { scrollProgress: 100, status: "error" };
    return { scrollProgress: progress, status: "default" };
  };

  const steps = sections.map((sectionId) => ({
    id: sectionId,
    label: sectionLabels[sectionId] || sectionId,
    ...getStepperData(sectionId),
  }));

  const allSectionsValid = sections.every((s) => isSectionCompleted(s));
  const hasAnyFormInput = hasMeaningfulValue(state?.context?.formData || {});

  const handleSubmit = async () => {
    setSubmissionType("case");
    setShowOverlay(true);
    setIsSubmitting(true);
    setSubmissionSuccess(false);

    const caseLabel = config?.label || "Request";
    let draftResult;

    try {
      draftResult = await saveDraft();
      if (!draftResult) throw new Error("Failed to save draft");
    } catch (err) {
      setShowOverlay(false);
      setIsSubmitting(false);
      addToast(
        "error",
        getDraftErrorMessage(err, `Failed to save ${caseLabel} draft. Please try again.`)
      );
      return;
    }

    try {
      const submissionDraftId = draftResult?.data?.draftId || draftId;
      const accountId =
        state?.context?.formData?.contact?.distributionPartnerAccountId ||
        state?.context?.formData?.requestor?.distributionPartnerAccountId ||
        state?.context?.formData?.rmaRequestor?.distributionPartnerAccountId ||
        state?.context?.formData?.serviceContact?.distributionPartnerAccountId;

      if (!submissionDraftId) {
        throw new Error("Draft ID is required for submission");
      }

      if (!accountId) {
        throw new Error(
          "Distribution Partner is required. Please select a Distribution Partner in the Contact section before submitting."
        );
      }

      await CasesService.submitDraft({
        draftId: submissionDraftId,
        accountId: accountId,
      });

      send({
        section: sections[sections.length - 1],
        type: "SUBMIT",
      });

      setIsSubmitting(false);
      setSubmissionSuccess(true);
    } catch {
      setShowOverlay(false);
      setIsSubmitting(false);

      navigate("/home", {
        state: {
          messageAlert: {
            type: "error",
            message:
              uiText.submitFailureAfterDraftSave ||
              `Failed to submit ${caseLabel} ticket, but your draft was saved successfully.`,
          },
        },
      });
    }
  };

  const handleSubmissionComplete = () => {
    // Called when success animation completes
    setShowOverlay(false);
    setSubmissionSuccess(false);
    setIsSubmitting(false);

    navigate("/home");
  };

  const handleSaveDraft = async () => {
    setSubmissionType("draft");
    setShowOverlay(true);
    setIsSubmitting(true);

    try {
      const result = await saveDraft();
      if (result) {
        send({ type: "TERMINATE" });
        if (result.successfullyDeletedIds.length > 0) {
          sections.forEach((sectionId) => {
            if (state?.context?.formData?.[sectionId]?.deletedAttachmentIds?.length > 0) {
              send({
                type: "UPDATE",
                section: sectionId,
                data: {
                  ...state?.context?.formData?.[sectionId],
                  deletedAttachmentIds: [],
                },
              });
            }
          });
        }
        setShowOverlay(false);
        setIsSubmitting(false);
        navigate("/home", {
          state: {
            messageAlert: {
              type: "success",
              message: uiText.draftCreatedToast || "Your draft was created successfully",
            },
          },
        });
      }
    } catch (err) {
      setShowOverlay(false);
      setIsSubmitting(false);
      addToast(
        "error",
        getDraftErrorMessage(
          err,
          uiText.draftSaveError || "Failed to save draft. Please try again."
        )
      );
    }
  };

  const handleDeleteDraft = async () => {
    setSubmissionType("deletingDraft");
    setShowOverlay(true);
    setIsSubmitting(true);
    setShowDeleteConfirmation(false);

    try {
      const result = await deleteDraft();
      if (result) {
        send({ type: "TERMINATE" });
        setShowOverlay(false);
        setIsSubmitting(false);
        navigate("/home", {
          state: {
            messageAlert: {
              type: "info",
              message: uiText.draftDeletedToast || "Your draft was deleted successfully",
            },
          },
        });
      }
    } catch (err) {
      send({ type: "TERMINATE" });
      setShowOverlay(false);
      setIsSubmitting(false);
      addToast(
        "error",
        getDraftErrorMessage(
          err,
          uiText.draftDeleteError || "Failed to delete draft. Please try again."
        )
      );
    }
  };

  const handleDeleteDraftClick = () => {
    setShowDeleteConfirmation(true);
  };

  const handleCloseDeleteConfirmation = () => {
    setShowDeleteConfirmation(false);
  };

  const handleCancel = () => {
    navigate("/home");
  };

  const handleDoaReplacementExpired = (result) => {
    setDoaExpiryResult(result);
    setShowDoaExpiryModal(true);
  };

  const handleDoaExpiryConfirm = () => {
    const currentFormData = state?.context?.formData || {};
    const resolvedRequestReasons = doaExpiryResult?.resolvedRequestReasons || [];
    const rmaProblemUpdates = { quantity: "" };
    const currentReason = currentFormData.rmaProblem?.requestReason;

    if (currentReason && !resolvedRequestReasons.includes(currentReason)) {
      rmaProblemUpdates.requestReason = "";
    }

    const productInformationUpdate = {
      resolvedCaseType: CASE_TYPES.RMA_REPAIR,
      resolvedRequestReasons,
      doaReconciled: true,
    };
    const rmaCaseTypeUpdate = {
      resolvedCaseType: CASE_TYPES.RMA_REPAIR,
      doaFlipped: false,
    };

    send({ type: "UPDATE", section: "rmaProductInformation", data: productInformationUpdate });
    send({ type: "UPDATE", section: "rmaCaseType", data: rmaCaseTypeUpdate });
    send({
      type: "UPDATE",
      section: "rmaProblem",
      data: {
        ...currentFormData.rmaProblem,
        ...rmaProblemUpdates,
      },
    });

    setShowDoaExpiryModal(false);
    setDoaExpiryResult(null);
  };

  const handleTroubleSubmittingClick = () => {
    if (!hasAnyFormInput) {
      navigate("/service-admin-support", {
        state: { caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE },
      });
      return;
    }
    setShowSaveProgressModal(true);
  };

  const handleProceedWithoutSaving = () => {
    setShowSaveProgressModal(false);
    navigate("/service-admin-support", {
      state: { caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE },
    });
  };

  const handleSaveAndProceed = async () => {
    setShowSaveProgressModal(false);
    setSubmissionType("draft");
    setShowOverlay(true);
    setIsSubmitting(true);

    try {
      await saveDraft();
      setShowOverlay(false);
      setIsSubmitting(false);
      navigate("/service-admin-support", {
        state: { caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE },
      });
    } catch (err) {
      setShowOverlay(false);
      setIsSubmitting(false);
      addToast(
        "error",
        getDraftErrorMessage(
          err,
          uiText.draftSaveError || "Failed to save draft. Please try again."
        )
      );
    }
  };

  // Render panel content if any panel is active
  const renderPanelContent = () => {
    const modalData = state?.context?.ui?.modalData || {};
    const modalHandlers = state?.context?.ui?.modalHandlers || {};

    switch (activeModal) {
      case "distributionPartner":
        return (
          <DistributionPartnerPanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onSelect={modalHandlers.onSelect}
            searchValue={modalData.searchValue}
            triggeredLoading={modalData.loading}
          />
        );

      case "contact":
        return (
          <ContactPanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onSelect={modalHandlers.onSelect}
            searchValue={modalData.searchValue}
            accountId={modalData.accountId}
            triggeredLoading={modalData.loading}
          />
        );

      case "technician":
        return (
          <ContactPanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onSelect={modalHandlers.onSelect}
            searchValue={modalData.searchValue}
            accountId={modalData.accountId}
            title="Technician"
          />
        );

      case "parts":
        return (
          <PartsPanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onMultiSelect={modalHandlers.onMultiSelect}
            searchValue={modalData.searchValue}
            productPartNumber={modalData.productPartNumber}
            currentTableData={modalData.currentTableData}
            triggeredLoading={modalData.loading}
          />
        );

      case "servicePartsSupportParts":
        return (
          <ServicePartsPanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onMultiSelect={modalHandlers.onMultiSelect}
            searchValue={modalData.searchValue}
            currentSelectedParts={modalData.currentSelectedParts}
            triggeredLoading={modalData.loading}
          />
        );

      case "caseReference":
        return (
          <CaseReferencePanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onMultiSelect={modalHandlers.onMultiSelect}
            searchValue={modalData.searchValue}
            initialSelectedRows={modalData.currentSelectedRefs || []}
          />
        );

      case "serviceBulletins":
        return (
          <ServiceBulletinsPanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onMultiSelect={modalHandlers.onMultiSelect}
            onSelect={modalHandlers.onSelect}
            partNumber={modalData.partNumber}
            serialNumber={modalData.serialNumber}
            currentTableData={modalData.currentTableData}
            triggeredLoading={modalData.loading}
            selectionMode={modalData.selectionMode || "multi"}
          />
        );

      case "productName":
        return (
          <ProductNamePanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onSelect={modalHandlers.onSelect}
            searchValue={modalData.searchValue}
            recordTypeId={modalData.recordTypeId}
          />
        );

      case "returnAddress":
        return (
          <ReturnAddressPanel
            onClose={() => send({ type: "CLOSE_MODAL" })}
            onSelect={modalHandlers.onSelect}
            searchValue={modalData.searchValue}
            accountId={modalData.accountId}
          />
        );

      default:
        return null;
    }
  };

  if (!config) {
    navigate("/home");
    return null;
  }

  return (
    <div>
      <Navbar />
      <div ref={layoutRef} className={`case-creation-layout ${activeModal ? "split-view" : ""}`}>
        <div className="case-creation-container">
          <div className="case-creation-header">
            <ModusWcTypography customClass="case-creation-header-title" size="p" weight="normal">
              {config.label} Ticket
            </ModusWcTypography>
          </div>

          <div className="case-creation-stepper-container">
            <HorizontalStepper steps={steps} />
          </div>

          <div className="case-creation-main-content" ref={scrollContainerRef}>
            <div className="case-creation-required-fields-hint">
              <ModusWcIcon decorative name="info" size="xs" variant="outlined" />
              <ModusWcTypography size="sm" weight="normal">
                All fields marked with an asterisk (<span className="required-asterisk">*</span>)
                are required
              </ModusWcTypography>
            </div>

            {isLoadingDraft && draftId ? (
              <ModusWcTypography size="xl" weight="light">
                Fetching your draft
              </ModusWcTypography>
            ) : (
              <div className="case-creation-sections-container">
                {sections.map((sectionId, idx) => {
                  const formData = state?.context?.formData;
                  const SectionComponent =
                    sectionId === "rmaProblem"
                      ? getRmaProblemComponent(formData)
                      : SECTION_COMPONENTS[sectionId];
                  if (!SectionComponent) return null;

                  const isFirst = idx === 0;
                  const disabledMsg = sectionDisabledMessages[sectionId];

                  if (
                    !isFirst &&
                    !sectionStatus[sectionId]?.hasBeenEnabled &&
                    !sectionStatus[sections[0]]?.isValid
                  ) {
                    return null;
                  }

                  return (
                    <div
                      key={
                        sectionId === "rmaProblem" ? getRmaProblemSectionKey(formData) : sectionId
                      }
                      className="case-creation-section"
                      ref={(el) => {
                        sectionRefs.current[sectionId] = el;
                      }}
                    >
                      {!isFirst && sectionStatus[sectionId]?.isDisabled && disabledMsg && (
                        <div className="disabled-section-message">
                          <ModusWcTypography
                            key={`disabled-section-message-text-${sectionId}`}
                            size="sm"
                            weight="light"
                          >
                            {disabledMsg}
                          </ModusWcTypography>
                        </div>
                      )}
                      <SectionComponent
                        send={send}
                        isDisabled={sectionStatus[sectionId]?.isDisabled}
                        machineState={state}
                        caseType={caseType}
                        isDraft={!!draftId}
                        draftData={
                          (sectionId === "productInformation" ||
                            sectionId === "rmaProductInformation") &&
                          draftData
                            ? {
                                ...draftData[sectionId],
                                // Forward draft dateReceived so the product-info section can
                                // re-evaluate when expired warranty is identified after lookup.
                                draftDateReceived:
                                  draftData[sectionId]?.dateReceived ||
                                  draftData.problemDescription?.dateReceived ||
                                  "",
                              }
                            : draftData?.[sectionId]
                        }
                        draftLoadingStatus={draftLoadingStatus}
                        markSectionAsLoaded={markSectionAsLoaded}
                        shouldHighlight={highlightedSectionInformation[sectionId]}
                        {...(sectionId === "rmaCaseType" && isRmaCaseType(caseType)
                          ? {
                              onDoaReplacementExpired: !hideDoaExpiryModal
                                ? handleDoaReplacementExpired
                                : undefined,
                            }
                          : {})}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {activeModal && <div className="case-creation-modal-panel">{renderPanelContent()}</div>}
      </div>

      {activeModal ? null : (
        <StepNavigation
          canGoNext={allSectionsValid}
          canGoPrevious={false}
          isLastStep={true}
          onSubmit={handleSubmit}
          onSaveDraft={handleSaveDraft}
          onDeleteDraft={handleDeleteDraftClick}
          onCancel={handleCancel}
          showSaveDraft={hasAnyFormInput}
          showCancel={true}
          showDeleteDraft={!!draftId}
        />
      )}

      {caseType !== CASE_TYPES.ADMINISTRATIVE_ASSISTANCE && !activeModal && (
        <button
          className="trouble-submitting-button"
          onClick={handleTroubleSubmittingClick}
          aria-label="Having trouble submitting? Click to open administrative support"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              handleTroubleSubmittingClick();
            }
          }}
        >
          <ModusWcIcon name="question" size="xs" variant="outlined" />
          <span>Having trouble submitting?</span>
        </button>
      )}

      {/* PREVIOUS: SubmissionOverlay with confetti and auto-dismiss */}
      {/* <SubmissionOverlay
        isVisible={showOverlay}
        isLoading={isSubmitting}
        isSuccess={submissionSuccess}
        loadingText="Submitting your warranty claim"
        successTitle="We've got this!"
        successMessage="Your warranty claim has been submitted and is being processed."
        onComplete={handleSubmissionComplete}
        successDuration={4000}
      /> */}

      {/* NEW: SimpleSubmissionOverlay without confetti, with action button */}
      <SimpleSubmissionOverlay
        isVisible={showOverlay}
        isLoading={isSubmitting}
        isSuccess={submissionSuccess}
        loadingText={loadingMessages[submissionType]}
        successTitle={uiText.overlaySuccessTitle || "Your request is processed!"}
        successMessage={successMessages[submissionType]}
        buttonText={uiText.overlayButtonText || "Got it!"}
        onButtonClick={handleSubmissionComplete}
      />

      {!hideDoaExpiryModal && (
        <ErrorModal
          isOpen={showDoaExpiryModal}
          onClose={handleDoaExpiryConfirm}
          title={uiText.doaExpiryModalTitle || "Replacement eligibility expired"}
          description={
            uiText.doaExpiryModalDescription ||
            "The 30-day replacement window for this device has ended. Your request has been updated."
          }
          primaryButtonText={uiText.doaExpiryModalButtonText || "Got it!"}
        />
      )}

      <ConfirmationModal
        isOpen={showDeleteConfirmation}
        onClose={handleCloseDeleteConfirmation}
        onConfirm={handleDeleteDraft}
        title="Delete Draft"
        description="Are you sure you want to delete this draft? This action cannot be undone."
        confirmButtonText="Delete"
        cancelButtonText="Cancel"
        confirmButtonColor="danger"
      />

      <ConfirmationModal
        isOpen={showSaveProgressModal}
        onClose={() => setShowSaveProgressModal(false)}
        onCancel={handleProceedWithoutSaving}
        onConfirm={handleSaveAndProceed}
        title="Save your progress?"
        description={
          "You are about to leave this page to open an Administrative Service Support ticket.\n\nWould you like to save your progress as a draft?"
        }
        confirmButtonText="Save & Proceed"
        cancelButtonText="Proceed without Saving"
        confirmButtonColor="primary"
        showCloseIcon={true}
      />
    </div>
  );
};

export default CaseCreationForm;
