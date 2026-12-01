import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ModusWcButton, ModusWcIcon } from "@trimble-oss/moduswebcomponents-react";
import Navbar from "../../components/common/Navbar/Navbar";
import {
  Donut, AreaChart, HBars, StackedBars, Heatmap, Gauge,
} from "../../components/charts/Charts";
import "../../components/charts/Charts.css";
import { computeAnalytics, buildSampleRows, STATUS_GROUPS, MIN_REAL_ROWS } from "./analyticsUtils";
import {
  ANALYTICS_ROWS_KEY,
  ANALYTICS_SOURCE_ROWS_KEY,
  ANALYTICS_SCOPE_KEY,
} from "../HomePage/components/Dashboard/components/AnalyticsStrip/AnalyticsStrip";
import {
  applyDashboardScope,
  DASHBOARD_SCOPES,
} from "../HomePage/components/Dashboard/utils/dashboardScopeUtils";
import { useAccountDisplay } from "../../hooks/useAccountDisplay/useAccountDisplay";
import { buildScopeInsight } from "../HomePage/components/Dashboard/utils/scopeInsights";
import { dashboardColumns } from "../HomePage/components/Dashboard/data/dashboardColumns";
import { useTablePreferences } from "../HomePage/components/Dashboard/hooks/useTablePreferences";
import "./AnalyticsPage.css";

const loadStored = () => {
  try {
    const source = JSON.parse(sessionStorage.getItem(ANALYTICS_SOURCE_ROWS_KEY) || "[]");
    const fallback = JSON.parse(sessionStorage.getItem(ANALYTICS_ROWS_KEY) || "[]");
    const sourceRows = Array.isArray(source) && source.length ? source : fallback;
    const scope = sessionStorage.getItem(ANALYTICS_SCOPE_KEY);
    return {
      sourceRows: Array.isArray(sourceRows) ? sourceRows : [],
      scope:
        scope === DASHBOARD_SCOPES.COMPANY ? DASHBOARD_SCOPES.COMPANY : DASHBOARD_SCOPES.ME,
    };
  } catch {
    return { sourceRows: [], scope: DASHBOARD_SCOPES.ME };
  }
};

const Card = ({ title, subtitle, children, span = 1 }) => (
  <section className="an-card" style={{ gridColumn: `span ${span}` }}>
    <header>
      <h3>{title}</h3>
      {subtitle && <p>{subtitle}</p>}
    </header>
    {children}
  </section>
);

const Stat = ({ label, value, sub, tone }) => (
  <div className={`an-stat ${tone ? `an-stat--${tone}` : ""}`}>
    <span className="an-stat-label">{label}</span>
    <span className="an-stat-value">{value}</span>
    {sub && <span className="an-stat-sub">{sub}</span>}
  </div>
);

