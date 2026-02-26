import React, { memo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { CHART_COLORS } from '../lib/constants';

function TopCategories({ data, title, onBarClick }) {
  if (!data || data.length === 0) return null;

  return (
    <div className="chart-card">
      <h3 className="chart-title">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={data.slice(0, 8)}
          layout="vertical"
          margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2d3e" horizontal={false} />
          <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} />
          <YAxis
            type="category"
            dataKey="name"
            stroke="#64748b"
            tick={{ fontSize: 11 }}
            width={100}
          />
          <Tooltip
            contentStyle={{
              background: '#1e1e2e',
              border: '1px solid #334155',
              borderRadius: 8,
              color: '#e2e8f0',
            }}
          />
          <Bar
            dataKey="count"
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
            cursor="pointer"
            onClick={(entry) => onBarClick?.(entry)}
          >
            {data.slice(0, 8).map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default memo(TopCategories);
