import React from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { useDashboard } from './hooks/useDashboard';
import ConnectionStatus from './components/ConnectionStatus';
import Filters from './components/Filters';
import ExportButtons from './components/ExportButtons';
import Dashboard from './components/Dashboard';

const WS_URL = import.meta.env.DEV
  ? `ws://${window.location.hostname}:3001/ws`
  : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;

export default function App() {
  const { status, data, paused, togglePause, acknowledgeAlert } = useWebSocket(WS_URL);
  const {
    filters, updateFilter, resetFilters,
    filteredEvents, windowMetrics,
    selectedEvent, setSelectedEvent,
    savedViews, saveView, loadView, deleteView,
    exportCSV, exportJSON,
  } = useDashboard(data);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1 className="app-title">
            <span className="title-icon">◈</span>
            Analytics Dashboard
          </h1>
        </div>
        <div className="header-right">
          <ExportButtons
            onExportCSV={exportCSV}
            onExportJSON={exportJSON}
            eventCount={filteredEvents.length}
          />
          <ConnectionStatus
            status={status}
            paused={paused}
            onTogglePause={togglePause}
          />
        </div>
      </header>

      <div className="app-body">
        <aside className="app-sidebar">
          <Filters
            filters={filters}
            onUpdate={updateFilter}
            onReset={resetFilters}
            savedViews={savedViews}
            onSaveView={saveView}
            onLoadView={loadView}
            onDeleteView={deleteView}
          />
        </aside>

        <main className="app-main">
          <Dashboard
            data={data}
            windowMetrics={windowMetrics}
            filteredEvents={filteredEvents}
            selectedEvent={selectedEvent}
            onSelectEvent={setSelectedEvent}
            onAcknowledge={acknowledgeAlert}
            onFilterByStatus={(status) => updateFilter('status', status)}
            onFilterByEndpoint={(ep) => updateFilter('search', ep)}
          />
        </main>
      </div>
    </div>
  );
}
