import { useState } from "react";
import {
  ModusWcTypography,
  ModusWcChip,
  ModusWcTooltip,
} from "@trimble-oss/moduswebcomponents-react";
import "./HeroBanner.css";
// import trimbleIntelligenceLogo from "../../../../assets/trimble_intelligence_logo.png";
import { useNavigate } from "react-router-dom";
import ErrorModal from "../../../../components/common/ErrorModal/ErrorModal";
import useDrafts from "../Dashboard/hooks/useDrafts";
import { DRAFT_LIMIT } from "../../../../enums/constants";
import { CASE_TYPES } from "../../../../enums/caseTypes";
import { GainsightService } from "../../../../services/GainsightService/gainsightService";

const SEARCH_CHIPS = [
  {
    id: 1,
    label: "Warranty Claim",
    path: "/warranty-claim-request",
    tooltip: "Submit a warranty claim for reimbursement of services or fees",
  },
  {
    id: 2,
    label: "Repair Support",
    path: "/repair-support",
    tooltip: "Get help with hardware repairs and troubleshooting",
  },
  {
    id: 3,
    label: "Technical Support",
    path: "/support-request",
    tooltip: "Get technical assistance for Trimble hardware or software",
  },
  {
    id: 4,
    label: "Admin Support",
    path: "/service-admin-support",
    tooltip: "Get help with warranty registration or service administration",
  },
  {
    id: 5,
    label: "RMA",
    path: "/rma-request",
    tooltip:
      "Request an RMA for Repair, Replacement, Upgrade, Sales Return, or Report a Misshipment",
  },
  {
    id: 6,
    label: "Service Parts Support",
    path: "/service-parts-support",
    tooltip: "Get help with service parts orders, shipments, or catalog questions",
  },
];

const HeroBanner = ({ style }) => {
  const { draftCount } = useDrafts();
  // TODO: Uncomment this when the search input is enabled
  // const [searchValue, setSearchValue] = useState("");
  const [draftLimitReached, setDraftLimitReached] = useState(false);
  const navigate = useNavigate();

  const handleChipClick = (chip) => {
    if (draftCount >= DRAFT_LIMIT) {
      setDraftLimitReached(true);
      return;
    }

    const { path, label } = chip;

    GainsightService.track("Case Creation Started", {
      label,
      path,
    });

    if (path === "/warranty-claim-request") {
      navigate(path, {
        state: { caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM },
      });
      return;
    }
    if (path === "/repair-support") {
      navigate(path, {
        state: { caseType: CASE_TYPES.REPAIR_ASSISTANCE },
      });
      return;
    }
    if (path === "/support-request") {
      navigate(path, {
        state: { caseType: CASE_TYPES.SUPPORT_TICKET },
      });
      return;
    }
    if (path === "/service-admin-support") {
      navigate(path, {
        state: { caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE },
      });
      return;
    }
    if (path === "/rma-request") {
      navigate(path, {
        state: { caseType: CASE_TYPES.RMA_REPAIR },
      });
      return;
    }
    if (path === "/service-parts-support") {
      navigate(path, {
        state: { caseType: CASE_TYPES.SERVICE_PARTS_SUPPORT },
      });
      return;
    }
    navigate(path);
  };
  // TODO: Uncomment this when the search input is enabled
  // const handleSearchChange = (event) => {
  //   setSearchValue(event.target.value);
  // };

  return (
    <div className="hero-banner" style={style}>
      <div className="hero-banner-background" aria-hidden="true" />
      {draftLimitReached && (
        <ErrorModal
          isOpen={draftLimitReached}
          onClose={() => setDraftLimitReached(false)}
          title="Draft Limit Reached!"
          description="It looks like your draft is currently at its limit.  To make sure we can save your progress on this new claim, please take a moment to review or finish your existing drafts."
          primaryButtonText="Got it!"
        />
      )}
      <div className="hero-overlay">
        <div className="hero-title-container">
          <ModusWcTypography
            size="4xl"
            variant="h1"
            weight="semibold"
            className="hero-title"
            data-testid="hero-title-greeting"
          >
            Hey there!
          </ModusWcTypography>
          <ModusWcTypography
            size="4xl"
            variant="h1"
            weight="light"
            className="hero-title"
            data-testid="hero-title-question"
          >
            How can we help you?
          </ModusWcTypography>
        </div>
        <div className="hero-input-and-chips-container">
          {/* <div
            className="gradient-border-wrapper"
          >
            <ModusWcTextInput
              type="text"
              size="md"
              className="hero-input"
              value={searchValue}
              onInputChange={handleSearchChange}
              data-testid="hero-search-input"
            />
            <img
              src={trimbleIntelligenceLogo}
              alt="Trimble Intelligence Logo"
              className="trimble-intelligence-input-logo"
            />
          </div> */}
          <div className="hero-chips" data-testid="hero-chips">
            {SEARCH_CHIPS.map((chip) => (
              <ModusWcTooltip key={chip.id} content={chip.tooltip} position="bottom">
                <ModusWcChip
                  shape="circle"
                  variant="filled"
                  color="warning"
                  size="sm"
                  onClick={() => handleChipClick(chip)}
                  className="hero-chip hero-chip-lets-do-this"
                  data-testid={`hero-chip-${chip.id}`}
                >
                  {chip.label}
                  {/* <ModusWcIcon name="arrow_next" size="xs" className="hero-chip-search-icon" /> */}
                </ModusWcChip>
              </ModusWcTooltip>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
