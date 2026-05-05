import { useState, useEffect, useRef, useCallback } from "react";
import { useMachine } from "@xstate/react";
import Navbar from "../../components/common/Navbar/Navbar";
import HorizontalStepper from "../../components/common/HorizontalStepper/HorizontalStepper";
import StepNavigation from "../../components/common/StepNavigation/StepNavigation";
import ProductInformation from "../../components/ticketsegments/ProductInformation/ProductInformation";
import ProblemDescription from "../../components/ticketsegments/ProblemDescription/ProblemDescription";
import Requestor from "../../components/ticketsegments/Requestor/Requestor";
import Expenses from "../../components/ticketsegments/Expenses/Expenses";
import DistributionPartnerPanel from "../../components/ticketsegments/Requestor/components/DistributionPartnerPanel/DistributionPartnerPanel";
import ContactPanel from "../../components/ticketsegments/Requestor/components/ContactPanel/ContactPanel";
import PartsPanel from "../../components/ticketsegments/Expenses/components/PartsPanel/PartsPanel";
import CaseReferencePanel from "../../components/ticketsegments/ProblemDescription/components/CaseReferencePanel/CaseReferencePanel";
import ServiceBulletinsPanel from "../../components/ticketsegments/ProblemDescription/components/ServiceBulletinsPanel/ServiceBulletinsPanel";
import SubmissionOverlay from "../../components/common/SubmissionOverlay/SubmissionOverlay";
import SimpleSubmissionOverlay from "../../components/common/SimpleSubmissionOverlay/SimpleSubmissionOverlay";
import { warrantyClaimMachine } from "./machines/warrantyClaimMachine";
import { useDraftHandler } from "./hooks/useDraftHandler";
import { useDraftLoader } from "./hooks/useDraftLoader";
import { CasesService } from "../../services/CaseManagementServices/casesService";
import "./WarrantyClaim.css";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { useNavigate, useLocation } from "react-router-dom";

