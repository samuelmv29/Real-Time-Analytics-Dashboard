import React from 'react';

export default function ExportButtons({ onExportCSV, onExportJSON, eventCount }) {
  return (
    <div className="export-buttons">
      <button className="btn btn-sm btn-primary" onClick={onExportCSV} disabled={eventCount === 0}>
        Export CSV ({eventCount})
      </button>
      <button className="btn btn-sm btn-primary" onClick={onExportJSON}>
        Export JSON
      </button>
    </div>
  );
}
