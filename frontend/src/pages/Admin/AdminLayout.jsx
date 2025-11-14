import React, { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import AdminSidebar from '../../components/Admin/AdminSidebar';
import AdminHeader from '../../components/Admin/AdminHeader';
import useAuth from '../../hooks/useAuth';

const AdminLayout = () => {
  const { activeRole } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      // if the current activeRole does not include admin, block rendering and redirect
      if (!activeRole || activeRole !== 'admin') {
        // preserve behavior similar to logout/login: redirect using replace
        try { navigate('/', { replace: true }); } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
  }, [activeRole, navigate]);
  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Left sidebar */}
      <AdminSidebar />

      {/* Main content area */}
      <div className="flex-1 min-h-screen">
        <AdminHeader />

        <main className="p-6 max-w-6xl mx-auto">
          <div className="bg-white rounded-md p-6 shadow">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
