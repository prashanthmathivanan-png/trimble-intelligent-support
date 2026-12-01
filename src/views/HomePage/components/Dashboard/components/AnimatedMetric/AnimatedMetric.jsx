import { useEffect, useRef, useState } from "react";
import "./AnimatedMetric.css";

const AnimatedMetric = ({ value, className = "" }) => {
  const [display, setDisplay] = useState(value);
  const [pulse, setPulse] = useState(false);
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    setDisplay(value);
    setPulse(true);
    const timer = setTimeout(() => setPulse(false), 320);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <span
      className={`animated-metric ${pulse ? "animated-metric--pulse" : ""} ${className}`.trim()}
      aria-live="polite"
      aria-atomic="true"
    >
      {display}
    </span>
  );
};

export default AnimatedMetric;