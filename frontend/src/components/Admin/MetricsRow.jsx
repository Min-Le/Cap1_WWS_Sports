import React from 'react';

const MetricCard = ({ title, value, delta, positive }) => (
  <div className="bg-white p-4 rounded shadow-sm flex-1 border">
    <div className="text-sm text-gray-500">{title}</div>
    <div className="text-2xl font-bold mt-2 text-gray-800">{value}</div>
    <div className={`text-sm mt-2 ${positive ? 'text-emerald-600' : 'text-rose-600'}`}>{delta}</div>
  </div>
);

const MetricsRow = () => {
  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      <MetricCard title="Total Followers" value="30.654" delta="+12.08% than last week" positive />
      <MetricCard title="Total Likes" value="120.356" delta="-1.02% than last week" />
      <MetricCard title="Total Comment" value="5.460" delta="+25.02% than last week" positive />
      <MetricCard title="Total Saved" value="80.925" delta="-10.06% than last week" />
    </div>
  );
};

export default MetricsRow;
