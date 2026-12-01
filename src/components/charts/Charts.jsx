import { useEffect, useState } from "react";

/** Tiny dependency-free SVG charts. All animate in on mount. */
const useMounted = () => {
  const [m, setM] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setM(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return m;
};

export const Donut = ({ segments, size = 140, thickness = 18, centerValue, centerLabel }) => {
  const mounted = useMounted();
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Status breakdown">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f1f6" strokeWidth={thickness} />
      {segments.map((s) => {
        const len = (s.value / total) * c;
        const el = (
          <circle
            key={s.label}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={thickness}
            strokeDasharray={`${mounted ? Math.max(len - 2, 0) : 0} ${c}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: "stroke-dasharray 0.9s cubic-bezier(.2,.8,.2,1)" }}
          >
            <title>{`${s.label}: ${s.value}`}</title>
          </circle>
        );
        offset += len;
        return el;
      })}
      {centerValue !== undefined && (
        <>
          <text x="50%" y="50%" textAnchor="middle" dy="0.1em" fontSize={size * 0.22} fontWeight="700" fill="#252a2e">
            {centerValue}
          </text>
          <text x="50%" y="50%" textAnchor="middle" dy={size * 0.2} fontSize={size * 0.085} fill="#6a6e79">
            {centerLabel}
          </text>
        </>
      )}
    </svg>
  );
};

export const AreaChart = ({ data, width = 560, height = 180, color = "#0063a3" }) => {
  const mounted = useMounted();
  const pad = { l: 28, r: 8, t: 12, b: 24 };
  const max = Math.max(...data.map((d) => d.value), 1);
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const pts = data.map((d, i) => [pad.l + (i / Math.max(data.length - 1, 1)) * iw, pad.t + ih - (d.value / max) * ih]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${pts.at(-1)[0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z`;
  const id = `ag-${color.replace("#", "")}`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Volume trend">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={pad.l} x2={width - pad.r} y1={pad.t + ih * (1 - f)} y2={pad.t + ih * (1 - f)} stroke="#e9eaf0" />
          <text x={pad.l - 6} y={pad.t + ih * (1 - f) + 3} fontSize="9" textAnchor="end" fill="#6a6e79">
            {Math.round(max * f)}
          </text>
        </g>
      ))}
      <g style={{ opacity: mounted ? 1 : 0, transition: "opacity 0.8s ease" }}>
        <path d={area} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#fff" stroke={color} strokeWidth="2">
            <title>{`${data[i].label}: ${data[i].value}`}</title>
          </circle>
        ))}
      </g>
      {data.map((d, i) =>
        i % 2 === 0 ? (
          <text key={i} x={pts[i][0]} y={height - 6} fontSize="9" textAnchor="middle" fill="#6a6e79">
            {d.label}
          </text>
        ) : null
      )}
    </svg>
  );
};

export const Sparkline = ({ values, width = 120, height = 36, color = "#0063a3" }) => {
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / Math.max(values.length - 1, 1)) * width},${height - 3 - (v / max) * (height - 6)}`);
  return (
    <svg width={width} height={height} aria-hidden="true">
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
};

export const HBars = ({ data, color = "#0063a3" }) => {
  const mounted = useMounted();
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="hbars">
      {data.map((d) => (
        <div className="hbars-row" key={d.label}>
          <span className="hbars-label" title={d.label}>{d.label}</span>
          <div className="hbars-track">
            <div
              className="hbars-fill"
              style={{ width: mounted ? `${(d.value / max) * 100}%` : 0, background: d.color || color }}
            />
          </div>
          <span className="hbars-value">{d.value}</span>
        </div>
      ))}
      {data.length === 0 && <span className="hbars-empty">No data</span>}
    </div>
  );
};

export const StackedBars = ({ data }) => {
  const mounted = useMounted();
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="hbars">
      {data.map((d) => (
        <div className="hbars-row" key={d.label}>
          <span className="hbars-label" title={d.label}>{d.label}</span>
          <div className="hbars-track hbars-stack" style={{ width: "100%" }}>
            <div className="hbars-stack-inner" style={{ width: mounted ? `${(d.value / max) * 100}%` : 0 }}>
              {d.parts.filter((p) => p.value).map((p) => (
                <div key={p.key} style={{ flex: p.value, background: p.color }} title={`${p.label}: ${p.value}`} />
              ))}
            </div>
          </div>
          <span className="hbars-value">{d.value}</span>
        </div>
      ))}
    </div>
  );
};

/** GitHub-style calendar heatmap. `days` ordered oldest -> newest, length multiple of 7. */
export const Heatmap = ({ days, color = [0, 99, 163] }) => {
  const max = Math.max(...days.map((d) => d.value), 1);
  const weeks = days.length / 7;
  const cell = 16;
  const gap = 3;
  return (
    <svg viewBox={`0 0 ${weeks * (cell + gap)} ${7 * (cell + gap)}`} width="100%" role="img" aria-label="Daily activity heatmap">
      {days.map((d, i) => {
        const w = Math.floor(i / 7);
        const dow = i % 7;
        const a = d.value ? 0.18 + 0.82 * (d.value / max) : 0;
        return (
          <rect
            key={i}
            x={w * (cell + gap)}
            y={dow * (cell + gap)}
            width={cell}
            height={cell}
            rx="3"
            fill={a ? `rgba(${color.join(",")},${a})` : "#f1f1f6"}
          >
            <title>{`${new Date(d.t).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${d.value}`}</title>
          </rect>
        );
      })}
    </svg>
  );
};

export const Gauge = ({ value, size = 140, color = "#1e8a44", label }) => {
  const mounted = useMounted();
  const r = size / 2 - 14;
  const c = Math.PI * r;
  return (
    <svg width={size} height={size / 2 + 20} viewBox={`0 0 ${size} ${size / 2 + 20}`} role="img" aria-label={label}>
      <path d={`M14,${size / 2} A${r},${r} 0 0 1 ${size - 14},${size / 2}`} fill="none" stroke="#f1f1f6" strokeWidth="14" strokeLinecap="round" />
      <path
        d={`M14,${size / 2} A${r},${r} 0 0 1 ${size - 14},${size / 2}`}
        fill="none"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={`${mounted ? (value / 100) * c : 0} ${c}`}
        style={{ transition: "stroke-dasharray 1s cubic-bezier(.2,.8,.2,1)" }}
      />
      <text x="50%" y={size / 2 - 4} textAnchor="middle" fontSize={size * 0.22} fontWeight="700" fill="#252a2e">{value}%</text>
      <text x="50%" y={size / 2 + 14} textAnchor="middle" fontSize="11" fill="#6a6e79">{label}</text>
    </svg>
  );
};