const AnalyticsPage = () => {
  const navigate = useNavigate();
  const tablePrefs = useTablePreferences(dashboardColumns);
  const { companyName, companyFallbackLabel } = useAccountDisplay();
  const stored = useMemo(loadStored, []);
  const dashboardScope = tablePrefs.prefs.dashboardScope || stored.scope || DASHBOARD_SCOPES.ME;

  const scopedRows = useMemo(() => {
    if (!stored.sourceRows.length) return [];
    return applyDashboardScope(stored.sourceRows, dashboardScope);
  }, [stored.sourceRows, dashboardScope]);

  const isSample = scopedRows.length < MIN_REAL_ROWS;
  const a = useMemo(
    () => computeAnalytics(isSample ? buildSampleRows() : scopedRows),
    [scopedRows, isSample]
  );
  const statusSegments = STATUS_GROUPS.map((g) => ({ ...g, value: a.byGroup[g.key] }));
  const insight = buildScopeInsight(a, dashboardScope, isSample ? [] : scopedRows);
  const heroViewLabel =
    dashboardScope === DASHBOARD_SCOPES.COMPANY
      ? `${companyName || companyFallbackLabel} view`
      : "My cases view";

  return (
    <div className="an-page">
      <Navbar />
      <main className="an-container">
        <div className="an-topbar">
          <ModusWcButton
            size="sm"
            variant="borderless"
            color="primary"
            ariaLabel="Back to Dashboard"
            onButtonClick={() => navigate("/home")}
          >
            <ModusWcIcon name="chevron_left" />
            Back to Dashboard
          </ModusWcButton>
          {isSample && (
            <span className="an-sample" title="The table has too few loaded cases, so demo data is shown.">
              Showing sample data
            </span>
          )}
        </div>

        <div className="an-hero">
          <div>
            <h1>Case analytics</h1>
            <p>
              {isSample
                ? "Insights from sample data"
                : `${heroViewLabel} · ${a.total} cases from your dashboard load`}
            </p>
            {insight && <p className="an-scope-insight">{insight}</p>}
          </div>
          <div className="an-stats">
            <Stat label="Total cases" value={a.total} />
            <Stat label="Open" value={a.open} sub={`${a.byGroup.progress} in progress`} />
            <Stat label="Needs attention" value={a.byGroup.attention} tone={a.byGroup.attention ? "danger" : ""} />
            <Stat label="Avg. age of open" value={`${a.avgOpenAge.toFixed(1)} d`} />
          </div>
        </div>

        <div className="an-grid">
          <Card title="Status breakdown" subtitle="Where every case stands today">
            <div className="an-donut-row">
              <Donut size={170} thickness={24} segments={statusSegments} centerValue={a.total} centerLabel="cases" />
              <ul className="an-legend">
                {statusSegments.map((s) => (
                  <li key={s.key}>
                    <i style={{ background: s.color }} />
                    <span>{s.label}</span>
                    <b>{s.value}</b>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Resolution rate" subtitle="Resolved vs. submitted cases">
            <div className="an-center"><Gauge value={a.resolutionRate} size={220} label="resolved" /></div>
          </Card>

          <Card title="Open case aging" subtitle="How long open cases have waited">
            <HBars
              color="#0063a3"
              data={a.aging.map((x, i) => ({ ...x, color: ["#1e8a44", "#0063a3", "#fbad26", "#dc362e"][i] }))}
            />
          </Card>

          <Card
            title="Submission trend"
            subtitle={`Cases per week, last 12 weeks${a.trendPct === null ? "" : ` · ${a.trendPct >= 0 ? "▲" : "▼"} ${Math.abs(a.trendPct)}% vs prior 4 weeks`}`}
            span={2}
          >
            <AreaChart data={a.weekly} />
          </Card>

          <Card title="Top products" subtitle="Most frequent part numbers">
            <HBars data={a.topParts} color="#6a6e79" />
          </Card>

          <Card title="Request types by status" subtitle="Mix of outcomes per request type" span={2}>
            <StackedBars data={a.typeStack} />
            <ul className="an-legend an-legend--inline">
              {STATUS_GROUPS.map((g) => (
                <li key={g.key}><i style={{ background: g.color }} />{g.label}</li>
              ))}
            </ul>
          </Card>

          <Card title="Top requesters" subtitle="Who raises the most cases">
            <HBars data={a.topRequesters} color="#0063a3" />
          </Card>

          <Card title="Activity heatmap" subtitle="Daily submissions, last 12 weeks (darker = more)" span={2}>
            <Heatmap days={a.days} />
          </Card>

          <Card title="Waiting longest" subtitle="Oldest open cases">
            {a.oldestOpen.length === 0 ? (
              <span className="an-empty">Nothing open 🎉</span>
            ) : (
              <ol className="an-oldest">
                {a.oldestOpen.map((r) => (
                  <li key={r.caseNumber}>
                    <span>
                      <b>{r.caseNumber}</b>
                      <small>{r.subject}</small>
                    </span>
                    <em>{r.age} d</em>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AnalyticsPage;