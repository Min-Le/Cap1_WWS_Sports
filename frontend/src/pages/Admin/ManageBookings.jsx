import React from 'react';

// Temporary minimal placeholder for ManageBookings to ensure project compiles.
// We'll restore the full implementation after verifying this fixes the duplication issue.

const ManageBookings = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Manage Bookings (placeholder)</h1>
      <p className="mt-2 text-sm text-gray-600">Temporary placeholder to clear duplicate-content errors.</p>
    </div>
  );
};

export default ManageBookings;
import React, { useState, useEffect } from 'react';
import { Search, Calendar, Clock, Users, Zap, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import 'date-fns/locale/vi';

const fetchBookings = async () => {
  return {
    success: true,
    data: [
      { id: 1, fieldId: 'F-1001', customerId: 'C-900', userName: 'Long', sportType: 'Soccer', region: 'Hanoi', date: '2024-05-15', startTime: '10:00', endTime: '12:00', status: 'confirmed', deposit: 50, totalAmount: 150 },
      { id: 2, fieldId: 'F-1002', customerId: 'C-901', userName: 'Tuan', sportType: 'Soccer', region: 'Ho Chi Minh', date: '2024-05-15', startTime: '10:00', endTime: '12:00', status: 'confirmed', deposit: 30, totalAmount: 120 },
      { id: 3, fieldId: 'F-2001', customerId: 'C-902', userName: 'Ngan', sportType: 'Soccer', region: 'Da Nang', date: '2024-05-16', startTime: '14:00', endTime: '15:00', status: 'pending', deposit: 10, totalAmount: 60 }
    ]
  };
};

const regionsList = ['All', 'Hanoi', 'Ho Chi Minh', 'Da Nang', 'Hue'];

const StatusBadge = ({ status }) => {
  const s = status?.toLowerCase?.() || '';
  if (s === 'confirmed') return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-green-100 text-green-700">{status}</span>;
  if (s === 'pending') return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-yellow-100 text-yellow-700">{status}</span>;
  if (s === 'completed') return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-blue-100 text-blue-700">{status}</span>;
  return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-gray-100 text-gray-700">{status}</span>;
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className={`${color} rounded-xl p-4 text-white shadow-lg`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm opacity-90">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <Icon size={32} className="opacity-30" />
    </div>
  </div>
);

const ManageBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRegion, setFilterRegion] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => { (async () => { setLoading(true); try { const r = await fetchBookings(); if(r.success) setBookings(r.data); } catch(e){console.error(e);} finally{setLoading(false);} })(); }, []);

  const formatDateTime = (date, time) => {
    const [h, m] = time.split(':');
    const d = new Date(date);
    d.setHours(parseInt(h, 10), parseInt(m, 10));
    return format(d, 'dd/MM/yyyy HH:mm');
  };

  const filtered = bookings.filter(b => {
    const matchesRegion = filterRegion === 'All' || b.region === filterRegion;
    const matchesStatus = filterStatus === 'all' || b.status.toLowerCase() === filterStatus.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [b.userName, b.sportType, b.fieldId, b.customerId, String(b.id)].some(x => (x||'').toLowerCase().includes(q));
    return matchesRegion && matchesStatus && matchesSearch;
  });

  const totalBookings = bookings.length;
  const totalDeposits = bookings.reduce((s, b) => s + (b.deposit || 0), 0);
  const totalRevenue = bookings.reduce((s, b) => s + (b.totalAmount || 0), 0);

  const statsData = [
    { icon: Zap, label: 'Total Bookings', value: totalBookings, color: 'bg-gradient-to-br from-blue-500 to-blue-600' },
    { icon: Clock, label: 'Total Deposits', value: `$${totalDeposits}`, color: 'bg-gradient-to-br from-yellow-500 to-yellow-600' },
    { icon: Calendar, label: 'Total Revenue', value: `$${totalRevenue}`, color: 'bg-gradient-to-br from-green-500 to-green-600' }
  ];

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const startIdx = (currentPage - 1) * itemsPerPage;
  const pageItems = filtered.slice(startIdx, startIdx + itemsPerPage);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center">
            <MapPin size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Manage Bookings (All Regions)</h1>
            <p className="text-gray-500 mt-1">Filter by region, view booking details and financials</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {statsData.map((s, i) => <StatCard key={i} {...s} />)}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
              <input className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl" placeholder="🔍 Search by user, field ID, customer ID, sport..." value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} />
            </div>
            <select className="px-4 py-2 border rounded-xl" value={filterRegion} onChange={e => { setFilterRegion(e.target.value); setCurrentPage(1); }}>
              {regionsList.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <div className="flex gap-2">
              {['All','Pending','Confirmed','Completed'].map(s => (
                <button key={s} onClick={() => { setFilterStatus(s.toLowerCase()); setCurrentPage(1); }} className={`px-4 py-2 rounded-xl font-semibold ${filterStatus === s.toLowerCase() ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white' : 'bg-gray-100'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📅 Booking ID</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏷️ Field ID</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🆔 Customer ID</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">👤 User</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📍 Region</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏃 Sport Type</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ Start Time</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ End Time</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">💰 Deposit</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">💵 Total</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">✅ Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11} className="px-6 py-12 text-center">Loading...</td>
                  </tr>
                ) : pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-6 py-12 text-center">No bookings found for current filters</td>
                  </tr>
                ) : (
                  pageItems.map((b, idx) => (
                    <tr key={b.id} className={`border-b ${idx%2===0?'bg-white':'bg-gray-50'}`}>
                      <td className="px-4 py-3 font-semibold">#{b.id}</td>
                      <td className="px-4 py-3">{b.fieldId}</td>
                      <td className="px-4 py-3">{b.customerId}</td>
                      <td className="px-4 py-3 flex items-center gap-2"><Users size={14} className="text-blue-500"/>{b.userName}</td>
                      <td className="px-4 py-3">{b.region}</td>
                      <td className="px-4 py-3">{b.sportType}</td>
                      <td className="px-4 py-3">{formatDateTime(b.date, b.startTime)}</td>
                      <td className="px-4 py-3">{formatDateTime(b.date, b.endTime)}</td>
                      <td className="px-4 py-3">${b.deposit}</td>
                      <td className="px-4 py-3">${b.totalAmount}</td>
                      <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t-2 border-gray-200 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-600">Showing <strong>{startIdx+1}</strong> to <strong>{Math.min(startIdx+itemsPerPage, filtered.length)}</strong> of <strong>{filtered.length}</strong></div>
              <div className="flex gap-2 flex-wrap justify-center">
                <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage===1} className="px-4 py-2 border rounded-lg">← Prev</button>
                {Array.from({length: totalPages}).map((_,i) => (
                  <button key={i} onClick={() => setCurrentPage(i+1)} className={`px-3 py-2 rounded-lg ${currentPage===i+1?'bg-gradient-to-r from-blue-600 to-blue-700 text-white':'border-2 border-gray-300 text-gray-700'}`}>{i+1}</button>
                ))}
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage===totalPages} className="px-4 py-2 border rounded-lg">Next →</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageBookings;
import React, { useState, useEffect } from 'react';
import { Search, Calendar, Clock, Users, Zap, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import 'date-fns/locale/vi';

const fetchBookings = async () => {
  return {
    success: true,
    data: [
      { id: 1, fieldId: 'F-1001', customerId: 'C-900', userName: 'Long', sportType: 'Soccer', region: 'Hanoi', date: '2024-05-15', startTime: '10:00', endTime: '12:00', status: 'confirmed', deposit: 50, totalAmount: 150 },
      { id: 2, fieldId: 'F-1002', customerId: 'C-901', userName: 'Tuan', sportType: 'Soccer', region: 'Ho Chi Minh', date: '2024-05-15', startTime: '10:00', endTime: '12:00', status: 'confirmed', deposit: 30, totalAmount: 120 },
      { id: 3, fieldId: 'F-2001', customerId: 'C-902', userName: 'Ngan', sportType: 'Soccer', region: 'Da Nang', date: '2024-05-16', startTime: '14:00', endTime: '15:00', status: 'pending', deposit: 10, totalAmount: 60 }
    ]
  };
};

const regionsList = ['All', 'Hanoi', 'Ho Chi Minh', 'Da Nang', 'Hue'];

const StatusBadge = ({ status }) => {
  const s = status?.toLowerCase?.() || '';
  if (s === 'confirmed') return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-green-100 text-green-700">{status}</span>;
  if (s === 'pending') return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-yellow-100 text-yellow-700">{status}</span>;
  if (s === 'completed') return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-blue-100 text-blue-700">{status}</span>;
  return <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-gray-100 text-gray-700">{status}</span>;
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className={`${color} rounded-xl p-4 text-white shadow-lg`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm opacity-90">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <Icon size={32} className="opacity-30" />
    </div>
  </div>
);

const ManageBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRegion, setFilterRegion] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => { (async () => { setLoading(true); try { const r = await fetchBookings(); if(r.success) setBookings(r.data); } catch(e){console.error(e);} finally{setLoading(false);} })(); }, []);

  const formatDateTime = (date, time) => {
    const [h, m] = time.split(':');
    const d = new Date(date);
    d.setHours(parseInt(h, 10), parseInt(m, 10));
    return format(d, 'dd/MM/yyyy HH:mm');
  };

  const filtered = bookings.filter(b => {
    const matchesRegion = filterRegion === 'All' || b.region === filterRegion;
    const matchesStatus = filterStatus === 'all' || b.status.toLowerCase() === filterStatus.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [b.userName, b.sportType, b.fieldId, b.customerId, String(b.id)].some(x => (x||'').toLowerCase().includes(q));
    return matchesRegion && matchesStatus && matchesSearch;
  });

  const totalBookings = bookings.length;
  const totalDeposits = bookings.reduce((s, b) => s + (b.deposit || 0), 0);
  const totalRevenue = bookings.reduce((s, b) => s + (b.totalAmount || 0), 0);

  const statsData = [
    { icon: Zap, label: 'Total Bookings', value: totalBookings, color: 'bg-gradient-to-br from-blue-500 to-blue-600' },
    { icon: Clock, label: 'Total Deposits', value: `$${totalDeposits}`, color: 'bg-gradient-to-br from-yellow-500 to-yellow-600' },
    { icon: Calendar, label: 'Total Revenue', value: `$${totalRevenue}`, color: 'bg-gradient-to-br from-green-500 to-green-600' }
  ];

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const startIdx = (currentPage - 1) * itemsPerPage;
  const pageItems = filtered.slice(startIdx, startIdx + itemsPerPage);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center">
            <MapPin size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Manage Bookings (All Regions)</h1>
            <p className="text-gray-500 mt-1">Filter by region, view booking details and financials</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {statsData.map((s, i) => <StatCard key={i} {...s} />)}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
              <input className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl" placeholder="🔍 Search by user, field ID, customer ID, sport..." value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} />
            </div>
            <select className="px-4 py-2 border rounded-xl" value={filterRegion} onChange={e => { setFilterRegion(e.target.value); setCurrentPage(1); }}>
              {regionsList.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <div className="flex gap-2">
              {['All','Pending','Confirmed','Completed'].map(s => (
                <button key={s} onClick={() => { setFilterStatus(s.toLowerCase()); setCurrentPage(1); }} className={`px-4 py-2 rounded-xl font-semibold ${filterStatus === s.toLowerCase() ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white' : 'bg-gray-100'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📅 Booking ID</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏷️ Field ID</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🆔 Customer ID</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">👤 User</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📍 Region</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏃 Sport Type</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ Start Time</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ End Time</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">💰 Deposit</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">💵 Total</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">✅ Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11} className="px-6 py-12 text-center">Loading...</td>
                  </tr>
                ) : pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-6 py-12 text-center">No bookings found for current filters</td>
                  </tr>
                ) : (
                  pageItems.map((b, idx) => (
                    <tr key={b.id} className={`border-b ${idx%2===0?'bg-white':'bg-gray-50'}`}>
                      <td className="px-4 py-3 font-semibold">#{b.id}</td>
                      <td className="px-4 py-3">{b.fieldId}</td>
                      <td className="px-4 py-3">{b.customerId}</td>
                      <td className="px-4 py-3 flex items-center gap-2"><Users size={14} className="text-blue-500"/>{b.userName}</td>
                      <td className="px-4 py-3">{b.region}</td>
                      <td className="px-4 py-3">{b.sportType}</td>
                      <td className="px-4 py-3">{formatDateTime(b.date, b.startTime)}</td>
                      <td className="px-4 py-3">{formatDateTime(b.date, b.endTime)}</td>
                      <td className="px-4 py-3">${b.deposit}</td>
                      <td className="px-4 py-3">${b.totalAmount}</td>
                      <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t-2 border-gray-200 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-600">Showing <strong>{startIdx+1}</strong> to <strong>{Math.min(startIdx+itemsPerPage, filtered.length)}</strong> of <strong>{filtered.length}</strong></div>
              <div className="flex gap-2 flex-wrap justify-center">
                <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage===1} className="px-4 py-2 border rounded-lg">← Prev</button>
                {Array.from({length: totalPages}).map((_,i) => (
                  <button key={i} onClick={() => setCurrentPage(i+1)} className={`px-3 py-2 rounded-lg ${currentPage===i+1?'bg-gradient-to-r from-blue-600 to-blue-700 text-white':'border-2 border-gray-300 text-gray-700'}`}>{i+1}</button>
                ))}
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage===totalPages} className="px-4 py-2 border rounded-lg">Next →</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageBookings;
import React, { useState, useEffect } from 'react';
import { Search, Calendar, Clock, Users, Zap, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import 'date-fns/locale/vi';

// Mock API - Replace with actual API call
const fetchBookings = async () => {
  return { success: true, data: [
    { id: 1, fieldId: 'F-1001', customerId: 'C-900', userName: "Long", sportType: "Soccer", region: 'Hanoi', date: "2024-05-15", startTime: "10:00", endTime: "12:00", status: "confirmed", deposit: 50, totalAmount: 150 },
    { id: 2, fieldId: 'F-1002', customerId: 'C-901', userName: "Tuan", sportType: "Soccer", region: 'Ho Chi Minh', date: "2024-05-15", startTime: "10:00", endTime: "12:00", status: "confirmed", deposit: 30, totalAmount: 120 },
    { id: 3, fieldId: 'F-2001', customerId: 'C-902', userName: "Ngan", sportType: "Soccer", region: 'Da Nang', date: "2024-05-16", startTime: "14:00", endTime: "15:00", status: "pending", deposit: 10, totalAmount: 60 },
    { id: 4, fieldId: 'F-3005', customerId: 'C-903', userName: "Lan", sportType: "Soccer", region: 'Hanoi', date: "2024-05-17", startTime: "14:00", endTime: "15:00", status: "pending", deposit: 20, totalAmount: 80 },
    { id: 5, fieldId: 'F-4007', customerId: 'C-904', userName: "Hong", sportType: "Badminton", region: 'Hue', date: "2024-05-18", startTime: "09:00", endTime: "10:00", status: "completed", deposit: 0, totalAmount: 40 },
    { id: 6, fieldId: 'F-5002', customerId: 'C-905', userName: "Hai Son", sportType: "Pickleball", region: 'Ho Chi Minh', date: "2024-05-18", startTime: "09:00", endTime: "11:00", status: "completed", deposit: 70, totalAmount: 210 }
  ]};
};

const regionsList = [
  'All', 'Hanoi', 'Ho Chi Minh', 'Da Nang', 'Hue', 'Can Tho', 'Hai Phong'
];

const StatusBadge = ({ status }) => {
  const getStatusStyle = (status) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return 'bg-green-100 text-green-700 border-l-4 border-green-500';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700 border-l-4 border-yellow-500';
      case 'completed':
        return 'bg-blue-100 text-blue-700 border-l-4 border-blue-500';
      default:
        return 'bg-gray-100 text-gray-700 border-l-4 border-gray-500';
    }
  };

  return (
    <span className={`px-3 py-1 rounded-lg text-sm font-semibold capitalize ${getStatusStyle(status)} transition`}>
      {status}
    </span>
  );
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className={`${color} rounded-xl p-4 text-white shadow-lg`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm opacity-90">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <Icon size={32} className="opacity-30" />
    </div>
  </div>
);

const ManageBookings = () => {
  const [bookings, setBookings] = useState([]);
  import React, { useState, useEffect } from 'react';
  import { Search, Calendar, Clock, Users, Zap, MapPin } from 'lucide-react';
  import { format } from 'date-fns';
  import 'date-fns/locale/vi';

  // Mock API - Replace with actual API call
  const fetchBookings = async () => {
    return { success: true, data: [
      { id: 1, fieldId: 'F-1001', customerId: 'C-900', userName: "Long", sportType: "Soccer", region: 'Hanoi', date: "2024-05-15", startTime: "10:00", endTime: "12:00", status: "confirmed", deposit: 50, totalAmount: 150 },
      { id: 2, fieldId: 'F-1002', customerId: 'C-901', userName: "Tuan", sportType: "Soccer", region: 'Ho Chi Minh', date: "2024-05-15", startTime: "10:00", endTime: "12:00", status: "confirmed", deposit: 30, totalAmount: 120 },
      { id: 3, fieldId: 'F-2001', customerId: 'C-902', userName: "Ngan", sportType: "Soccer", region: 'Da Nang', date: "2024-05-16", startTime: "14:00", endTime: "15:00", status: "pending", deposit: 10, totalAmount: 60 },
      { id: 4, fieldId: 'F-3005', customerId: 'C-903', userName: "Lan", sportType: "Soccer", region: 'Hanoi', date: "2024-05-17", startTime: "14:00", endTime: "15:00", status: "pending", deposit: 20, totalAmount: 80 },
      { id: 5, fieldId: 'F-4007', customerId: 'C-904', userName: "Hong", sportType: "Badminton", region: 'Hue', date: "2024-05-18", startTime: "09:00", endTime: "10:00", status: "completed", deposit: 0, totalAmount: 40 },
      { id: 6, fieldId: 'F-5002', customerId: 'C-905', userName: "Hai Son", sportType: "Pickleball", region: 'Ho Chi Minh', date: "2024-05-18", startTime: "09:00", endTime: "11:00", status: "completed", deposit: 70, totalAmount: 210 }
    ]};
  };

  const regionsList = [
    'All', 'Hanoi', 'Ho Chi Minh', 'Da Nang', 'Hue', 'Can Tho', 'Hai Phong'
  ];

  const StatusBadge = ({ status }) => {
    const getStatusStyle = (status) => {
      switch (status.toLowerCase()) {
        case 'confirmed':
          return 'bg-green-100 text-green-700 border-l-4 border-green-500';
        case 'pending':
          return 'bg-yellow-100 text-yellow-700 border-l-4 border-yellow-500';
        case 'completed':
          return 'bg-blue-100 text-blue-700 border-l-4 border-blue-500';
        default:
          return 'bg-gray-100 text-gray-700 border-l-4 border-gray-500';
      }
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-sm font-semibold capitalize ${getStatusStyle(status)} transition`}>
        {status}
      </span>
    );
  };

  const StatCard = ({ icon: Icon, label, value, color }) => (
    <div className={`${color} rounded-xl p-4 text-white shadow-lg`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm opacity-90">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <Icon size={32} className="opacity-30" />
      </div>
    </div>
  );

  const ManageBookings = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterRegion, setFilterRegion] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    useEffect(() => {
      loadBookings();
    }, []);

    const loadBookings = async () => {
      setLoading(true);
      try {
        const response = await fetchBookings();
        if (response.success) {
          setBookings(response.data);
        }
      } catch (error) {
        console.error('Error loading bookings:', error);
      } finally {
        setLoading(false);
      }
    };

    const formatDateTime = (date, time) => {
      const [hours, minutes] = time.split(':');
      const dateObj = new Date(date);
      dateObj.setHours(parseInt(hours), parseInt(minutes));
      return format(dateObj, 'dd/MM/yyyy HH:mm');
    };

    const filteredBookings = bookings.filter(booking => {
      const matchesRegion = filterRegion === 'All' || booking.region === filterRegion;
      const matchesStatus = filterStatus === 'all' || booking.status.toLowerCase() === filterStatus.toLowerCase();
      const matchesSearch =
        booking.userName.toLowerCase().includes(search.toLowerCase()) ||
        booking.sportType.toLowerCase().includes(search.toLowerCase()) ||
        booking.id.toString().includes(search) ||
        (booking.fieldId && booking.fieldId.toLowerCase().includes(search.toLowerCase())) ||
        (booking.customerId && booking.customerId.toLowerCase().includes(search.toLowerCase()));

      return matchesRegion && matchesStatus && matchesSearch;
    });

    const totalBookings = bookings.length;
    const totalDeposits = bookings.reduce((s, b) => s + (b.deposit || 0), 0);
    const totalRevenue = bookings.reduce((s, b) => s + (b.totalAmount || 0), 0);

    const statsData = [
      { icon: Zap, label: 'Total Bookings', value: totalBookings, color: 'bg-gradient-to-br from-blue-500 to-blue-600' },
      { icon: Clock, label: 'Total Deposits', value: `$${totalDeposits}`, color: 'bg-gradient-to-br from-yellow-500 to-yellow-600' },
      { icon: Calendar, label: 'Total Revenue', value: `$${totalRevenue}`, color: 'bg-gradient-to-br from-green-500 to-green-600' },
    ];

    const totalPages = Math.ceil(filteredBookings.length / itemsPerPage) || 1;
    const startIdx = (currentPage - 1) * itemsPerPage;
    const paginatedBookings = filteredBookings.slice(startIdx, startIdx + itemsPerPage);

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 p-4 md:p-8">
        <style>{`\n        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }\n        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }\n        .animate-fadeIn { animation: fadeIn 0.3s ease-in; }\n        .animate-slideUp { animation: slideUp 0.3s ease-out; }\n        .hover-lift { transition: all 0.3s; }\n        .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(0,0,0,0.1); }\n      `}</style>

        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6 animate-slideUp">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center">
                <MapPin size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-gray-900">Manage Bookings (All Regions)</h1>
                <p className="text-gray-500 mt-1">Filter by region, view booking details and financials</p>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {statsData.map((stat, idx) => (
              <div key={idx} className="hover-lift">
                <StatCard {...stat} />
              </div>
            ))}
          </div>

          {/* Toolbar */}
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 hover-lift">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="🔍 Search by user, field ID, customer ID, sport..."
                  className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                />
              </div>

              <div className="flex gap-3 items-center">
                <select
                  value={filterRegion}
                  onChange={(e) => { setFilterRegion(e.target.value); setCurrentPage(1); }}
                  className="px-4 py-2 border rounded-xl bg-white"
                >
                  {regionsList.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>

                <div className="flex gap-2">
                  {['All', 'Pending', 'Confirmed', 'Completed'].map((status) => (
                    <button
                      key={status}
                      onClick={() => { setFilterStatus(status.toLowerCase()); setCurrentPage(1); }}
                      className={`px-4 py-2 rounded-xl font-semibold transition ${
                        filterStatus === status.toLowerCase()
                          ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}>
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover-lift">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📅 Booking ID</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏷️ Field ID</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🆔 Customer ID</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">👤 User</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📍 Region</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏃 Sport Type</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ Start Time</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ End Time</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">💰 Deposit</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">💵 Total</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">✅ Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce"></div>
                          <div className="w-4 h-4 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-4 h-4 bg-blue-300 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          <span className="text-gray-600 font-medium">Loading...</span>
                        </div>
                      </td>
                    </tr>
                  ) : paginatedBookings.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center">
                        <div className="text-gray-400">
                          <Calendar size={48} className="mx-auto mb-3 opacity-30" />
                          <p className="text-lg font-medium">No bookings found for current filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedBookings.map((booking, idx) => (
                      <tr
                        key={booking.id}
                        className={`border-b transition-all hover:bg-blue-50 ${
                          idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">#{booking.id}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{booking.fieldId}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{booking.customerId}</td>
                        <td className="px-4 py-3 text-sm text-gray-700 flex items-center gap-2">
                          <Users size={14} className="text-blue-500" /> {booking.userName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{booking.region}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{booking.sportType}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatDateTime(booking.date, booking.startTime)}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatDateTime(booking.date, booking.endTime)}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">${booking.deposit}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">${booking.totalAmount}</td>
                        <td className="px-4 py-3 text-sm"><StatusBadge status={booking.status} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t-2 border-gray-200 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-sm text-gray-600 font-medium">
                  Showing <span className="font-bold text-blue-600">{startIdx + 1}</span> to <span className="font-bold text-blue-600">{Math.min(startIdx + itemsPerPage, filteredBookings.length)}</span> of <span className="font-bold text-blue-600">{filteredBookings.length}</span> results
                </div>
                <div className="flex gap-2 flex-wrap justify-center">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition font-semibold"
                  >
                    ← Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-2 rounded-lg transition font-semibold ${
                        currentPage === page
                          ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                          : 'border-2 border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}>
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition font-semibold"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  export default ManageBookings;
      <Icon size={32} className="opacity-30" />
    </div>
  </div>
);

const ManageBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const response = await fetchBookings();
      if (response.success) {
        setBookings(response.data);
      }
    } catch (error) {
      console.error('Error loading bookings:', error);
      toast.error('Error loading bookings');
    } finally {
      setLoading(false);
    }
  };

  const filteredBookings = bookings.filter(booking => {
    const matchesSearch = 
      booking.userName.toLowerCase().includes(search.toLowerCase()) ||
      booking.sportType.toLowerCase().includes(search.toLowerCase()) ||
      booking.id.toString().includes(search);
    
    if (filter === 'all') return matchesSearch;
    return matchesSearch && booking.status.toLowerCase() === filter.toLowerCase();
  });

  const formatDateTime = (date, time) => {
    const [hours, minutes] = time.split(':');
    const dateObj = new Date(date);
    dateObj.setHours(parseInt(hours), parseInt(minutes));
    return format(dateObj, 'dd/MM/yyyy HH:mm');
  };

  const statsData = [
    { icon: Zap, label: 'Total Bookings', value: bookings.length, color: 'bg-gradient-to-br from-blue-500 to-blue-600' },
    { icon: Clock, label: 'Pending', value: bookings.filter(b => b.status === 'pending').length, color: 'bg-gradient-to-br from-yellow-500 to-yellow-600' },
    { icon: Calendar, label: 'Confirmed', value: bookings.filter(b => b.status === 'confirmed').length, color: 'bg-gradient-to-br from-green-500 to-green-600' },
  ];

  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginatedBookings = filteredBookings.slice(startIdx, startIdx + itemsPerPage);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 p-4 md:p-8">
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.3s ease-in; }
        .animate-slideUp { animation: slideUp 0.3s ease-out; }
        .hover-lift { transition: all 0.3s; }
        .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(0,0,0,0.1); }
      `}</style>

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 animate-slideUp">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center">
              <Calendar size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-gray-900">Manage Bookings</h1>
              <p className="text-gray-500 mt-1">Track and manage all sport facility bookings</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {statsData.map((stat, idx) => (
            <div key={idx} className="hover-lift">
              <StatCard {...stat} />
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 hover-lift">
          <div className="flex flex-col gap-4">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="🔍 Search bookings..."
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap gap-3">
              {['All', 'Pending', 'Confirmed', 'Completed'].map((status) => (
                <button
                  key={status}
                  onClick={() => {
                    setFilter(status.toLowerCase());
                    setCurrentPage(1);
                  }}
                  className={`px-6 py-2.5 rounded-xl font-semibold transition transform ${
                    filter === status.toLowerCase()
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover-lift">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📅 Booking ID</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">👤 User</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏃 Sport Type</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ Start Time</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">⏱️ End Time</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">✅ Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce"></div>
                        <div className="w-4 h-4 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-4 h-4 bg-blue-300 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <span className="text-gray-600 font-medium">Loading...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="text-gray-400">
                        <Calendar size={48} className="mx-auto mb-3 opacity-30" />
                        <p className="text-lg font-medium">No bookings found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedBookings.map((booking, idx) => (
                    <tr
                      key={booking.id}
                      className={`border-b transition-all hover:bg-blue-50 ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">#{booking.id}</td>
                      <td className="px-6 py-4 text-sm text-gray-700 flex items-center gap-2">
                        <Users size={16} className="text-blue-500" /> {booking.userName}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{booking.sportType}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDateTime(booking.date, booking.startTime)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDateTime(booking.date, booking.endTime)}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <StatusBadge status={booking.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t-2 border-gray-200 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-600 font-medium">
                Showing <span className="font-bold text-blue-600">{startIdx + 1}</span> to{' '}
                <span className="font-bold text-blue-600">{Math.min(startIdx + itemsPerPage, filteredBookings.length)}</span> of{' '}
                <span className="font-bold text-blue-600">{filteredBookings.length}</span> results
              </div>
              <div className="flex gap-2 flex-wrap justify-center">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition font-semibold"
                >
                  ← Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-2 rounded-lg transition font-semibold ${
                      currentPage === page
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                        : 'border-2 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition font-semibold"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageBookings;