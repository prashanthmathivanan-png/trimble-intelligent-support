import { useLocation } from "react-router-dom";
import CaseCreationForm from "./CaseCreationForm";

const CaseCreationRoute = () => {
  const location = useLocation();
  const caseTypeKey = location.state?.caseType || "";
  const draftIdKey = location.state?.draftId || "";

  return <CaseCreationForm key={`${location.pathname}-${caseTypeKey}-${draftIdKey}`} />;
};

export default CaseCreationRoute;
