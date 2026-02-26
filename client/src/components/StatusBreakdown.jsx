import React, { memo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { STATUS_COLORS } from '../lib/constants';

function StatusBreakdown({ data, onSliceClick }) {
  if (!data || data.length === 0) return null;

  return (
    <div className="chart-card">
      <h3 className="chart-title">Status Breakdown</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={3}
            isAnimationActive={false}
            cursor="pointer"
            onClick={(entry) => onSliceClick?.(entry.name)}
          >
            {data.map((entry) => (
              <Cell
                key={entry.name}
                fill={STATUS_COLORS[entry.name] || '#64748b'}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: '#1e1e2e',
              border: '1px solid #334155',
              borderRadius: 8,
              color: '#e2e8f0',
            }}
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 12, color: '#94a3b8' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default memo(StatusBreakdown);
