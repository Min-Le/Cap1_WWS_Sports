import React from 'react';
import MetricsRow from '../../components/Admin/MetricsRow';
import OverviewChart from '../../components/Admin/OverviewChart';
import DonutChart from '../../components/Admin/DonutChart';
import PopularPostsTable from '../../components/Admin/PopularPostsTable';

const AdminDashboard = () => {
  return (
    <div>
      <MetricsRow />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="col-span-2">
          <OverviewChart />
        </div>
        <div>
          <DonutChart />
        </div>
      </div>

      <PopularPostsTable />
    </div>
  )
}

export default AdminDashboard;
