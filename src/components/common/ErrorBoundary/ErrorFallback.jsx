import { useNavigate, useRouteError } from "react-router-dom";
import ErrorCommonContainer from "./ErrorCommonContainer";

const ErrorFallback = () => {
  const error = useRouteError();
  const navigate = useNavigate();
  const fallbackNavigate = () => navigate("/home");

  console.error("Route error:", error);

  return <ErrorCommonContainer fallbackNavigate={fallbackNavigate} />;
};

export default ErrorFallback;
