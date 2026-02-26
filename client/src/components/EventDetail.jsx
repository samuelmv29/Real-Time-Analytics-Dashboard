import React from 'react';

export default function EventDetail({ event, onClose }) {
  if (!event) return null;

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer" onClick={e => e.stopPropagation()}>
        <div className="drawer-header">
          <h3>Event Detail</h3>
          <button className="btn btn-sm btn-ghost" onClick={onClose}>✕</button>
        </div>
        <div className="drawer-body">
          {Object.entries(event).map(([key, val]) => (
            <div key={key} className="detail-row">
              <span className="detail-key">{key}</span>
              <span className="detail-value">
                {key === 'timestamp'
                  ? new Date(val).toISOString()
                  : typeof val === 'object'
                    ? JSON.stringify(val)
                    : String(val)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
