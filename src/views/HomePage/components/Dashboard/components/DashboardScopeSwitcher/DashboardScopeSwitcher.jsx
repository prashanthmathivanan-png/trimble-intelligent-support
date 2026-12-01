import { DASHBOARD_SCOPES } from "../../utils/dashboardScopeUtils";
import "./DashboardScopeSwitcher.css";

const OPTIONS = [
  { id: DASHBOARD_SCOPES.ME, label: "Me" },
  { id: DASHBOARD_SCOPES.COMPANY, label: "My company" },
];

const DashboardScopeSwitcher = ({ value, onChange, className = "" }) => (
  <div
    className={`dashboard-scope-switcher ${className}`.trim()}
    role="group"
    aria-label="Case scope"
    data-testid="dashboard-scope-switcher"
  >
    {OPTIONS.map((option) => (
      <button
        key={option.id}
        type="button"
        className={`dashboard-scope-switcher__btn ${value === option.id ? "is-active" : ""}`.trim()}
        aria-pressed={value === option.id}
        data-testid={`dashboard-scope-${option.id}`}
        onClick={() => onChange(option.id)}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export default DashboardScopeSwitcher;