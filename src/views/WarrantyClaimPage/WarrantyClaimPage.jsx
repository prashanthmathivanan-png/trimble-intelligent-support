import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import Navbar from "../../components/common/Navbar/Navbar";
import "./WarrantyClaimPage.css";
import ProductInformation from "./components/ProductInformation/ProductInformation";
import ProblemDescription from "./components/ProblemDescription/ProblemDescription";
import { useMachine } from "@xstate/react";
import { warrantyClaimMachine } from "./machines/warrantyClaimMachine";
import Expenses from "./components/Expenses/Expenses";
import Requestor from "./components/Requestor/Requestor";
import Customer from "./components/Customer/Customer";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import StepNavigation from "../../components/common/StepNavigation/StepNavigation";
import SectionProgress from "../../components/common/SectionProgress/SectionProgress";
// PREVIOUS: SubmissionOverlay with confetti
// import SubmissionOverlay from "../../components/common/SubmissionOverlay/SubmissionOverlay";
// NEW: SimpleSubmissionOverlay without confetti, with action button
import SimpleSubmissionOverlay from "../../components/common/SimpleSubmissionOverlay/SimpleSubmissionOverlay";
import { useNavigate } from "react-router-dom";

// Section metadata used by the sticky progress bar. Keep ids in sync with
// `warrantyClaimMachine.SECTIONS`.
const SECTION_META = [
  { id: "productInformation", label: "Product" },
  { id: "problemDescription", label: "Problem" },
  { id: "requestor", label: "Contact" },
  { id: "customer", label: "Customer" },
  { id: "expenses", label: "Expense" },
];