const WarrantyClaim = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const draftId = location.state?.draftId;

  const [state, send] = useMachine(warrantyClaimMachine);

  const sectionStatus = state?.context?.sectionStatus || {};
  const activeModal = state?.context?.ui?.activeModal || null;
  const submitAttempted = state?.context?.submitAttempted === true;

  const [showOverlay, setShowOverlay] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [submissionType, setSubmissionType] = useState("draft");

  const { saveDraft, deleteDraft } = useDraftHandler(
    state?.context?.formData || {},
    draftId,
  );
  const { loadDraft, isLoadingDraft } = useDraftLoader();
  const [draftData, setDraftData] = useState(null);
  const [draftLoadingStatus, setDraftLoadingStatus] = useState({
    productInformation: false,
    problemDescription: false,
    requestor: false,
    expenses: false,
    done: false,
  });

  const loadingMessages = {
    draft: "Saving draft",
    deletingDraft: "Deleting draft",
    case: "Uploading to Salesforce",
  };

  const successMessages = {
    draft:
      "Draft saved successfully. You can continue editing the draft later.",
    deletingDraft: "Draft deleted successfully",
    case: "Your warranty claim has been successfully submitted",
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
      const result = await loadDraft(draftId);
      if (result.success) {
        setDraftData(result.data);
        send({
          type: "UPDATE",
          section: "productInformation",
          data: {
            serialNumber: result?.data?.productInformation?.serialNumber,
          },
        });
        // Mark all sections as ready to be loaded and set done to true
        setDraftLoadingStatus({
          productInformation: false,
          problemDescription: false,
          requestor: false,
          expenses: false,
          done: false,
        });
      } else {
        // If loading fails, mark as done to prevent infinite loading state
        setDraftLoadingStatus((prev) => ({
          ...prev,
          done: true,
        }));
      }
    };

    loadDraftData().catch((error) => {
      console.error("Error loading draft:", error);
      // If error occurs, mark as done to prevent infinite loading state
      setDraftLoadingStatus((prev) => ({
        ...prev,
        done: true,
      }));
    });
  }, [draftId]);

  const steps = [
    {
      id: "productInformation",
      label: "Basic Information",
      isValid: sectionStatus.productInformation?.isValid,
      isDisabled: sectionStatus.productInformation?.isDisabled,
      isInvalid: sectionStatus.productInformation?.isInvalid,
    },
    {
      id: "problemDescription",
      label: "Problem",
      isValid: sectionStatus.problemDescription?.isValid,
      isDisabled: sectionStatus.problemDescription?.isDisabled,
      isInvalid: sectionStatus.problemDescription?.isInvalid,
    },
    {
      id: "requestor",
      label: "Contact",
      isValid: sectionStatus.requestor?.isValid,
      isDisabled: sectionStatus.requestor?.isDisabled,
      isInvalid: sectionStatus.requestor?.isInvalid,
    },
    {
      id: "expenses",
      label: "Expense",
      isValid: sectionStatus.expenses?.isValid,
      isDisabled: sectionStatus.expenses?.isDisabled,
      isInvalid: sectionStatus.expenses?.isInvalid,
    },
  ];

  // ---- Scroll-driven progress fill -----------------------------------------
  //
  // Each segment of the stepper fills 0–100% based on how far the user has
  // scrolled through the matching section. The stepper itself sits OUTSIDE
  // the scrollable area; `.warranty-claim-main-content` is the scroll
  // container.
  //
  // Anchor model: the "you've reached this point" anchor is positioned
  // inside the visible viewport based on the user's scroll fraction —
  // it sits at the top of the viewport when the user is at the top of
  // the form, and at the bottom of the viewport when they've reached the
  // last scrollable position. This guarantees the *last* section can also
  // reach 100% (when the page can no longer scroll further), which the
  // simpler "anchor = container top" model could not do.
  //
  // Section heights are read live from `getBoundingClientRect` and a
  // `ResizeObserver` re-runs the calculation when any section grows or
  // shrinks (e.g. the user adds parts to Expenses, expanding that
  // section). So progress always reflects the *current* page layout.
  //
  // Validity always wins: a section flagged `isValid` locks at 100%.
  // Sections gated by `productInformation.isValid` (2–4) are absent from
  // the DOM until that flips; their segments stay at 0% in the meantime.
  // --------------------------------------------------------------------------
  const mainContentRef = useRef(null);
  const sectionRefs = useRef({
    productInformation: null,
    problemDescription: null,
    requestor: null,
    expenses: null,
  });
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const resizeObserverRef = useRef(null);

  const [progressValues, setProgressValues] = useState([0, 0, 0, 0]);

  // Tracks which section ids we've already dispatched SECTION_TOUCHED for
  // *while they were enabled*. We re-dispatch if a section transitions
  // from disabled→enabled (handled in the validity-watcher effect below).
  const touchedDispatchedRef = useRef({});
  // Threshold (0-1) of per-section scroll-through progress at which we
  // consider the user has "touched" the section. 5% means a brief glance
  // counts; bumped above 0 so the very first paint doesn't fire it.
  const TOUCH_THRESHOLD = 0.05;

  const computeProgress = useCallback(() => {
    const container = mainContentRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const scrollTop = container.scrollTop || 0;
    const clientHeight = container.clientHeight || 0;
    const scrollHeight = container.scrollHeight || 0;
    const maxScroll = Math.max(1, scrollHeight - clientHeight);
    const scrollFraction = Math.max(0, Math.min(1, scrollTop / maxScroll));
    const anchorY = containerRect.top + scrollFraction * clientHeight;

    const next = stepsRef.current.map((step) => {
      if (step.isValid) return 100;
      const node = sectionRefs.current[step.id];
      if (!node) return 0;
      const rect = node.getBoundingClientRect();
      const height = rect.height || 1;
      const progressedPx = anchorY - rect.top;
      const pct = Math.max(0, Math.min(100, (progressedPx / height) * 100));

      // Dispatch SECTION_TOUCHED the first time the user crosses the
      // threshold for an enabled section. The machine itself ignores
      // touches against disabled sections, but we also dedupe here to
      // avoid spamming events on every animation frame.
      if (
        pct / 100 >= TOUCH_THRESHOLD &&
        !step.isDisabled &&
        !touchedDispatchedRef.current[step.id]
      ) {
        touchedDispatchedRef.current[step.id] = true;
        send({ type: "SECTION_TOUCHED", section: step.id });
      }
      return pct;
    });
    setProgressValues((prev) =>
      prev.length === next.length && prev.every((v, i) => v === next[i])
        ? prev
        : next,
    );
  }, [send]);

  const setSectionRef = useCallback(
    (id) => (node) => {
      const prev = sectionRefs.current[id];
      const ro = resizeObserverRef.current;
      if (prev && prev !== node && ro) ro.unobserve(prev);
      sectionRefs.current[id] = node;
      if (node && ro) ro.observe(node);
    },
    [],
  );

  useEffect(() => {
    const container = mainContentRef.current;
    if (!container) return;

    let rafId = null;
    const scheduleRecompute = () => {
      if (rafId != null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        computeProgress();
      });
    };

    // ResizeObserver picks up section growth (e.g. a parts table
    // expanding) without needing a scroll event to fire.
    let ro = null;
    if (typeof window.ResizeObserver === "function") {
      ro = new window.ResizeObserver(scheduleRecompute);
      resizeObserverRef.current = ro;
      Object.values(sectionRefs.current).forEach((n) => n && ro.observe(n));
      ro.observe(container);
    }

    computeProgress();
    container.addEventListener("scroll", scheduleRecompute, { passive: true });
    window.addEventListener("resize", scheduleRecompute);

    return () => {
      if (rafId != null) window.cancelAnimationFrame(rafId);
      container.removeEventListener("scroll", scheduleRecompute);
      window.removeEventListener("resize", scheduleRecompute);
      if (ro) {
        ro.disconnect();
        resizeObserverRef.current = null;
      }
    };
  }, [computeProgress]);

  // Validity transitions (e.g. completing a section) should immediately
  // promote that segment to 100% even if the user hasn't scrolled.
  useEffect(() => {
    computeProgress();
  }, [
    computeProgress,
    sectionStatus.productInformation?.isValid,
    sectionStatus.problemDescription?.isValid,
    sectionStatus.requestor?.isValid,
    sectionStatus.expenses?.isValid,
  ]);

  // When a section flips from disabled→enabled (e.g. problemDescription
  // becomes valid, unlocking requestor + expenses), reset its touched-
  // dispatched flag so the next scroll-past re-emits SECTION_TOUCHED and
  // the bar can paint red if the user breezes through without filling.
  const prevDisabledRef = useRef({});
  useEffect(() => {
    const next = {
      productInformation: !!sectionStatus.productInformation?.isDisabled,
      problemDescription: !!sectionStatus.problemDescription?.isDisabled,
      requestor: !!sectionStatus.requestor?.isDisabled,
      expenses: !!sectionStatus.expenses?.isDisabled,
    };
    Object.keys(next).forEach((id) => {
      if (prevDisabledRef.current[id] === true && next[id] === false) {
        touchedDispatchedRef.current[id] = false;
      }
    });
    prevDisabledRef.current = next;
  }, [
    sectionStatus.productInformation?.isDisabled,
    sectionStatus.problemDescription?.isDisabled,
    sectionStatus.requestor?.isDisabled,
    sectionStatus.expenses?.isDisabled,
  ]);

  const allSectionsValid =
    sectionStatus.productInformation?.isValid &&
    sectionStatus.problemDescription?.isValid &&
    sectionStatus.requestor?.isValid &&
    sectionStatus.expenses?.isValid;

  // Scroll the named section's container element into view inside the
  // scroll container. Used after a failed submit to land on the first
  // incomplete section.
  const scrollToSection = useCallback((sectionId) => {
    const node = sectionRefs.current[sectionId];
    if (!node || typeof node.scrollIntoView !== "function") return;
    // matchMedia is missing in jsdom and some embedded webviews; treat
    // its absence as "reduced motion not requested" so the call still
    // works without ceremony.
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const handleSubmit = async () => {
    // Always tell the machine the user *attempted* to submit. This paints
    // every still-empty enabled section red regardless of whether the
    // user has touched it. If anything is missing, scroll them to the
    // first one so they don't have to hunt.
    send({ type: "ATTEMPT_SUBMIT" });

    if (!allSectionsValid) {
      const firstInvalidId = [
        "productInformation",
        "problemDescription",
        "requestor",
        "expenses",
      ].find((id) => !sectionStatus[id]?.isValid);
      if (firstInvalidId) scrollToSection(firstInvalidId);
      return;
    }

    setSubmissionType("case");
    setShowOverlay(true);
    setIsSubmitting(true);
    setSubmissionSuccess(false);

    try {
      const draftResult = await saveDraft();

      if (!draftResult) {
        throw new Error("Failed to save draft");
      }

      const submissionDraftId = draftResult?.data?.draftId || draftId;
      const accountId =
        state?.context?.formData?.requestor?.distributionPartnerAccountId;

      if (!submissionDraftId) {
        throw new Error("Draft ID is required for submission");
      }

      if (!accountId) {
        throw new Error(
          "Distribution Partner is required. Please select a Distribution Partner in the Contact section before submitting.",
        );
      }

      const submitResult = await CasesService.submitDraft({
        draftId: submissionDraftId,
        accountId: accountId,
      });

      send({
        section: "expenses",
        type: "SUBMIT",
      });

      setIsSubmitting(false);
      setSubmissionSuccess(true);
    } catch (error) {
      // Handle error
      setShowOverlay(false);
      setIsSubmitting(false);
      console.error("Submission error:", error);

      const errorMessage =
        error.message ||
        (typeof error === "string" ? error : "Failed to submit warranty claim");

      navigate("/home", {
        state: {
          messageAlert: {
            type: "error",
            message:
              "Failed to submit warranty claim, but your draft was saved successfully",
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
          send({
            type: "UPDATE",
            section: "problemDescription",
            data: {
              ...state?.context?.formData?.problemDescription,
              deletedAttachmentIds: [],
            },
          });
          send({
            type: "UPDATE",
            section: "expenses",
            data: {
              ...state?.context?.formData?.expenses,
              deletedAttachmentIds: [],
            },
          });
        }
        setShowOverlay(false);
        setIsSubmitting(false);
        navigate("/home", {
          state: {
            messageAlert: {
              type: "success",
              message: "Your warranty claim draft was created successfully",
            },
          },
        });
      }
    } catch (error) {
      console.error("Error saving draft:", error);
      setShowOverlay(false);
      setIsSubmitting(false);
    }
  };

  const handleDeleteDraft = async () => {
    setSubmissionType("deletingDraft");
    setShowOverlay(true);
    setIsSubmitting(true);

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
              message: "Your warranty claim draft was deleted successfully",
            },
          },
        });
      }
    } catch (error) {
      console.error("Error deleting draft:", error);
      send({ type: "TERMINATE" });
      setShowOverlay(false);
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate("/home");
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
            partNumber={modalData.partNumber}
            serialNumber={modalData.serialNumber}
            currentTableData={modalData.currentTableData}
            triggeredLoading={modalData.loading}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div>
      <Navbar />
      <div
        className={`warranty-claim-layout ${activeModal ? "split-view" : ""}`}
      >
        <div className="warranty-claim-container">
          <div className="warranty-claim-header">
            <ModusWcTypography
              customClass="warranty-claim-header-title"
              size="p"
              weight="normal"
            >
              Warranty Claim Ticket
            </ModusWcTypography>
            {/* <span className="warranty-claim-status">Auto saved draft</span> */}
          </div>

          <div className="warranty-claim-stepper-container">
            <HorizontalStepper
              steps={steps}
              currentStep={
                sectionStatus.expenses?.isValid
                  ? 4
                  : sectionStatus.requestor?.isValid
                    ? 3
                    : sectionStatus.problemDescription?.isValid
                      ? 2
                      : 1
              }
              progressValues={progressValues}
            />
          </div>

          <div ref={mainContentRef} className="warranty-claim-main-content">
            {isLoadingDraft && draftId ? (
              <ModusWcTypography size="xl" weight="light">
                Fetching your draft
              </ModusWcTypography>
            ) : (
              <div className="warranty-claim-sections-container">
                <div
                  className="warranty-claim-section"
                  ref={setSectionRef("productInformation")}
                >
                  <ProductInformation
                    send={send}
                    isDisabled={sectionStatus.productInformation?.isDisabled}
                    machineState={state}
                    isDraft={!!draftId}
                    draftData={draftData?.productInformation}
                    draftLoadingStatus={draftLoadingStatus}
                    markSectionAsLoaded={markSectionAsLoaded}
                    showAllErrors={
                      submitAttempted ||
                      !!sectionStatus.productInformation?.isInvalid
                    }
                  />
                </div>

                {sectionStatus.productInformation?.isValid && (
                  <>
                    <div
                      className="warranty-claim-section"
                      ref={setSectionRef("problemDescription")}
                    >
                      <ProblemDescription
                        send={send}
                        isDisabled={
                          sectionStatus.problemDescription?.isDisabled
                        }
                        machineState={state}
                        isDraft={!!draftId}
                        draftData={draftData?.problemDescription}
                        draftLoadingStatus={draftLoadingStatus}
                        markSectionAsLoaded={markSectionAsLoaded}
                        showAllErrors={
                          submitAttempted ||
                          !!sectionStatus.problemDescription?.isInvalid
                        }
                      />
                    </div>

                    <div
                      className="warranty-claim-section"
                      ref={setSectionRef("requestor")}
                    >
                      <Requestor
                        send={send}
                        isDisabled={sectionStatus.requestor?.isDisabled}
                        machineState={state}
                        isDraft={!!draftId}
                        draftData={draftData?.requestor}
                        draftLoadingStatus={draftLoadingStatus}
                        markSectionAsLoaded={markSectionAsLoaded}
                        showAllErrors={
                          submitAttempted ||
                          !!sectionStatus.requestor?.isInvalid
                        }
                      />
                    </div>

                    <div
                      className="warranty-claim-section"
                      ref={setSectionRef("expenses")}
                    >
                      <Expenses
                        send={send}
                        isDisabled={sectionStatus.expenses?.isDisabled}
                        machineState={state}
                        isDraft={!!draftId}
                        draftData={draftData?.expenses}
                        draftLoadingStatus={draftLoadingStatus}
                        markSectionAsLoaded={markSectionAsLoaded}
                        showAllErrors={
                          submitAttempted ||
                          !!sectionStatus.expenses?.isInvalid
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {activeModal && (
          <div className="warranty-claim-modal-panel">
            {renderPanelContent()}
          </div>
        )}
      </div>

      {activeModal ? null : (
        <StepNavigation
          canGoNext={allSectionsValid}
          canGoPrevious={false}
          isLastStep={true}
          onSubmit={handleSubmit}
          onSaveDraft={handleSaveDraft}
          onDeleteDraft={handleDeleteDraft}
          onCancel={handleCancel}
          showSaveDraft={
            (
              state.context?.formData?.productInformation?.serialNumber ?? ""
            ).trim().length > 0 ||
            (
              state.context?.formData?.productInformation?.partNumber ?? ""
            ).trim().length > 0
          }
          showCancel={true}
          showDeleteDraft={!!draftId}
        />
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
        successTitle="We've got this!"
        successMessage={successMessages[submissionType]}
        buttonText="Done"
        onButtonClick={handleSubmissionComplete}
        iconType="success"
      />
    </div>
  );
};

export default WarrantyClaim;
