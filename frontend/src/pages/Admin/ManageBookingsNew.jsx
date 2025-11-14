import React, { useState, useEffect } from 'react';
import { Search, Calendar, Clock, Users, Zap, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { API_BASE_URL } from '../../config/apiConfig';
import 'date-fns/locale/vi';

const fetchBookings = async ({ region = null, status = null, search = null, page = 1, limit = 20 } = {}) => {
  try {
    const token = localStorage.getItem('authToken');
    const params = new URLSearchParams();
    if (region && region !== 'All') params.set('region', region);
    if (status && status !== 'all') params.set('status', status);
    if (search) params.set('search', search);
    params.set('page', String(page));
    params.set('limit', String(limit));

    const resp = await fetch(`${API_BASE_URL}/bookings/admin/list?${params.toString()}`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : ''
      }
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`API error ${resp.status}: ${txt}`);
    }

    const json = await resp.json();
    return json;
  } catch (err) {
    console.error('fetchBookings API error', err);
    return { success: false, message: err.message };
  }
};

// areas will be loaded from backend
// const regionsList = ['All', 'Hanoi', 'Ho Chi Minh', 'Da Nang', 'Hue'];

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

const ManageBookingsNew = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [areas, setAreas] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRegion, setFilterRegion] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [savingStatus, setSavingStatus] = useState({});

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetchBookings({ region: filterRegion, status: filterStatus, search, page: currentPage, limit: itemsPerPage });
        if (res && res.success) {
          // Map backend booking shape to frontend-friendly shape
          const mapped = (res.data || []).map(b => {
            const start = b.StartTime ? new Date(b.StartTime) : null;
            const end = b.EndTime ? new Date(b.EndTime) : null;
            return {
              id: b.BookingID || b.BookingId || b.BookingID,
              fieldId: b.FieldID || b.FieldId || (b.Field && b.Field.FieldID) || b.FieldID,
              customerId: b.CustomerID || b.CustomerId,
              userName: b.FullName || b.Username || (b.customer && b.customer.full_name) || '',
              sportType: b.SportName || (b.field && b.field.sport) || '',
              region: b.AreaName || b.area || (b.field && b.field.area) || '',
              startTimeISO: b.StartTime,
              endTimeISO: b.EndTime,
              status: b.Status || b.status,
              deposit: b.Deposit || 0,
              totalAmount: b.TotalAmount || 0,
              raw: b
            };
          });

          setBookings(mapped);
        } else {
          setBookings([]);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [filterRegion, filterStatus, search, currentPage]);

  const changeBookingStatus = async (bookingId, newStatus, invoiceId) => {
    const token = localStorage.getItem('authToken');
    try {
      setSavingStatus(s => ({ ...s, [bookingId]: true }));
      const resp = await fetch(`${API_BASE_URL}/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ status: newStatus, invoiceId })
      });

      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`Status update failed: ${resp.status} ${txt}`);
      }

      const json = await resp.json();
      if (json && json.success) {
        // reload current page of bookings
        const res = await fetchBookings({ region: filterRegion, status: filterStatus, search, page: currentPage, limit: itemsPerPage });
        if (res && res.success) {
          const mapped = (res.data || []).map(b => {
            const start = b.StartTime ? new Date(b.StartTime) : null;
            const end = b.EndTime ? new Date(b.EndTime) : null;
            return {
              id: b.BookingID || b.BookingId || b.BookingID,
              fieldId: b.FieldID || b.FieldId || (b.Field && b.Field.FieldID) || b.FieldID,
              customerId: b.CustomerID || b.CustomerId,
              userName: b.FullName || b.Username || (b.customer && b.customer.full_name) || '',
              sportType: b.SportName || (b.field && b.field.sport) || '',
              region: b.AreaName || b.area || (b.field && b.field.area) || '',
              startTimeISO: b.StartTime,
              endTimeISO: b.EndTime,
              status: b.Status || b.status,
              deposit: b.Deposit || 0,
              totalAmount: b.TotalAmount || 0,
              raw: b
            };
          });
          setBookings(mapped);
        }
      } else {
        throw new Error(json.message || 'Unknown error');
      }
    } catch (err) {
      console.error('Change status error', err);
      alert('Could not change status: ' + (err.message || 'error'));
    } finally {
      setSavingStatus(s => ({ ...s, [bookingId]: false }));
    }
  };

  // load areas for the Area dropdown
  useEffect(() => {
    const loadAreas = async () => {
      try {
        const resp = await fetch(`${API_BASE_URL}/areas`);
        if (!resp.ok) return setAreas([]);
        const json = await resp.json();
        if (json && json.success && Array.isArray(json.data)) {
          setAreas(json.data);
        } else if (Array.isArray(json)) {
          setAreas(json);
        }
      } catch (err) {
        console.error('Failed to load areas', err);
        setAreas([]);
      }
    };
    loadAreas();
  }, []);

  const formatDateTime = (iso) => {
    if (!iso) return '';
    try { return format(new Date(iso), 'dd/MM/yyyy HH:mm'); } catch { return iso; }
  };

  // Bookings are loaded server-side with region filter; still apply client-side status & search
  const filtered = bookings.filter(b => {
    const matchesStatus = filterStatus === 'all' || (b.status || '').toString().toLowerCase() === (filterStatus || '').toString().toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [b.userName, b.sportType, String(b.fieldId), String(b.customerId), String(b.id)].some(x => (x||'').toString().toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const totalBookings = bookings.length;
  const totalDeposits = bookings.reduce((s, b) => s + (Number(b.deposit) || 0), 0);
  const totalRevenue = bookings.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);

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
            <h1 className="text-4xl font-bold text-gray-900">Manage Bookings</h1>
            <p className="text-gray-500 mt-1">Filter by area, view booking details and financials</p>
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
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-600">Area</label>
              <select className="px-4 py-2 border rounded-xl" value={filterRegion} onChange={e => { setFilterRegion(e.target.value); setCurrentPage(1); }}>
                <option value={`All`}>All</option>
                {areas.map(a => (
                  <option key={a.AreaID || a.id || a.areaId || a.AreaId} value={a.AreaName || a.areaName || a.name}>{a.AreaName || a.areaName || a.name}</option>
                ))}
              </select>
            </div>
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
                      <td className="px-4 py-3">{formatDateTime(b.startTimeISO)}</td>
                      <td className="px-4 py-3">{formatDateTime(b.endTimeISO)}</td>
                      <td className="px-4 py-3">${b.deposit}</td>
                      <td className="px-4 py-3">${b.totalAmount}</td>
                      <td className="px-4 py-3 flex items-center gap-2">
                        <StatusBadge status={b.status} />
                        <select
                          disabled={!!savingStatus[b.id]}
                          value={b.status || 'Pending'}
                          onChange={e => {
                            const newStatus = e.target.value;
                            const invoiceId = b.raw && (b.raw.InvoiceID || b.raw.invoiceId || b.raw.InvoiceID);
                            if (!window.confirm(`Change status of booking #${b.id} to ${newStatus}?`)) return;
                            changeBookingStatus(b.id, newStatus, invoiceId);
                          }}
                          className="px-3 py-1 border rounded-md text-sm"
                        >
                          {['Pending','Confirmed','Completed','Cancelled','Refunded'].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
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

export default ManageBookingsNew;
