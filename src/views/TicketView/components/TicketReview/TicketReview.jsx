import ProductInformation from "../../../../components/ticketsegments/ProductInformation/ProductInformation";
import ProblemDescription from "../../../../components/ticketsegments/ProblemDescription/ProblemDescription";
import Requestor from "../../../../components/ticketsegments/Requestor/Requestor";
import Expenses from "../../../../components/ticketsegments/Expenses/Expenses";
import { ModusWcLoader } from "@trimble-oss/moduswebcomponents-react";
import "./TicketReview.css";

const TicketReview = ({ state, send, loading }) => {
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
        <div className="ticket-review-section">
          <ProductInformation
            send={send}
            isDisabled={true}
            machineState={state}
          />
        </div>

        <div className="ticket-review-section">
          <ProblemDescription
            send={send}
            isDisabled={true}
            machineState={state}
          />
        </div>

        <div className="ticket-review-section">
          <Requestor send={send} isDisabled={true} machineState={state} />
        </div>

        <div className="ticket-review-section">
          <Expenses send={send} isDisabled={true} machineState={state} />
        </div>
      </div>
    </div>
  );
};

export default TicketReview;
