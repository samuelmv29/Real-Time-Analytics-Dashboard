import React from 'react';
import MetricCards from './MetricCards';
import ThroughputChart from './ThroughputChart';
import TopCategories from './TopCategories';
import StatusBreakdown from './StatusBreakdown';
import EventsTable from './EventsTable';
import EventDetail from './EventDetail';
import AlertPanel from './AlertPanel';

export default function Dashboard({
  data,
  windowMetrics,
  filteredEvents,
  selectedEvent,
  onSelectEvent,
  onAcknowledge,
  onFilterByStatus,
  onFilterByEndpoint,
}) {
  if (!data) {
    return (
      <div className="dashboard-empty">
        <div className="spinner" />
        <p>Waiting for data...</p>
      </div>
    );
  }

  const unackedAlerts = data.alerts?.filter(a => !a.acknowledged) || [];

  return (
    <div className="dashboard">
      {unackedAlerts.length > 0 && (
        <div className="alert-banner">
          <span className="alert-banner-icon">⚠</span>
          <span>{unackedAlerts[unackedAlerts.length - 1]?.message}</span>
          <span className="alert-banner-count">{unackedAlerts.length} active</span>
        </div>
      )}

      <MetricCards metrics={windowMetrics} totalIngested={data.totalIngested} />

      <div className="charts-row">
        <ThroughputChart data={data.throughputTimeline} />
        <TopCategories
          data={data.topEndpoints}
          title="Top Endpoints"
          onBarClick={(entry) => onFilterByEndpoint?.(entry.name)}
        />
      </div>

      <div className="charts-row">
        <TopCategories
          data={data.topRegions}
          title="Top Regions"
        />
        <StatusBreakdown
          data={data.statusBreakdown}
          onSliceClick={onFilterByStatus}
        />
      </div>

      <EventsTable events={filteredEvents} onSelect={onSelectEvent} />

      <AlertPanel alerts={data.alerts} onAcknowledge={onAcknowledge} />

      <EventDetail event={selectedEvent} onClose={() => onSelectEvent(null)} />
    </div>
  );
}
