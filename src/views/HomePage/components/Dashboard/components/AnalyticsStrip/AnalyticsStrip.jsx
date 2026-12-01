import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ModusWcButton, ModusWcIcon, ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { Donut, Sparkline } from "../../../../../../components/charts/Charts";
import {
  computeAnalytics,
  buildSampleRows,
  STATUS_GROUPS,
  MIN_REAL_ROWS,
} from "../../../../../Analytics/analyticsUtils";
import AnimatedMetric from "../AnimatedMetric/AnimatedMetric";
import { DASHBOARD_SCOPES } from "../../utils/dashboardScopeUtils";
import "./AnalyticsStrip.css";

export const ANALYTICS_ROWS_KEY = "tis.analytics.rows";
export const ANALYTICS_SOURCE_ROWS_KEY = "tis.analytics.sourceRows";
export const ANALYTICS_SCOPE_KEY = "tis.analytics.scope";

const Kpi = ({ label, value, hint, tone }) => (
  <div className={`analytics-kpi ${tone ? `analytics-kpi--${tone}` : ""}`}>
    <AnimatedMetric value={value} className="analytics-kpi-value" />
    <span className="analytics-kpi-label">{label}</span>
    {hint && <span className="analytics-kpi-hint">{hint}</span>}
  </div>
);

/** Compact analytics summary shown between the table actions and the table. */
const AnalyticsStrip = ({ rows, sourceRows, dashboardScope = DASHBOARD_SCOPES.ME }) => {
  const navigate = useNavigate();
  const isSample = rows.length < MIN_REAL_ROWS;
  const a = useMemo(() => computeAnalytics(isSample ? buildSampleRows() : rows), [rows, isSample]);
  const openMore = () => {
    try {
      sessionStorage.setItem(ANALYTICS_ROWS_KEY, JSON.stringify(rows));
      sessionStorage.setItem(ANALYTICS_SOURCE_ROWS_KEY, JSON.stringify(sourceRows || rows));
      sessionStorage.setItem(ANALYTICS_SCOPE_KEY, dashboardScope);
    } catch {
      /* best-effort */
    }
    navigate("/analytics");
  };

  return (
    <section className="analytics-strip" aria-label="Analytics summary" data-scope={dashboardScope}>
      <div className="analytics-strip-donut">
        <Donut
          size={72}
          thickness={10}
          segments={STATUS_GROUPS.map((g) => ({ ...g, value: a.byGroup[g.key] }))}
          centerValue={a.total}
          centerLabel="cases"
        />
      </div>
      <Kpi label="Open cases" value={a.open} hint={`${a.byGroup.progress} in progress`} />
      <Kpi
        label="Needs attention"
        value={a.byGroup.attention}
        hint="Awaiting your input"
        tone={a.byGroup.attention ? "danger" : undefined}
      />
      <Kpi label="Resolution rate" value={`${a.resolutionRate}%`} hint="Resolved / submitted" tone="success" />
      <Kpi label="Drafts" value={a.byGroup.draft} hint="Not yet submitted" />
      <div className="analytics-kpi analytics-kpi--trend">
        <Sparkline values={a.weekly.map((w) => w.value)} width={90} />
        <span className="analytics-kpi-hint">
          12-week volume
          {a.trendPct !== null && (
            <b className={a.trendPct >= 0 ? "up" : "down"}>
              {" "}{a.trendPct >= 0 ? "▲" : "▼"} {Math.abs(a.trendPct)}%
            </b>
          )}
        </span>
      </div>
      <div className="analytics-strip-more">
        {isSample && <span className="analytics-sample-chip">Sample data</span>}
        <ModusWcButton size="sm" color="tertiary" variant="borderless" onClick={openMore}>
          <ModusWcTypography size="sm" weight="semibold" color="tertiary">
            More
          </ModusWcTypography>
          <ModusWcIcon name="chevron_right" size="xs" />
        </ModusWcButton>
      </div>
    </section>
  );
};

export default AnalyticsStrip;
