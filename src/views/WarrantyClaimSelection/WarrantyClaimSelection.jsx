import { useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import Navbar from "../../components/common/Navbar/Navbar";
import WarrantyClaimIteration2 from "../WarrantyClaimIteration2/WarrantyClaimIteration2";
import WarrantyClaimPage from "../WarrantyClaimPage/WarrantyClaimPage";
import "./WarrantyClaimSelection.css";

const WarrantyClaimSelection = () => {
  const navigate = useNavigate();
  const [hoveredCard, setHoveredCard] = useState(null);

  const handleMouseMove = useCallback((e, cardId) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);
  }, []);

  const handleMouseEnter = useCallback((cardId) => {
    setHoveredCard(cardId);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHoveredCard(null);
  }, []);

  const handleCardClick = useCallback(
    (path) => {
      navigate(path);
    },
    [navigate],
  );

  // Memoize cards array to prevent unnecessary re-renders
  const cards = useMemo(
    () => [
      {
        id: "stepper-view",
        title: "FLOW",
        description:
          "Step-by-step guided warranty claim process with a horizontal stepper",
        path: "/warranty-claim-request",
        features: [
          "Focus",
          "Guided Progress",
          "Error Prevention",
          "Optimised for performance",
        ],
        Component: WarrantyClaimIteration2,
      },
      {
        id: "accordion-view",
        title: "CANVAS",
        description:
          "All-in-one warranty claim form with expandable sections for quick access",
        path: "/warranty-claim",
        features: [
          "Total Transparency",
          "Flexible navigation",
          "Quick interaction",
          "Contextual Awareness",
        ],
        Component: WarrantyClaimPage,
      },
    ],
    [],
  );

  return (
    <div>
      <Navbar />
      <div className="warranty-selection-container">
        <div className="warranty-selection-header">
          <ModusWcTypography
            key="warranty-selection-title"
            size="3xl"
            weight="semibold"
          >
            Choose Your Warranty Claim Experience
          </ModusWcTypography>
          <ModusWcTypography
            key="warranty-selection-subtitle"
            size="lg"
            weight="light"
          >
            Select the interface that works best for you
          </ModusWcTypography>
        </div>

        <div className="warranty-selection-cards">
          {cards.map(
            ({ id, title, description, features, path, Component }) => (
              <div
                key={id}
                className={`warranty-card ${hoveredCard === id ? "hovered" : ""}`}
                onMouseMove={(e) => handleMouseMove(e, id)}
                onMouseEnter={() => handleMouseEnter(id)}
                onMouseLeave={handleMouseLeave}
                onClick={() => handleCardClick(path)}
              >
                <div className="warranty-card-content">
                  <ModusWcTypography
                    key="warranty-card-title"
                    size="2xl"
                    weight="semibold"
                  >
                    {title}
                  </ModusWcTypography>

                  <div className="warranty-card-preview">
                    <div className="preview-wrapper">
                      <div className="preview-iframe-container">
                        <Component />
                      </div>
                    </div>
                  </div>

                  <ModusWcTypography
                    key="warranty-card-description"
                    weight="normal"
                  >
                    {description}
                  </ModusWcTypography>
                  <div
                    key="warranty-card-features"
                    className="warranty-card-features"
                  >
                    {features.map((feature, index) => (
                      <div
                        key={`feature-${id}-${index}`}
                        className="warranty-card-feature"
                      >
                        <span className="feature-bullet">✓</span>
                        <span className="feature-text">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
};

export default WarrantyClaimSelection;
