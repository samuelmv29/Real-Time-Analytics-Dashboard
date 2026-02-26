import React from 'react';

function Card({ label, value, unit, trend }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value">
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </div>
      {trend != null && (
        <div className={`metric-trend ${trend >= 0 ? 'trend-up' : 'trend-down'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
        </div>
      )}
    </div>
  );
}

export default function MetricCards({ metrics, totalIngested }) {
  if (!metrics) return null;

  return (
    <div className="metric-cards">
      <Card label="Events/sec" value={metrics.eps} />
      <Card label="Total Events" value={metrics.totalEvents.toLocaleString()} />
      <Card
        label="Error Rate"
        value={(metrics.errorRate * 100).toFixed(1)}
        unit="%"
      />
      <Card label="P50 Latency" value={metrics.p50Latency} unit="ms" />
      <Card label="P95 Latency" value={metrics.p95Latency} unit="ms" />
      <Card label="P99 Latency" value={metrics.p99Latency} unit="ms" />
      <Card label="Avg Latency" value={metrics.avgLatency} unit="ms" />
      <Card label="Total Ingested" value={(totalIngested || 0).toLocaleString()} />
    </div>
  );
}
