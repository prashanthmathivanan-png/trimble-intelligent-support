import { ModusWcButton } from "@trimble-oss/moduswebcomponents-react";
import "./StepNavigation.css";

/**
 * Fixed bottom navigation for multi-step forms
 * Spans the entire screen width and stays at the bottom
 */
const StepNavigation = ({
  onPrevious,
  onNext,
  onSubmit,
  onSaveDraft,
  onDeleteDraft,
  canGoNext = true,
  canGoPrevious = true,
  isLastStep = false,
  showSaveDraft = true,
  showDeleteDraft = false,
  showCancel = true,
  onCancel,
}) => {
  return (
    <div className="step-navigation-fixed">
      <div className="step-navigation-container">
        <div className="step-navigation-section">
          {showDeleteDraft && (
            <ModusWcButton
              color="danger"
              variant="borderless"
              onClick={onDeleteDraft}
              ariaLabel="Delete"
              size="sm"
            >
              Delete Draft
            </ModusWcButton>
          )}
        </div>
        <div className="step-navigation-section">
          {showCancel && onCancel && (
            <ModusWcButton
              buttonStyle="outline"
              color="tertiary"
              onClick={onCancel}
              ariaLabel="Cancel"
              size="sm"
            >
              Cancel
            </ModusWcButton>
          )}
          {canGoPrevious && (
            <ModusWcButton
              buttonStyle="outline"
              color="primary"
              onClick={!canGoPrevious ? null : onPrevious}
              disabled={!canGoPrevious}
              ariaLabel="Go to previous step"
              size="sm"
            >
              Previous
            </ModusWcButton>
          )}

          {showSaveDraft && onSaveDraft && (
            <ModusWcButton
              buttonStyle="outline"
              customClass="save-draft-button"
              onClick={onSaveDraft}
              ariaLabel="Save as draft"
              size="sm"
            >
              Save as Draft
            </ModusWcButton>
          )}

          {!isLastStep ? (
            <ModusWcButton
              id="next-button"
              key="next-button"
              buttonStyle="outline"
              color="primary"
              onClick={!canGoNext ? null : onNext}
              disabled={!canGoNext}
              ariaLabel="Go to next step"
              size="sm"
            >
              Next
            </ModusWcButton>
          ) : (
            <ModusWcButton
              key="submit-button"
              buttonStyle="outline"
              color="primary"
              onClick={!canGoNext ? null : onSubmit}
              disabled={!canGoNext}
              ariaLabel="Submit form"
              size="sm"
              className="raise-request-button"
            >
              Raise Request
            </ModusWcButton>
          )}
        </div>
      </div>
    </div>
  );
};

export default StepNavigation;
