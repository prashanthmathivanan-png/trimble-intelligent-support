import ProductInformation from "../components/ticketsegments/ProductInformation/ProductInformation";
import ProblemDescription from "../components/ticketsegments/ProblemDescription/ProblemDescription";
import Requestor from "../components/ticketsegments/Requestor/Requestor";
import Expenses from "../components/ticketsegments/Expenses/Expenses";
import ServiceProblem from "../components/ticketsegments/ServiceProblem/ServiceProblem";
import ServiceContact from "../components/ticketsegments/ServiceContact/ServiceContact";
import ServicePartsRequestType from "../components/servicepartsticketsegments/ServicePartsRequestType/ServicePartsRequestType";
import ServicePartsContact from "../components/servicepartsticketsegments/ServicePartsContact/ServicePartsContact";
import ServicePartsSupportProblem from "../components/servicepartsticketsegments/ServicePartsSupportProblem/ServicePartsSupportProblem";
import RepairProductInfo from "../components/ticketsegments/RepairProductInfo/RepairProductInfo";
import RepairProblem from "../components/ticketsegments/RepairProblem/RepairProblem";
import SupportBasicInformation from "../components/supportticketsegments/BasicInformation/BasicInformation";
import SupportProblem from "../components/supportticketsegments/Problem/Problem";
import SupportContact from "../components/supportticketsegments/Contact/Contact";
import RmaProductInformation from "../components/rmasegments/RmaProductInformation/RmaProductInformation";
import RmaCaseType from "../components/rmasegments/RmaCaseType/RmaCaseType";
import RmaProblemDescription from "../components/rmasegments/RmaProblemDescription/RmaProblemDescription";
import RmaMisshipmentProblem from "../components/rmasegments/RmaMisshipmentProblem/RmaMisshipmentProblem";
import UpgradeProblemDescription from "../components/rmasegments/UpgradeProblemDescription/UpgradeProblemDescription";
import RmaSalesReturnProblem from "../components/rmasegments/RmaSalesReturnProblem/RmaSalesReturnProblem";
import RmaRequestor from "../components/rmasegments/RmaRequestor/RmaRequestor";
import RmaExpenses from "../components/rmasegments/RmaExpenses/RmaExpenses";
import { getEffectiveRmaCaseType } from "../utils/RmaCaseTypeHelpers/rmaCaseTypeHelpers";
import {
  CASE_TYPES,
  isRmaMisshipmentCaseType,
  isRmaSalesReturnCaseType,
  isRmaUpgradeCaseType,
  normalizeRmaCaseTypeSelection,
} from "./caseTypes";

const SECTION_COMPONENTS_BY_CASE_TYPE = {
  dealerWarrantyClaim: {
    productInformation: ProductInformation,
    problemDescription: ProblemDescription,
    requestor: Requestor,
    expenses: Expenses,
  },
  administrativeAssistance: {
    serviceProblem: ServiceProblem,
    serviceContact: ServiceContact,
  },
  repairAssistance: {
    repairProductInfo: RepairProductInfo,
    repairProblem: RepairProblem,
    serviceContact: ServiceContact,
  },
  servicePartsSupport: {
    servicePartsRequestType: ServicePartsRequestType,
    serviceContact: ServicePartsContact,
    servicePartsSupportProblem: ServicePartsSupportProblem,
  },
  supportTicket: {
    basicInformation: SupportBasicInformation,
    problem: SupportProblem,
    contact: SupportContact,
  },
  rmaDefectivePart: {
    rmaProductInformation: RmaProductInformation,
    rmaCaseType: RmaCaseType,
    rmaProblem: RmaProblemDescription,
    rmaRequestor: RmaRequestor,
    rmaExpenses: RmaExpenses,
  },
};

export const getSectionComponents = (caseTypeKey) =>
  SECTION_COMPONENTS_BY_CASE_TYPE[caseTypeKey] ||
  SECTION_COMPONENTS_BY_CASE_TYPE.dealerWarrantyClaim;

const RMA_PROBLEM_COMPONENTS = {
  [CASE_TYPES.RMA_REPAIR]: RmaProblemDescription,
  [CASE_TYPES.RMA_REPLACEMENT]: RmaProblemDescription,
  [CASE_TYPES.RMA_MISSHIPMENT]: RmaMisshipmentProblem,
  [CASE_TYPES.RMA_SALES_RETURN]: RmaSalesReturnProblem,
};

const resolveRmaProblemCaseType = (formData, fallbackCaseType = "") =>
  normalizeRmaCaseTypeSelection(getEffectiveRmaCaseType(formData) || fallbackCaseType || "");

export const getRmaProblemComponent = (caseTypeOrFormData, maybeFormData) => {
  const caseType = typeof caseTypeOrFormData === "string" ? caseTypeOrFormData : "";
  const formData = typeof caseTypeOrFormData === "object" ? caseTypeOrFormData : maybeFormData;
  const resolved = resolveRmaProblemCaseType(formData, caseType);
  if (isRmaUpgradeCaseType(resolved)) {
    return UpgradeProblemDescription;
  }
  if (isRmaMisshipmentCaseType(resolved)) {
    return RmaMisshipmentProblem;
  }
  if (isRmaSalesReturnCaseType(resolved)) {
    return RmaSalesReturnProblem;
  }
  return RMA_PROBLEM_COMPONENTS[resolved] || RmaProblemDescription;
};

export const getRmaProblemSectionKey = (caseTypeOrFormData, maybeFormData) => {
  const caseType = typeof caseTypeOrFormData === "string" ? caseTypeOrFormData : "";
  const formData = typeof caseTypeOrFormData === "object" ? caseTypeOrFormData : maybeFormData;
  const resolved = resolveRmaProblemCaseType(formData, caseType);
  if (isRmaUpgradeCaseType(resolved)) {
    return "rmaUpgradeProblemDescription";
  }
  if (isRmaMisshipmentCaseType(resolved)) {
    return "rmaMisshipmentProblem";
  }
  if (isRmaSalesReturnCaseType(resolved)) {
    return "rmaSalesReturnProblem";
  }
  return "rmaProblemDescription";
};

export default SECTION_COMPONENTS_BY_CASE_TYPE;
