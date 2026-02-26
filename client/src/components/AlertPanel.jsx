import React, { useState } from 'react';

export default function AlertPanel({ alerts, onAcknowledge }) {
  const [showAll, setShowAll] = useState(false);

  if (!alerts || alerts.length === 0) return null;

  const unacked = alerts.filter(a => !a.acknowledged);
  const displayed = showAll ? alerts : unacked;

  return (
    <div className="alert-panel">
      <div className="alert-panel-header">
        <h3>
          Alerts
          {unacked.length > 0 && (
            <span className="alert-badge">{unacked.length}</span>
          )}
        </h3>
        <button className="btn btn-sm btn-ghost" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Unacked only' : 'Show all'}
        </button>
      </div>
      <div className="alert-list">
        {displayed.length === 0 && (
          <div className="alert-empty">No unacknowledged alerts</div>
        )}
        {displayed.map(alert => (
          <div
            key={alert.id}
            className={`alert-item ${alert.acknowledged ? 'alert-acked' : 'alert-active'}`}
          >
            <div className="alert-message">{alert.message}</div>
            <div className="alert-meta">
              <span>Value: {alert.value}</span>
              <span>Threshold: {alert.threshold}</span>
              <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
            </div>
            {!alert.acknowledged && (
              <button
                className="btn btn-sm btn-primary"
                onClick={() => onAcknowledge(alert.id)}
              >
                Acknowledge
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
