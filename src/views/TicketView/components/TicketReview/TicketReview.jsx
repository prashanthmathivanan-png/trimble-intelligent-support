import {
  getSectionComponents,
  getRmaProblemComponent,
  getRmaProblemSectionKey,
} from "../../../../enums/sectionComponents";
import { ModusWcLoader } from "@trimble-oss/moduswebcomponents-react";
import "./TicketReview.css";

const DEFAULT_SECTIONS = ["productInformation", "problemDescription", "requestor", "expenses"];

const TicketReview = ({
  state,
  send,
  loading,
  sections = DEFAULT_SECTIONS,
  caseTypeKey = "dealerWarrantyClaim",
}) => {
  const SECTION_COMPONENTS = getSectionComponents(caseTypeKey);

  if (loading) {
    return (
      <div className="ticket-review-container">
        <div className="ticket-review-sections-container">
          <div className="ticket-review-section">
            <ModusWcLoader
              size="lg"
              color="accent"
              variant="spinner"
              slot="icon"
              aria-label="Loading case data"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-review-container">
      <div className="ticket-review-sections-container">
        {sections.map((sectionId) => {
          const formData = state?.context?.formData;
          const SectionComponent =
            sectionId === "rmaProblem"
              ? getRmaProblemComponent(formData)
              : SECTION_COMPONENTS[sectionId];
          if (!SectionComponent) return null;
          return (
            <div
              key={sectionId === "rmaProblem" ? getRmaProblemSectionKey(formData) : sectionId}
              className="ticket-review-section"
            >
              <SectionComponent send={send} isDisabled={true} machineState={state} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TicketReview;
