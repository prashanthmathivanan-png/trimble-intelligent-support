import { useEffect, useState } from "react";
import {
  ModusWcLoader,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import "./SubmissionOverlay.css";

/**
 * SubmissionOverlay - A reusable component for showing loading and success states
 * NOTE: This is the ORIGINAL component with confetti functionality
 * For a simpler version without confetti, use SimpleSubmissionOverlay instead
 *
 * @param {boolean} isVisible - Controls visibility of the overlay
 * @param {boolean} isLoading - Shows loading spinner when true
 * @param {boolean} isSuccess - Shows success message when true
 * @param {string} loadingText - Text to display during loading
 * @param {string} successTitle - Title text for success state
 * @param {string} successMessage - Message text for success state
 * @param {function} onComplete - Callback function when success animation completes
 * @param {number} successDuration - Duration to show success message (ms)
 */
const SubmissionOverlay = ({
  isVisible = false,
  isLoading = false,
  isSuccess = false,
  loadingText = "Processing your request...",
  successTitle = "Success!",
  successMessage = "Your request has been submitted successfully.",
  onComplete = null,
  successDuration = 3000,
}) => {
  const [showContent, setShowContent] = useState(false);
  const [confettiPieces, setConfettiPieces] = useState([]);

  // Trigger confetti animation when success state is reached
  useEffect(() => {
    if (isSuccess && isVisible) {
      createConfetti();

      // Auto-hide after duration if callback provided
      if (onComplete && successDuration > 0) {
        const timer = setTimeout(() => {
          onComplete();
        }, successDuration);

        return () => clearTimeout(timer);
      }
    }
  }, [isSuccess, isVisible, onComplete, successDuration]);

  // Smooth fade-in for content
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => setShowContent(true), 50);
      return () => clearTimeout(timer);
    } else {
      setShowContent(false);
      setConfettiPieces([]);
    }
  }, [isVisible]);

  const createConfetti = () => {
    const pieces = [];
    const colors = [
      "#019aeb",
      "#df4eb2",
      "#da212c",
      "#ff8b00",
      "#00d22f",
      "#00fe00",
    ];

    for (let i = 0; i < 80; i++) {
      pieces.push({
        id: i,
        color: colors[Math.floor(Math.random() * colors.length)],
        left: Math.random() * 100,
        animationDelay: Math.random() * 0.5,
        animationDuration: 2 + Math.random() * 2,
        size: 8 + Math.random() * 8,
        rotation: Math.random() * 360,
      });
    }

    setConfettiPieces(pieces);
  };

  if (!isVisible) return null;

  return (
    <div className={`submission-overlay ${showContent ? "visible" : ""}`}>
      {/* Confetti Animation */}
      {isSuccess && confettiPieces.length > 0 && (
        <div className="confetti-container">
          {confettiPieces.map((piece) => (
            <div
              key={piece.id}
              className="confetti-piece"
              style={{
                left: `${piece.left}%`,
                backgroundColor: piece.color,
                animationDelay: `${piece.animationDelay}s`,
                animationDuration: `${piece.animationDuration}s`,
                width: `${piece.size}px`,
                height: `${piece.size}px`,
                transform: `rotate(${piece.rotation}deg)`,
              }}
            />
          ))}
        </div>
      )}

      <div className="submission-overlay-content">
        {isLoading && (
          <div className="submission-loading">
            <ModusWcLoader
              key={`warranty-claim-submission-loader`}
              id="warranty-claim-submission-loader"
              size="lg"
              color="white"
            />
            <ModusWcTypography
              key={`warranty-claim-submission-loading-text`}
              id="warranty-claim-submission-loading-text"
              customClass="submission-loading-text"
              size="h3"
              weight="normal"
            >
              {loadingText}
            </ModusWcTypography>
          </div>
        )}

        {isSuccess && (
          <div className="submission-success">
            <div className="success-icon">
              <svg
                width="80"
                height="80"
                viewBox="0 0 80 80"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  cx="40"
                  cy="40"
                  r="38"
                  stroke="#6ebe4a"
                  strokeWidth="4"
                  fill="none"
                  className="success-circle"
                />
                <path
                  d="M25 40L35 50L55 30"
                  stroke="#6ebe4a"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="success-checkmark"
                />
              </svg>
            </div>
            <ModusWcTypography
              key={`warranty-claim-submission-success-title`}
              id="warranty-claim-submission-success-title"
              customClass="submission-success-title"
              size="h2"
              weight="bold"
            >
              {successTitle}
            </ModusWcTypography>
            <ModusWcTypography
              key={`warranty-claim-submission-success-message`}
              id="warranty-claim-submission-success-message"
              customClass="submission-success-message"
              size="p"
              weight="normal"
            >
              {successMessage}
            </ModusWcTypography>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubmissionOverlay;