const WarrantyClaimPage = () => {
  const [state, send] = useMachine(warrantyClaimMachine);
  const sectionStatus = state?.context?.sectionStatus || {};
  // Memoise so dependent hooks (refs / effects) don't re-fire on every render
  // when the machine's reference is stable but the `||` fallback creates a
  // fresh empty object on each call.
  const expanded = useMemo(
    () => state?.context?.expanded || {},
    [state?.context?.expanded],
  );
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const progressBarRef = useRef(null);

  // Per-section scroll-through fill (0..1). Drives the continuous fill of
  // each segment in the sticky progress bar as the user scrolls.
  const [sectionProgress, setSectionProgress] = useState({});

  // Per-section DOM refs so the progress bar can scroll to / observe them.
  const sectionRefs = useRef({
    productInformation: null,
    problemDescription: null,
    requestor: null,
    customer: null,
    expenses: null,
  });
  const scrollTouchedRef = useRef({});

  const setSectionRef = useCallback(
    (id) => (node) => {
      sectionRefs.current[id] = node;
    },
    [],
  );

  const [showOverlay, setShowOverlay] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleFirstScroll = () => {
      container.classList.add("snap-enabled");
      container.removeEventListener("scroll", handleFirstScroll);
    };
    container.addEventListener("scroll", handleFirstScroll, { passive: true });

    return () => {
      container.removeEventListener("scroll", handleFirstScroll);
    };
  }, []);

  // Drive the per-segment scroll-through fill.
  //
  // The "you've reached this point" anchor follows the user's scroll
  // fraction through the visible viewport (between the bottom of the
  // sticky progress bar and the bottom of the scroll container), so:
  //   - At scrollTop = 0: anchor sits just below the sticky bar.
  //   - At max scrollTop: anchor sits at the bottom of the visible area.
  //
  // This guarantees the *last* section can reach 100% once the page can
  // no longer scroll further. A `ResizeObserver` re-runs the calculation
  // when section heights change (e.g. fields are added), so the fill
  // always reflects the current page layout.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let rafId = null;

    const compute = () => {
      rafId = null;
      const barEl = progressBarRef.current;
      const containerRect = container.getBoundingClientRect();
      const viewportTop = barEl
        ? barEl.getBoundingClientRect().bottom
        : containerRect.top;
      const viewportBottom = containerRect.bottom;
      const visibleHeight = Math.max(0, viewportBottom - viewportTop);

      const scrollTop = container.scrollTop || 0;
      const clientHeight = container.clientHeight || 0;
      const scrollHeight = container.scrollHeight || 0;
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      const scrollFraction = Math.max(0, Math.min(1, scrollTop / maxScroll));
      const anchorY = viewportTop + scrollFraction * visibleHeight;

      const next = {};
      for (const meta of SECTION_META) {
        const node = sectionRefs.current[meta.id];
        if (!node) continue;
        const rect = node.getBoundingClientRect();
        const height = rect.height || 1;
        const progressedPx = anchorY - rect.top;
        const pct = Math.max(0, Math.min(1, progressedPx / height));
        next[meta.id] = pct;
      }
      setSectionProgress(next);
    };

    const scheduleRecompute = () => {
      if (rafId != null) return;
      rafId = window.requestAnimationFrame(compute);
    };

    let ro = null;
    if (typeof window.ResizeObserver === "function") {
      ro = new window.ResizeObserver(scheduleRecompute);
      Object.values(sectionRefs.current).forEach((n) => n && ro.observe(n));
      ro.observe(container);
    }

    compute();
    container.addEventListener("scroll", scheduleRecompute, { passive: true });
    window.addEventListener("resize", scheduleRecompute);

    return () => {
      if (rafId != null) window.cancelAnimationFrame(rafId);
      container.removeEventListener("scroll", scheduleRecompute);
      window.removeEventListener("resize", scheduleRecompute);
      if (ro) ro.disconnect();
    };
  }, []);

  const handleSectionToggle = (section) => {
    // Opening a section counts as "touched" — once the user looks at it,
    // we're allowed to flag it red if it's left empty.
    send({ type: "SECTION_TOUCHED", section });
    send({ type: "TOGGLE_SECTION_EXPANSION", section });
  };

  const handleSectionInView = useCallback(
    (section) => {
      // Keep this callback side-effect free for scroll-driven touching.
      // We now mark sections touched only once they are actually scrolled
      // through (see sectionProgress watcher below).
    },
    [],
  );

  useEffect(() => {
    SECTION_META.forEach(({ id }) => {
      const progress = sectionProgress[id];
      if (typeof progress !== "number") return;
      if (progress < 0.98) return;
      if (scrollTouchedRef.current[id]) return;
      scrollTouchedRef.current[id] = true;
      send({ type: "SECTION_TOUCHED", section: id });
    });
  }, [sectionProgress, send]);

  const scrollToSection = useCallback((sectionId) => {
    const node = sectionRefs.current[sectionId];
    if (!node) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    node.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  // Latest `expanded` map kept in a ref so handleSectionClick stays
  // referentially stable (and we don't tear down the IntersectionObserver
  // inside SectionProgress on every render of this page).
  const expandedRef = useRef(expanded);
  useEffect(() => {
    expandedRef.current = expanded;
  }, [expanded]);

  const handleSectionClick = useCallback(
    (sectionId) => {
      scrollToSection(sectionId);
      // Expand the target section if it isn't already, so jumping from the
      // progress bar always reveals the form.
      if (!expandedRef.current[sectionId]) {
        send({ type: "TOGGLE_SECTION_EXPANSION", section: sectionId });
      }
      send({ type: "SECTION_TOUCHED", section: sectionId });
    },
    [scrollToSection, send],
  );

  // Sections wired up for the progress bar. Memoised so the IntersectionObserver
  // inside SectionProgress doesn't tear down on every render.
  const progressSections = useMemo(
    () =>
      SECTION_META.map((meta) => ({
        ...meta,
        getNode: () => sectionRefs.current[meta.id],
      })),
    [],
  );

  const allSectionsValid = SECTION_META.every(
    (meta) => sectionStatus[meta.id]?.isValid,
  );

  const handleSubmit = async () => {
    if (!allSectionsValid) {
      // Scroll to the first invalid section so the user sees what's missing.
      const firstInvalid = SECTION_META.find(
        (meta) => !sectionStatus[meta.id]?.isValid,
      );
      if (firstInvalid) {
        if (!expanded[firstInvalid.id]) {
          send({
            type: "TOGGLE_SECTION_EXPANSION",
            section: firstInvalid.id,
          });
        }
        scrollToSection(firstInvalid.id);
      }
      return;
    }

    setShowOverlay(true);
    setIsSubmitting(true);
    setSubmissionSuccess(false);

    try {
      const result = await submitWarrantyClaim();

      if (result) {
        setIsSubmitting(false);
        setSubmissionSuccess(true);
      } else {
        setShowOverlay(false);
        setIsSubmitting(false);
        console.error("Submission failed");
        // TODO: Show error message to user
      }
    } catch (error) {
      setShowOverlay(false);
      setIsSubmitting(false);
      console.error("Submission error:", error);
      // TODO: Show error message to user
    }
  };

  // Mock API call function - returns true for now
  const submitWarrantyClaim = async () => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return true;
  };

  const handleSubmissionComplete = () => {
    setShowOverlay(false);
    setSubmissionSuccess(false);
    setIsSubmitting(false);

    // navigate("/home");
  };

  const handleSaveDraft = () => {
    console.log("Save draft clicked");
  };

  const handleCancel = () => {
    console.log("Cancel clicked");
  };

  const isSectionExpanded = (section) => {
    if (!section) return false;
    if (expanded[section] !== undefined) {
      return expanded[section];
    }
    return (
      sectionStatus[section]?.isActive === true ||
      sectionStatus[section]?.isInvalid === true
    );
  };

  return (
    <div>
      <Navbar />
      <div ref={containerRef} className="warrantyclaimpage-container">
        <div className="warrantyclaimpage-header">
          <ModusWcTypography
            className="warrantyclaimpage-header-text"
            hierarchy="h1"
            size="2xl"
          >
            Let's get started
          </ModusWcTypography>
        </div>
        <div
          ref={progressBarRef}
          className="warrantyclaimpage-progress-sticky"
        >
          <SectionProgress
            sections={progressSections}
            sectionStatus={sectionStatus}
            sectionProgress={sectionProgress}
            onSectionClick={handleSectionClick}
            onSectionInView={handleSectionInView}
            scrollContainerRef={containerRef}
          />
        </div>
        <div className="warrantyclaimpage-form-column">
          <div
            className="form-section"
            ref={setSectionRef("productInformation")}
          >
            <ProductInformation
              stepNumber={1}
              isValid={sectionStatus.productInformation?.isValid}
              isActive={sectionStatus.productInformation?.isActive}
              isDisabled={sectionStatus.productInformation?.isDisabled}
              isInvalid={sectionStatus.productInformation?.isInvalid}
              isExpanded={isSectionExpanded("productInformation")}
              onToggle={() => handleSectionToggle("productInformation")}
              send={send}
              showAllErrors={!!sectionStatus.productInformation?.isInvalid}
            />
          </div>
          <div
            className="form-section"
            ref={setSectionRef("problemDescription")}
          >
            <ProblemDescription
              stepNumber={2}
              isValid={sectionStatus.problemDescription?.isValid}
              isActive={sectionStatus.problemDescription?.isActive}
              isDisabled={sectionStatus.problemDescription?.isDisabled}
              isInvalid={sectionStatus.problemDescription?.isInvalid}
              isExpanded={isSectionExpanded("problemDescription")}
              onToggle={() => handleSectionToggle("problemDescription")}
              machineState={state}
              send={send}
              showAllErrors={!!sectionStatus.problemDescription?.isInvalid}
            />
          </div>
          <div className="form-section" ref={setSectionRef("requestor")}>
            <Requestor
              stepNumber={3}
              isValid={sectionStatus.requestor?.isValid}
              isActive={sectionStatus.requestor?.isActive}
              isDisabled={sectionStatus.requestor?.isDisabled}
              isInvalid={sectionStatus.requestor?.isInvalid}
              isExpanded={isSectionExpanded("requestor")}
              onToggle={() => handleSectionToggle("requestor")}
              machineState={state}
              send={send}
              showAllErrors={!!sectionStatus.requestor?.isInvalid}
            />
          </div>
          <div className="form-section" ref={setSectionRef("customer")}>
            <Customer
              stepNumber={4}
              isValid={sectionStatus.customer?.isValid}
              isActive={sectionStatus.customer?.isActive}
              isDisabled={sectionStatus.customer?.isDisabled}
              isInvalid={sectionStatus.customer?.isInvalid}
              isExpanded={isSectionExpanded("customer")}
              onToggle={() => handleSectionToggle("customer")}
              machineState={state}
              send={send}
              showAllErrors={!!sectionStatus.customer?.isInvalid}
            />
          </div>
          <div className="form-section" ref={setSectionRef("expenses")}>
            <Expenses
              stepNumber={5}
              isValid={sectionStatus.expenses?.isValid}
              isActive={sectionStatus.expenses?.isActive}
              isDisabled={sectionStatus.expenses?.isDisabled}
              isInvalid={sectionStatus.expenses?.isInvalid}
              isExpanded={isSectionExpanded("expenses")}
              onToggle={() => handleSectionToggle("expenses")}
              machineState={state}
              send={send}
              isLast={true}
              showAllErrors={!!sectionStatus.expenses?.isInvalid}
            />
          </div>
        </div>
      </div>
      <StepNavigation
        currentStep={5}
        totalSteps={5}
        onSubmit={handleSubmit}
        onSaveDraft={handleSaveDraft}
        onCancel={handleCancel}
        canGoNext={true}
        canGoPrevious={false}
        isLastStep={true}
        showSaveDraft={true}
        showCancel={true}
      />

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
        loadingText="Uploading to Salesforce"
        successTitle="We've got this!"
        successMessage="Your warranty claim has been successfully submitted"
        buttonText="Done"
        onButtonClick={handleSubmissionComplete}
        iconType="success"
      />
    </div>
  );
};

export default WarrantyClaimPage;
