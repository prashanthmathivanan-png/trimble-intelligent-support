import { useEffect, useMemo, useRef, useState } from "react";
import heroSearchArrowNext from "../../../../assets/hero-search-arrow-next.svg";
import { createPortal } from "react-dom";
import { ModusWcTooltip, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import "./HeroBanner.css";
import { useNavigate } from "react-router-dom";
import ErrorModal from "../../../../components/common/ErrorModal/ErrorModal";
import useDrafts from "../Dashboard/hooks/useDrafts";
import { DRAFT_LIMIT } from "../../../../enums/constants";
import { GainsightService } from "../../../../services/GainsightService/gainsightService";
import { ICON_PENCIL } from "./data/caseReasons";
import HeroIcon from "./HeroIcon";
import useCaseReasons from "./hooks/useCaseReasons";
import CaseReasonChips from "./CaseReasonChips";
import CaseReasonsCustomizer from "./CaseReasonsCustomizer";
import { matchCaseIntent } from "./utils/matchCaseIntent";
import { SHOW_HERO_NATURAL_LANGUAGE_SEARCH } from "./featureFlags";

const HeroBanner = ({ style }) => {
  const { draftCount } = useDrafts();
  const [draftLimitReached, setDraftLimitReached] = useState(false);
  const [openReasonId, setOpenReasonId] = useState(null);
  const [draggedReasonId, setDraggedReasonId] = useState(null);
  const [searchValue, setSearchValue] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const searchRef = useRef(null);
  const chipsRef = useRef(null);
  const navigate = useNavigate();

  const {
    activeConfig,
    isCustomizing,
    canSave,
    startCustomizing,
    cancelCustomizing,
    saveChanges,
    toggleVisibility,
    moveReasonTo,
    moveReasonBy,
    addReasonSlot,
    removeReasonSlot,
    draftConfig,
    resetToDefault,
    isAtDefault,
  } = useCaseReasons();

  const handleOptionNavigate = (option) => {
    if (!option.path) {
      return;
    }
    if (draftCount >= DRAFT_LIMIT) {
      setDraftLimitReached(true);
      return;
    }

    GainsightService.track("Case Creation Started", {
      label: option.trackLabel ?? option.label,
      path: option.path,
    });

    if (option.caseType) {
      navigate(option.path, { state: { caseType: option.caseType } });
    } else {
      navigate(option.path);
    }
    setOpenReasonId(null);
  };

  const handleReasonClick = (reason) => {
    if (reason.children?.length) {
      setOpenReasonId((prev) => (prev === reason.id ? null : reason.id));
      return;
    }
    handleOptionNavigate(reason);
  };

  const suggestions = useMemo(() => matchCaseIntent(searchValue), [searchValue]);
  const canSubmitSearch = !!suggestions[0]?.path;
  const showSuggestions = suggestionsOpen && searchValue.trim().length >= 2;

  const handleSuggestionSelect = (option) => {
    if (!option?.path) return;
    setSuggestionsOpen(false);
    setSearchValue("");
    handleOptionNavigate(option);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setActiveSuggestion((i) => (i + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setActiveSuggestion((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      handleSuggestionSelect(suggestions[activeSuggestion] || suggestions[0]);
    } else if (event.key === "Escape") {
      setSuggestionsOpen(false);
    }
  };

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!searchRef.current?.contains(event.target)) setSuggestionsOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const handleStartCustomizing = () => {
    setOpenReasonId(null);
    startCustomizing();
  };

  useEffect(() => {
    if (!openReasonId || isCustomizing) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!chipsRef.current?.contains(event.target)) {
        setOpenReasonId(null);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenReasonId(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openReasonId, isCustomizing]);

  return (
    <>
      {isCustomizing &&
        createPortal(
          <div className="hero-customize-scrim" data-testid="hero-customize-scrim" aria-hidden="true" />,
          document.body
        )}
      <div
        className={`hero-banner ${isCustomizing ? "hero-banner--customizing" : ""} ${
          SHOW_HERO_NATURAL_LANGUAGE_SEARCH ? "" : "hero-banner--no-search"
        }`.trim()}
        style={style}
      >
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
              className="hero-title hero-title--greeting"
              data-testid="hero-title-greeting"
            >
              Hey there!
            </ModusWcTypography>
            <ModusWcTypography
              size="4xl"
              variant="h1"
              weight="light"
              className="hero-title hero-title--question"
              data-testid="hero-title-question"
            >
              How can we help you?
            </ModusWcTypography>
          </div>
          <div
            className={`hero-input-and-chips-container ${
              SHOW_HERO_NATURAL_LANGUAGE_SEARCH ? "" : "hero-input-and-chips-container--no-search"
            }`.trim()}
          >
            {SHOW_HERO_NATURAL_LANGUAGE_SEARCH && (
              <div className="hero-search" data-testid="hero-search-wrapper" ref={searchRef}>
                <input
                  type="text"
                  className="hero-search-input"
                  value={searchValue}
                  onChange={(event) => {
                    setSearchValue(event.target.value);
                    setActiveSuggestion(0);
                    setSuggestionsOpen(true);
                  }}
                  onFocus={() => setSuggestionsOpen(true)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="I need help with…"
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={showSuggestions}
                  aria-controls="hero-search-suggestions"
                  aria-label="Search help topics"
                  data-testid="hero-search-input"
                />
                <button
                  type="button"
                  className={`hero-search-submit ${canSubmitSearch ? "enabled" : ""}`}
                  aria-label="Go to matching ticket"
                  disabled={!canSubmitSearch}
                  onClick={() => handleSuggestionSelect(suggestions[activeSuggestion] || suggestions[0])}
                >
                  <img
                    src={heroSearchArrowNext}
                    alt=""
                    className="hero-search-arrow"
                    width={18}
                    height={18}
                    aria-hidden="true"
                  />
                </button>
                {showSuggestions && (
                  <ul
                    id="hero-search-suggestions"
                    className="hero-search-suggestions"
                    role="listbox"
                    data-testid="hero-search-suggestions"
                  >
                    {suggestions.length === 0 ? (
                      <li className="hero-search-suggestion-empty">
                        No matching ticket type. Try “repair”, “RMA”, “warranty claim” or pick one below.
                      </li>
                    ) : (
                      suggestions.map((option, index) => (
                        <li
                          key={option.id}
                          role="option"
                          aria-selected={index === activeSuggestion}
                          aria-disabled={!option.path}
                          className={`hero-search-suggestion ${
                            index === activeSuggestion ? "active" : ""
                          } ${!option.path ? "disabled" : ""}`}
                          onMouseEnter={() => setActiveSuggestion(index)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSuggestionSelect(option)}
                        >
                          <span className="hero-search-suggestion-label">
                            {option.category ? `${option.category} · ` : ""}
                            {option.label}
                          </span>
                          <span className="hero-search-suggestion-tip">
                            {option.path ? option.tooltip : "Coming soon"}
                          </span>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </div>
            )}
            {isCustomizing ? (
              <CaseReasonsCustomizer
                config={draftConfig}
                draggedReasonId={draggedReasonId}
                canSave={canSave}
                isDefault={isAtDefault}
                onToggleVisibility={toggleVisibility}
                onMoveReasonTo={moveReasonTo}
                onMoveReasonBy={moveReasonBy}
                onDraggedReasonIdChange={setDraggedReasonId}
                onAddSlot={addReasonSlot}
                onRemoveSlot={removeReasonSlot}
                onCancel={cancelCustomizing}
                onSave={saveChanges}
                onResetToDefault={resetToDefault}
              />
            ) : (
              <CaseReasonChips
                config={activeConfig}
                openReasonId={openReasonId}
                chipsRef={chipsRef}
                onReasonClick={handleReasonClick}
                onOptionClick={(option) => handleOptionNavigate(option)}
              />
            )}
          </div>
        </div>
        {!isCustomizing && (
          <ModusWcTooltip content="Customize" position="top">
            <button
              type="button"
              className="hero-customize-trigger"
              aria-label="Customize case reasons"
              data-testid="hero-customize-trigger"
              onClick={handleStartCustomizing}
            >
              <HeroIcon name={ICON_PENCIL} size={16} />
            </button>
          </ModusWcTooltip>
        )}
      </div>
    </>
  );
};

export default HeroBanner;