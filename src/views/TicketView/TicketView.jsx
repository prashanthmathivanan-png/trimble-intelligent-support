import React, { useState, useEffect } from "react";
import Navbar from "../../components/common/Navbar/Navbar";
import TicketHeader from "./components/TicketHeader/TicketHeader";
import TicketComments from "./components/TicketComments/TicketComments";
import TicketTimeline from "./components/TicketTimeline/TicketTimeline";
import TicketReview from "./components/TicketReview/TicketReview";
import ExportCasePdfButton from "./components/ExportCasePdfButton/ExportCasePdfButton";
import {
  ModusWcButton,
  ModusWcIcon,
  ModusWcLoader,
  ModusWcSwitch,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import { useLocation, useParams, Navigate, useNavigate } from "react-router-dom";
import { CasesService } from "../../services/CaseManagementServices/casesService";
import { mapCaseViewData } from "../../services/DataMappers/caseViewMapperResolver";
import { useMachine } from "@xstate/react";
import { ticketReviewMachine } from "./components/TicketReview/machines/ticketReviewMachine";
import "./TicketView.css";
import { getExternalStatusBadgeClass } from "./utils/StatusBadgeUtils";
import { isTicketInteractionDisabled } from "./utils/ticketInteractionUtils";
import {
  CASE_TYPES,
  getCanonicalCaseType,
  getCaseTypeConfig,
  getCaseViewHeading,
  isRmaCaseType,
} from "../../enums/caseTypes";

const TicketView = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { caseId } = useParams();

  const [state, send] = useMachine(ticketReviewMachine);
  const [showReviewMode, setShowReviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEmailExpanded, setIsEmailExpanded] = useState(false);

  const [ticketData, setTicketData] = useState({});

  const caseType =
    getCanonicalCaseType(
      ticketData?.caseType || location.state?.caseType,
      ticketData?.recordType || location.state?.recordType
    ) || CASE_TYPES.DEALER_WARRANTY_CLAIM;
  const isRma = isRmaCaseType(caseType);
  const isCommentsDisabled = isTicketInteractionDisabled(ticketData.origin, caseType);
  const config = getCaseTypeConfig(caseType);
  const viewSections = config?.viewSections || config?.sections || [];
  // RMA subtypes (Repair/Replace) share one section family, so the review
  // panel must resolve components by `filterKey` ("rmaDefectivePart") rather
  // than the per-subtype `key` ("rmaRepair"/"rmaReplacement"), which has no
  // matching entry in the section registry. Non-RMA case types keep using
  // `key` as before.
  const sectionComponentsKey = isRma ? config?.filterKey : config?.key;

  useEffect(() => {
    if (!caseId) return;

    const fetchCaseData = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await CasesService.getCaseById(caseId);
        const mappedData = mapCaseViewData(response, location.state?.caseType);
        const resolvedCaseType =
          getCanonicalCaseType(
            mappedData?.caseType || location.state?.caseType,
            mappedData?.recordType || location.state?.recordType
          ) || CASE_TYPES.DEALER_WARRANTY_CLAIM;
        const resolvedConfig = getCaseTypeConfig(resolvedCaseType);
        const resolvedSections = resolvedConfig?.viewSections || resolvedConfig?.sections || [];
        send({
          type: "LOAD_TICKET_DATA",
          data: mappedData,
          ticketId: caseId,
          sections: resolvedSections,
        });
        setTicketData(mappedData);
      } catch (err) {
        setError(err.message || "Failed to load case data");
      } finally {
        setLoading(false);
      }
    };

    fetchCaseData();
  }, [caseId, location.state?.caseType, send]);

  const handleToggleView = () => {
    setShowReviewMode((prevShowReviewMode) => !prevShowReviewMode);
  };

  const handleBackToDashboard = () => {
    navigate("/home");
  };

  if (!caseId) {
    return <Navigate to="/home" replace />;
  }

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="ticket-view-container-load-and-error">
          <ModusWcLoader
            size="lg"
            color="accent"
            variant="spinner"
            slot="icon"
            aria-label="Loading case data"
          />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Navbar />
        <div className="ticket-view-container-load-and-error">
          <ModusWcTypography size="5xl" weight="light">
            Oops, could not load case data
          </ModusWcTypography>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="ticket-view-container">
        <div className="ticket-view-content">
          <div className="ticket-view-page-header">
            <ModusWcButton
              size="sm"
              variant="borderless"
              color="primary"
              customClass="ticket-view-back-to-dashboard"
              ariaLabel="Back to Dashboard"
              onButtonClick={handleBackToDashboard}
            >
              <ModusWcIcon name="chevron_left" />
              Back to Dashboard
            </ModusWcButton>
            <div className="case-title">
              <div className="case-title-content">
                <ModusWcTypography size="3xl" weight="normal">
                  {`${getCaseViewHeading(caseType)} #${caseId}`}
                </ModusWcTypography>
                {ticketData.origin === "MTP" && (
                  <ModusWcTypography size="3xl" weight="light">
                    (MTP #{ticketData.mtpCaseNumber ? ticketData.mtpCaseNumber : "N/A"})
                  </ModusWcTypography>
                )}
                <span
                  className={`status-badge-view-case ${getExternalStatusBadgeClass(ticketData.externalCaseStatus)}`}
                >
                  <ModusWcTypography size="sm" weight="bold">
                    {ticketData.externalCaseStatus || "-"}
                  </ModusWcTypography>
                </span>
                {!isEmailExpanded && (
                  <div className="case-title-view-toggle">
                    <ModusWcTypography size="lg" weight="normal">
                      Ticket View
                    </ModusWcTypography>
                    <ModusWcSwitch
                      size="md"
                      className="viewcase-switch"
                      onInputChange={handleToggleView}
                      value={showReviewMode}
                    />
                  </div>
                )}
              </div>
              <div className="case-title-actions">
                <ExportCasePdfButton ticketData={ticketData} caseType={caseType} caseId={caseId} />
              </div>
            </div>
          </div>
        </div>
        <div className={`ticket-view-grid ${isEmailExpanded ? "email-expanded" : ""}`}>
          <div className={`ticket-column ${isEmailExpanded ? "hidden" : ""}`}>
            {showReviewMode ? (
              <TicketReview
                state={state}
                send={send}
                loading={loading}
                sections={viewSections}
                caseTypeKey={sectionComponentsKey}
              />
            ) : (
              <TicketHeader
                ticketData={ticketData}
                caseType={caseType}
                headerSections={config?.headerSections}
                headerFields={config?.headerFields}
              />
            )}
          </div>
          <div className={`ticket-column ${isEmailExpanded ? "hidden" : ""}`}>
            <TicketComments caseNumber={caseId} isDisabled={isCommentsDisabled} />
          </div>
          <div className={`ticket-column ${isEmailExpanded ? "expanded-email-column" : ""}`}>
            <TicketTimeline caseNumber={caseId} onExpandChange={setIsEmailExpanded} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketView;
