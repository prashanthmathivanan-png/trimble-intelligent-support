import { useNavigate, useRouteError } from "react-router-dom";
import ErrorCommonContainer from "./ErrorCommonContainer";

const ErrorFallback = () => {
  useRouteError();
  const navigate = useNavigate();
  const fallbackNavigate = () => navigate("/home");

  return <ErrorCommonContainer fallbackNavigate={fallbackNavigate} />;
};

export default ErrorFallback;
