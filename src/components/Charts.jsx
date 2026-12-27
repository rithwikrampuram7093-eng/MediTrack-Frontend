const DONUT_COLORS = ['#0f766e', '#1d4ed8', '#15803d', '#b91c1c', '#d97706', '#64748b'];

export function BarTrendChart({ title, subtitle, data = [], color = '#0f766e' }) {
  if (!data.length) {
    return (
      <div className="card chart-card">
        <h3 className="chart-title">{title}</h3>
        {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        <p className="empty-copy chart-empty">No data available for this range.</p>
      </div>
    );
  }

  const maxValue = Math.max(...data.map((item) => Number(item.value) || 0), 1);
  const barWidth = Math.max(16, Math.min(38, Math.floor(380 / data.length) - 6));
  const gap = 8;
  const chartWidth = Math.max(320, data.length * (barWidth + gap) + 24);
  const chartHeight = 170;
  const baseline = 138;

  return (
    <div className="card chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title">{title}</h3>
          {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="chart-svg-wrap">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="chart-svg"
          role="img"
          aria-label={title}
        >
          <line x1="12" y1={baseline} x2={chartWidth - 12} y2={baseline} stroke="#e2e8f0" strokeWidth="1" />
          {data.map((item, idx) => {
            const val = Number(item.value) || 0;
            const barH = Math.max(val > 0 ? 4 : 0, Math.round((val / maxValue) * 106));
            const x = 14 + idx * (barWidth + gap);
            const y = baseline - barH;
            const shortLabel = String(item.label || '').length > 7
              ? String(item.label).slice(5)
              : String(item.label || '');
            return (
              <g key={`${item.label}-${idx}`}>
                <title>{`${item.label}: ${val}`}</title>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx="4"
                  fill={color}
                  opacity="0.9"
                />
                <text
                  x={x + barWidth / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#475569"
                  fontWeight="600"
                >
                  {val}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={baseline + 15}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#64748b"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function HorizontalBarChart({ title, subtitle, data = [], valueKey = 'visits', secondaryKey = 'patients' }) {
  if (!data.length) {
    return (
      <div className="card chart-card">
        <h3 className="chart-title">{title}</h3>
        {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        <p className="empty-copy chart-empty">No department data available yet.</p>
      </div>
    );
  }

  const maxValue = Math.max(...data.map((item) => Number(item[valueKey]) || 0), 1);

  return (
    <div className="card chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title">{title}</h3>
          {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="hbar-list">
        {data.map((item, idx) => {
          const val = Number(item[valueKey]) || 0;
          const secondary = secondaryKey ? Number(item[secondaryKey]) || 0 : null;
          const pct = Math.max(val > 0 ? 4 : 0, Math.round((val / maxValue) * 100));
          return (
            <div className="hbar-row" key={`${item.label}-${idx}`}>
              <div className="hbar-meta">
                <span className="hbar-label">{item.label}</span>
                <span className="hbar-value tabular-nums">
                  {val} {valueKey}
                  {secondary !== null ? ` · ${secondary} patients` : ''}
                </span>
              </div>
              <div className="hbar-track">
                <div
                  className="hbar-fill"
                  style={{ width: `${pct}%`, background: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DonutChart({ title, subtitle, data = [] }) {
  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  if (!data.length || total === 0) {
    return (
      <div className="card chart-card">
        <h3 className="chart-title">{title}</h3>
        {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        <p className="empty-copy chart-empty">No appointment status data available yet.</p>
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div className="card chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title">{title}</h3>
          {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="donut-layout">
        <svg viewBox="0 0 150 150" className="donut-svg" role="img" aria-label={title}>
          <circle cx="75" cy="75" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="20" />
          {data.map((item, idx) => {
            const val = Number(item.value) || 0;
            const dash = (val / total) * circumference;
            const currentOffset = offsetAcc;
            offsetAcc += dash;
            return (
              <circle
                key={`${item.label}-${idx}`}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                strokeWidth="20"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 75 75)"
              >
                <title>{`${item.label}: ${val} (${Math.round((val / total) * 100)}%)`}</title>
              </circle>
            );
          })}
          <text x="75" y="72" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f172a">
            {total}
          </text>
          <text x="75" y="88" textAnchor="middle" fontSize="10" fill="#64748b">
            total
          </text>
        </svg>
        <ul className="donut-legend">
          {data.map((item, idx) => {
            const val = Number(item.value) || 0;
            const pct = Math.round((val / total) * 100);
            return (
              <li key={`${item.label}-${idx}`}>
                <span
                  className="legend-dot"
                  style={{ background: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                />
                <span className="legend-label">{item.label}</span>
                <span className="legend-value tabular-nums">
                  {val} ({pct}%)
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
