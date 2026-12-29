import { useState } from "react";
import { RefreshCw, TrendingUp } from "lucide-react";
import { money } from "../../utils/format";

/**
 * Analytics Section 1: Sales KPIs, interactive SVG trend chart, and daily revenue breakdown.
 */
export default function AnalyticsRevenueCard({
  period,
  onPeriodChange,
  loading,
  error,
  revenueData,
  onRefresh,
}) {
  const points = Array.isArray(revenueData.chartData)
    ? revenueData.chartData.slice(-14)
    : [];
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const maxDailyRevenue = Math.max(
    1,
    ...points.map((point) => Number(point.revenue || 0)),
  );
  const activePoint =
    hoveredIndex !== null && points[hoveredIndex]
      ? points[hoveredIndex]
      : points.at(-1) || null;

  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h2>Sales &amp; Revenue Analytics</h2>
          <p>Track revenue performance, order volume, and top sellers.</p>
        </div>

        <div className="toolbar-actions">
          <select
            value={period}
            onChange={(event) => onPeriodChange(event.target.value)}
            aria-label="Analytics period"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="1y">Last 1 Year</option>
          </select>

          <button
            type="button"
            className="text-button"
            disabled={loading}
            onClick={onRefresh}
          >
            <RefreshCw size={15} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="table-message">
          {error}
        </p>
      )}

      <div className="mini-kpi-grid">
        <div className="mini-kpi-card">
          <span>Period Revenue</span>
          <strong>{money(revenueData.summary.totalRevenue)}</strong>
        </div>
        <div className="mini-kpi-card">
          <span>Completed Orders</span>
          <strong>{revenueData.summary.totalOrders}</strong>
        </div>
        <div className="mini-kpi-card">
          <span>Average Order Value</span>
          <strong>{money(revenueData.summary.averageOrderValue)}</strong>
        </div>
      </div>

      {points.length > 0 ? (
        <div className="revenue-chart-wrap">
          {activePoint && (
            <div className="revenue-tooltip-bar" aria-live="polite">
              <span>{activePoint.date}</span>
              <strong>
                {money(activePoint.revenue)} ({activePoint.orders} orders)
              </strong>
            </div>
          )}

          <div
            className="revenue-svg-scroll"
            role="img"
            aria-label="Daily revenue column chart"
          >
            <svg
              viewBox={`0 0 ${Math.max(points.length * 44, 220)} 150`}
              className="revenue-svg-chart"
            >
              {points.map((point, idx) => {
                const barHeight = Math.max(
                  8,
                  Math.round(
                    (Number(point.revenue || 0) / maxDailyRevenue) * 105,
                  ),
                );
                const x = idx * 44 + 10;
                const y = 120 - barHeight;
                const isActive =
                  hoveredIndex === idx ||
                  (hoveredIndex === null && idx === points.length - 1);

                return (
                  <g
                    key={point.date}
                    tabIndex={0}
                    className="revenue-svg-bar-group"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onFocus={() => setHoveredIndex(idx)}
                    aria-label={`${point.date}: ${money(point.revenue)} across ${point.orders} orders`}
                  >
                    <rect
                      x={x}
                      y={y}
                      width="26"
                      height={barHeight}
                      rx="6"
                      className={
                        isActive
                          ? "revenue-svg-bar is-active"
                          : "revenue-svg-bar"
                      }
                    />
                    <text
                      x={x + 13}
                      y="138"
                      textAnchor="middle"
                      className="revenue-svg-label"
                    >
                      {String(point.date).slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="revenue-bars">
            {points.map((point) => {
              const widthPercent = Math.max(
                4,
                Math.round(
                  (Number(point.revenue || 0) / maxDailyRevenue) * 100,
                ),
              );

              return (
                <div className="revenue-bar-row" key={point.date}>
                  <span className="revenue-date">{point.date}</span>
                  <div className="revenue-track">
                    <div
                      className="revenue-fill"
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                  <span className="revenue-value">
                    {money(point.revenue)} ({point.orders})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        !loading && (
          <div className="empty-state">
            <TrendingUp size={28} />
            <p>No daily revenue points for this period.</p>
          </div>
        )
      )}
    </section>
  );
}
