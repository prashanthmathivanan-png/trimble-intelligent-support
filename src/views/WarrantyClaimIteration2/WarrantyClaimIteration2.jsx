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
import "./WarrantyClaimIteration2.css";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { useNavigate, useLocation } from "react-router-dom";

const WarrantyClaimIteration2 = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const draftId = location.state?.draftId;

  const [state, send] = useMachine(warrantyClaimMachine);

  const sectionStatus = state?.context?.sectionStatus || {};
  const activeModal = state?.context?.ui?.activeModal || null;

  const [showOverlay, setShowOverlay] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [submissionType, setSubmissionType] = useState("draft");

  // Reactive validation state. `sectionErrors` is index-aligned with `steps`
  // below (productInformation, problemDescription, requestor, expenses) and
  // is flipped to true by `handleDisabledInteraction` when the user clicks
  // a downstream section while an upstream one is incomplete. It auto-clears
  // for any section that becomes valid. `showFieldErrors` is a global flag
  // that, once tripped, asks every section's validation hook to render
  // "Required" labels on empty required fields. It resets only when the
  // entire form becomes valid.
  const [sectionErrors, setSectionErrors] = useState([
    false,
    false,
    false,
    false,
  ]);
  const [showFieldErrors, setShowFieldErrors] = useState(false);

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
    },
    {
      id: "problemDescription",
      label: "Problem",
      isValid: sectionStatus.problemDescription?.isValid,
      isDisabled: sectionStatus.problemDescription?.isDisabled,
    },
    {
      id: "requestor",
      label: "Contact",
      isValid: sectionStatus.requestor?.isValid,
      isDisabled: sectionStatus.requestor?.isDisabled,
    },
    {
      id: "expenses",
      label: "Expense",
      isValid: sectionStatus.expenses?.isValid,
      isDisabled: sectionStatus.expenses?.isDisabled,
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
      return Math.max(0, Math.min(100, (progressedPx / height) * 100));
    });
    setProgressValues((prev) =>
      prev.length === next.length && prev.every((v, i) => v === next[i])
        ? prev
        : next,
    );
  }, []);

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

  const allSectionsValid =
    sectionStatus.productInformation?.isValid &&
    sectionStatus.problemDescription?.isValid &&
    sectionStatus.requestor?.isValid &&
    sectionStatus.expenses?.isValid;

  // Per-section validity, index-aligned with `steps`. Section N is "valid"
  // for gatekeeper purposes only if every required upstream section is also
  // valid — that mirrors the dependency chain and keeps the blocker-search
  // in handleDisabledInteraction simple.
  const validSections = [
    !!sectionStatus.productInformation?.isValid,
    !!(
      sectionStatus.productInformation?.isValid &&
      sectionStatus.problemDescription?.isValid
    ),
    !!(
      sectionStatus.problemDescription?.isValid &&
      sectionStatus.requestor?.isValid
    ),
    !!(sectionStatus.requestor?.isValid && sectionStatus.expenses?.isValid),
  ];

  // Auto-clear a section's danger flag the moment it satisfies its dependency
  // chain. Validity is pushed by each section's validation hook through XState
  // so this effect just mirrors that signal back into the local error array.
  useEffect(() => {
    setSectionErrors((prev) =>
      prev.map((wasError, i) => (validSections[i] ? false : wasError)),
    );
  }, [
    sectionStatus.productInformation?.isValid,
    sectionStatus.problemDescription?.isValid,
    sectionStatus.requestor?.isValid,
    sectionStatus.expenses?.isValid,
  ]);

  // Once everything is valid, retire the global "show all required errors"
  // flag. If the user later edits a field back to empty we won't pre-emptively
  // shout — they have to trip the gatekeeper again to re-enable the labels.
  useEffect(() => {
    if (allSectionsValid && showFieldErrors) {
      setShowFieldErrors(false);
    }
  }, [allSectionsValid, showFieldErrors]);

  // Gatekeeper. Called when the user clicks a disabled section wrapper.
  // Walks back from the clicked index to find the first incomplete upstream
  // section, marks it as the blocker, turns on global field-error labels,
  // and scrolls the user to the problem area.
  const handleDisabledInteraction = useCallback(
    (targetIdx) => {
      let blockerIdx = -1;
      for (let i = 0; i < targetIdx; i++) {
        if (!validSections[i]) {
          blockerIdx = i;
          break;
        }
      }
      if (blockerIdx === -1) return;

      setSectionErrors((prev) => {
        const next = [...prev];
        next[blockerIdx] = true;
        return next;
      });
      setShowFieldErrors(true);

      const blockerId = stepsRef.current[blockerIdx]?.id;
      const node = blockerId ? sectionRefs.current[blockerId] : null;
      if (node && typeof node.scrollIntoView === "function") {
        node.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    },
    [validSections],
  );

  const handleSubmit = async () => {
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
              errorStates={sectionErrors}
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
                  className={`warranty-claim-section${
                    sectionErrors[0] ? " has-error" : ""
                  }`}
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
                    showFieldErrors={
                      sectionErrors[0] &&
                      !sectionStatus.productInformation?.isDisabled
                    }
                  />
                </div>

                {sectionStatus.productInformation?.isValid && (
                  <>
                    <div
                      className={`warranty-claim-section${
                        sectionErrors[1] ? " has-error" : ""
                      }${
                        sectionStatus.problemDescription?.isDisabled
                          ? " is-blocked"
                          : ""
                      }`}
                      ref={setSectionRef("problemDescription")}
                      onClick={
                        sectionStatus.problemDescription?.isDisabled
                          ? () => handleDisabledInteraction(1)
                          : undefined
                      }
                    >
                      {sectionStatus.problemDescription?.isDisabled && (
                        <div className="disabled-section-message">
                          <ModusWcTypography
                            key="disabled-section-message-text-product-information"
                            size="sm"
                            weight="light"
                          >
                            * Complete your product information to proceed
                          </ModusWcTypography>
                        </div>
                      )}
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
                        showFieldErrors={
                          sectionErrors[1] &&
                          !sectionStatus.problemDescription?.isDisabled
                        }
                      />
                    </div>

                    <div
                      className={`warranty-claim-section${
                        sectionErrors[2] ? " has-error" : ""
                      }${
                        sectionStatus.requestor?.isDisabled
                          ? " is-blocked"
                          : ""
                      }`}
                      ref={setSectionRef("requestor")}
                      onClick={
                        sectionStatus.requestor?.isDisabled
                          ? () => handleDisabledInteraction(2)
                          : undefined
                      }
                    >
                      {sectionStatus.requestor?.isDisabled && (
                        <div className="disabled-section-message">
                          <ModusWcTypography
                            key="disabled-section-message-text-problem-description"
                            size="sm"
                            weight="light"
                          >
                            * Complete your problem description to proceed
                          </ModusWcTypography>
                        </div>
                      )}
                      <Requestor
                        send={send}
                        isDisabled={sectionStatus.requestor?.isDisabled}
                        machineState={state}
                        isDraft={!!draftId}
                        draftData={draftData?.requestor}
                        draftLoadingStatus={draftLoadingStatus}
                        markSectionAsLoaded={markSectionAsLoaded}
                        showFieldErrors={
                          sectionErrors[2] &&
                          !sectionStatus.requestor?.isDisabled
                        }
                      />
                    </div>

                    <div
                      className={`warranty-claim-section${
                        sectionErrors[3] ? " has-error" : ""
                      }${
                        sectionStatus.expenses?.isDisabled
                          ? " is-blocked"
                          : ""
                      }`}
                      ref={setSectionRef("expenses")}
                      onClick={
                        sectionStatus.expenses?.isDisabled
                          ? () => handleDisabledInteraction(3)
                          : undefined
                      }
                    >
                      {sectionStatus.expenses?.isDisabled && (
                        <div className="disabled-section-message">
                          <ModusWcTypography
                            key="disabled-section-message-text-requestor"
                            size="sm"
                            weight="light"
                          >
                            * Complete the sections above to add expenses
                          </ModusWcTypography>
                        </div>
                      )}
                      <Expenses
                        send={send}
                        isDisabled={sectionStatus.expenses?.isDisabled}
                        machineState={state}
                        isDraft={!!draftId}
                        draftData={draftData?.expenses}
                        draftLoadingStatus={draftLoadingStatus}
                        markSectionAsLoaded={markSectionAsLoaded}
                        showFieldErrors={
                          sectionErrors[3] &&
                          !sectionStatus.expenses?.isDisabled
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

export default WarrantyClaimIteration2;
