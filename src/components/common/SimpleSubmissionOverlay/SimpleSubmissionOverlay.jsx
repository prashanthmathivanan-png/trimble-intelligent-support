import { useEffect, useState } from "react";
import {
  ModusWcLoader,
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import "./SimpleSubmissionOverlay.css";

/**
 * SimpleSubmissionOverlay - A clean submission overlay without confetti
 * @param {boolean} isVisible - Controls visibility of the overlay
 * @param {boolean} isLoading - Shows loading spinner when true
 * @param {boolean} isSuccess - Shows success message when true
 * @param {string} loadingText - Text to display during loading
 * @param {string} successTitle - Title text for success state
 * @param {string} successMessage - Message text for success state
 * @param {string} buttonText - Text for the action button
 * @param {function} onButtonClick - Callback function when button is clicked
 * @param {string} iconType - Type of icon to show ('success', 'error', 'info')
 */
const SimpleSubmissionOverlay = ({
  isVisible = false,
  isLoading = false,
  isSuccess = false,
  loadingText = "Processing your request...",
  successTitle = "Success!",
  successMessage = "Your request has been submitted successfully.",
  buttonText = "Continue",
  onButtonClick = null,
  iconType = null,
}) => {
  const [showContent, setShowContent] = useState(false);

  // Smooth fade-in for content
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => setShowContent(true), 50);
      return () => clearTimeout(timer);
    } else {
      setShowContent(false);
    }
  }, [isVisible]);

  // Render icon based on type
  const renderIcon = () => {
    switch (iconType) {
      case "success":
        return (
          <svg
            width="108"
            height="108"
            viewBox="0 0 108 108"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M54 9C29.16 9 9 29.16 9 54C9 78.84 29.16 99 54 99C78.84 99 99 78.84 99 54C99 29.16 78.84 9 54 9ZM79.02 43.83L50.265 72.63C49.41 73.44 48.285 73.935 47.07 73.935C45.855 73.935 44.73 73.44 43.875 72.585L28.98 57.51C27.27 55.755 27.27 52.965 29.025 51.21C30.78 49.455 33.615 49.455 35.37 51.21L47.07 63L72.63 37.395C74.385 35.64 77.22 35.64 78.975 37.395C80.73 39.15 80.775 42.075 79.02 43.83Z"
              fill="#349C44"
            />
          </svg>
        );
      case "error":
        return (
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
              stroke="#da212c"
              strokeWidth="4"
              fill="none"
              className="icon-circle"
            />
            <path
              d="M30 30L50 50M50 30L30 50"
              stroke="#da212c"
              strokeWidth="4"
              strokeLinecap="round"
              className="icon-cross"
            />
          </svg>
        );
      case "info":
        return (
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
              stroke="#019aeb"
              strokeWidth="4"
              fill="none"
              className="icon-circle"
            />
            <path
              d="M40 35V55M40 25V30"
              stroke="#019aeb"
              strokeWidth="4"
              strokeLinecap="round"
              className="icon-info"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  if (!isVisible) return null;

  return (
    <div className={`simple-submission-overlay ${showContent ? "visible" : ""}`}>
      <div className="simple-submission-content">
        {isLoading && (
          <div className="simple-loading">
            <ModusWcLoader
              key={`warranty-claim-submission-loader`}
              id="warranty-claim-submission-loader"
              size="lg"
              color="white"
            />
            <ModusWcTypography
              key={`warranty-claim-submission-loading-text`}
              id="warranty-claim-submission-loading-text"
              customClass="simple-loading-text"
              size="h3"
              weight="normal"
            >
              {loadingText}
            </ModusWcTypography>
          </div>
        )}

        {isSuccess && (
          <div className="simple-success">
            <div className="simple-success-icon">{renderIcon()}</div>
            <div className="simple-success-content">
              <ModusWcTypography
                key={`warranty-claim-submission-success-title`}
                id="warranty-claim-submission-success-title"
                size="xl"
                weight="bold"
              >
                {successTitle}
              </ModusWcTypography>
              <div className="simple-success-message-container">
                <ModusWcTypography
                  key={`warranty-claim-submission-success-message`}
                  id="warranty-claim-submission-success-message"
                  size="lg"
                  weight="normal"
                >
                  {successMessage}
                </ModusWcTypography>
              </div>
            </div>
            {onButtonClick && (
              <div className="simple-success-button-container">
                <ModusWcButton
                  key={`warranty-claim-submission-success-button`}
                  id="warranty-claim-submission-success-button"
                  onClick={onButtonClick}
                  className="submission-got-it-button"
                >
                  {buttonText}
                </ModusWcButton>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SimpleSubmissionOverlay;
