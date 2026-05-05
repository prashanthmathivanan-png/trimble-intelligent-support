import React, { useState, useEffect } from "react";
import Navbar from "../../components/common/Navbar/Navbar";
import TicketHeader from "./components/TicketHeader/TicketHeader";
import TicketComments from "./components/TicketComments/TicketComments";
import TicketTimeline from "./components/TicketTimeline/TicketTimeline";
import TicketReview from "./components/TicketReview/TicketReview";
import {
  ModusWcLoader,
  ModusWcSwitch,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import { useLocation, Navigate } from "react-router-dom";
import { CasesService } from "../../services/CaseManagementServices/casesService";
import { mapCaseResponseToFormData } from "../../services/DataMappers/caseDataMapper";
import { useMachine } from "@xstate/react";
import { ticketReviewMachine } from "./components/TicketReview/machines/ticketReviewMachine";
import "./TicketView.css";

const TicketView = () => {
  const location = useLocation();
  const caseId = location.state?.caseId;

  if (!caseId) {
    return <Navigate to="/home" replace />;
  }

  const [state, send] = useMachine(ticketReviewMachine);
  const [showReviewMode, setShowReviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEmailExpanded, setIsEmailExpanded] = useState(false);

  const [ticketData, setTicketData] = useState({
    productInformation: {},
    problemDescription: {},
    requestor: {},
    expenses: {},
  });

  useEffect(() => {
    const fetchCaseData = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await CasesService.getCaseById(caseId);
        const mappedData = mapCaseResponseToFormData(response);
        send({
          type: "LOAD_TICKET_DATA",
          data: mappedData,
          ticketId: caseId,
        });
        setTicketData(mappedData);
      } catch (err) {
        console.error("Error fetching case data:", err);
        setError(err.message || "Failed to load case data");
      } finally {
        setLoading(false);
      }
    };

    fetchCaseData();
  }, [caseId]);

  const handleToggleView = () => {
    setShowReviewMode((prevShowReviewMode) => !prevShowReviewMode);
  };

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
          <div className="case-title">
            <div className="case-title-content">
              <ModusWcTypography size="3xl" weight="normal">
                Case #{caseId}
              </ModusWcTypography>
              {ticketData.origin === "MTP" && (
                <ModusWcTypography size="3xl" weight="light">
                  (MTP #
                  {ticketData.mtpCaseNumber ? ticketData.mtpCaseNumber : "N/A"})
                </ModusWcTypography>
              )}
              <span className="status-badge">
                <ModusWcTypography size="sm" weight="bold">
                  {ticketData.externalCaseStatus || "-"}
                </ModusWcTypography>
              </span>
            </div>
            {!isEmailExpanded && (
              <div className="case-title-actions">
                <ModusWcTypography size="lg" weight="normal">
                  Ticket View
                </ModusWcTypography>
                <ModusWcSwitch size="md" onInputChange={handleToggleView} />
              </div>
            )}
          </div>
        </div>
        <div
          className={`ticket-view-grid ${isEmailExpanded ? "email-expanded" : ""}`}
        >
          <div className={`ticket-column ${isEmailExpanded ? "hidden" : ""}`}>
            {showReviewMode ? (
              <TicketReview state={state} send={send} loading={loading} />
            ) : (
              <TicketHeader ticketData={ticketData} />
            )}
          </div>
          <div className={`ticket-column ${isEmailExpanded ? "hidden" : ""}`}>
            <TicketComments
              caseNumber={caseId}
              isDisabled={ticketData.origin === "MTP"}
            />
          </div>
          <div
            className={`ticket-column ${isEmailExpanded ? "expanded-email-column" : ""}`}
          >
            <TicketTimeline
              caseNumber={caseId}
              onExpandChange={setIsEmailExpanded}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketView;
