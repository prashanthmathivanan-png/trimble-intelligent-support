import { ModusWcInputFeedback } from "@trimble-oss/moduswebcomponents-react";
import "./FeedBackWithoutIcon.css";
import { useEffect, useRef } from "react";

const FeedBackWithoutIcon = (props) => {
  const { messageType, messageToShow } = props;
  return (
    <div
      key={`feedback-without-icon-wrapper-${messageType}-${messageToShow}`}
      className="feedback-without-icon-wrapper"
      data-field-message-type={messageType}
    >
      <ModusWcInputFeedback
        icon="false"
        level={messageType}
        message={messageToShow}
        size="sm"
      ></ModusWcInputFeedback>
    </div>
  );
};

export default FeedBackWithoutIcon;
