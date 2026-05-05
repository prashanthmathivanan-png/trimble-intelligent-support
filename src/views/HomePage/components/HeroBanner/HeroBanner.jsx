import { useRef, useState } from "react";
import {
  // ModusWcTextInput,
  ModusWcIcon,
  ModusWcTypography,
  ModusWcChip,
} from "@trimble-oss/moduswebcomponents-react";
import "./HeroBanner.css";
// import trimbleIntelligenceLogo from "../../../../assets/trimble_intelligence_logo.png";
import { useNavigate } from "react-router-dom";

const SEARCH_CHIPS = [
  // TODO: Uncomment this when the search input is implemented
  // { id: 1, label: "Warranty Claim" },
  // { id: 2, label: "Product not working" },
  { id: 1, label: "Let's do this" },
];

const HeroBanner = ({ style }) => {
  const searchInputRef = useRef(null);
  const [searchValue, setSearchValue] = useState("");
  const navigate = useNavigate();

  const handleChipClick = (value) => {
    if (value === "Let's do this") {
      navigate("/warranty-claim-request");
      return;
    }
    setSearchValue(value);
  };

  const handleSearchChange = (e) => {
    setSearchValue(e.target.value);
  };

  return (
    <div className="hero-banner" style={style}>
      <div className="hero-overlay">
        <ModusWcTypography
          size="5xl"
          variant="h1"
          weight="normal"
          className="hero-title"
          data-testid="hero-title"
        >
          Hey there! <br />
          Ready to get your warranty claim sorted?
        </ModusWcTypography>
        <div className="hero-input-and-chips-container">
          {/* // TODO: Uncomment this when the search input is implemented */}
          {/* <div
            className={`gradient-border-wrapper ${searchValue ? "active" : ""}`}
          >
            <ModusWcTextInput
              type="text"
              size="md"
              className="hero-input"
              ref={searchInputRef}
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
              <ModusWcChip
                key={chip.id}
                shape="circle"
                variant="filled"
                size="xs"
                onClick={() => handleChipClick(chip.label)}
                className="hero-chip"
                data-testid={`hero-chip-${chip.id}`}
              >
                {chip.label}
                <ModusWcIcon
                  name="arrow_next"
                  size="xs"
                  className="hero-chip-search-icon"
                />
              </ModusWcChip>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
