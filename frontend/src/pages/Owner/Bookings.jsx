import React, { useState, useEffect, useCallback } from 'react';
import { bookingAPI } from '../../utils/api';
import Loading from '../../components/Shared/Loading';
import toast from 'react-hot-toast';
import moment from 'moment';

const OwnerBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [showCancelledModal, setShowCancelledModal] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    cancelled: 0,
    totalRevenue: 0
  });
  const [pendingBookings, setPendingBookings] = useState([]);
  const [cancelledBookings, setCancelledBookings] = useState([]);

  const loadBookings = useCallback(async (bypassCache = false) => {
    setLoading(true);
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const res = await bookingAPI.getFacilityBookings(params, bypassCache);
      
      if (res && res.success && Array.isArray(res.data)) {
        setBookings(res.data);
        
        // Calculate stats
        const total = res.data.length;
        const pendingList = res.data.filter(b => b.Status === 'Pending');
        const confirmedList = res.data.filter(b => b.Status === 'Confirmed');
        const cancelledList = res.data.filter(b => b.Status === 'Cancelled');
        const totalRevenue = confirmedList.reduce((sum, b) => sum + (parseFloat(b.TotalAmount) || 0), 0);
        
        setStats({ 
          total, 
          pending: pendingList.length, 
          confirmed: confirmedList.length, 
          cancelled: cancelledList.length, 
          totalRevenue 
        });
        setPendingBookings(pendingList);
        setCancelledBookings(cancelledList);
      } else {
        setBookings([]);
        toast.error('Không thể tải danh sách đặt sân');
      }
    } catch (err) {
      console.error('Load bookings error:', err);
      toast.error('Lỗi khi tải danh sách đặt sân');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmBooking = async (bookingId) => {
    if (!window.confirm('Xác nhận đơn đặt sân này?')) return;
    try {
      const res = await bookingAPI.confirm(bookingId);
      if (res && res.success) {
        toast.success('Xác nhận đơn đặt sân thành công');
        await loadBookings(true); // Bypass cache to get fresh data
        setShowDetailModal(false);
      } else {
        toast.error(res.message || 'Không thể xác nhận đơn đặt sân');
      }
    } catch (err) {
      console.error('Confirm booking error:', err);
      toast.error('Lỗi khi xác nhận đơn đặt sân');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Hủy đơn đặt sân này?')) return;
    try {
      const res = await bookingAPI.cancel(bookingId);
      if (res && res.success) {
        toast.success('Hủy đơn đặt sân thành công');
        await loadBookings(true); // Bypass cache to get fresh data
        setShowDetailModal(false);
      } else {
        toast.error(res.message || 'Không thể hủy đơn đặt sân');
      }
    } catch (err) {
      console.error('Cancel booking error:', err);
      toast.error('Lỗi khi hủy đơn đặt sân');
    }
  };

  const viewBookingDetail = (booking) => {
    setSelectedBooking(booking);
    setShowDetailModal(true);
  };

  const formatDateTime = (dateStr) => {
    try {
      return moment(dateStr).format('DD/MM/YYYY HH:mm');
    } catch {
      return dateStr;
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'Pending': { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Chờ xác nhận' },
      'Confirmed': { bg: 'bg-green-100', text: 'text-green-800', label: 'Đã xác nhận' },
      'Cancelled': { bg: 'bg-red-100', text: 'text-red-800', label: 'Đã hủy' },
      'Completed': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Hoàn thành' }
    };
    const s = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
        {s.label}
      </span>
    );
  };

  if (loading) return <Loading />;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Quản lý đặt sân</h2>
        <p className="text-gray-600">Quản lý tất cả đơn đặt sân của cơ sở</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Tổng đơn</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div 
          className="bg-white rounded-lg shadow-sm p-4 cursor-pointer hover:shadow-md transition-shadow relative"
          onClick={() => setShowPendingModal(true)}
        >
          <div className="text-sm text-gray-500">Chờ xác nhận</div>
          <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
          {stats.pending > 0 && (
            <div className="absolute top-2 right-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-500"></span>
              </span>
            </div>
          )}
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Đã xác nhận</div>
          <div className="text-2xl font-bold text-green-600">{stats.confirmed}</div>
        </div>
        <div 
          className="bg-white rounded-lg shadow-sm p-4 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => setShowCancelledModal(true)}
        >
          <div className="text-sm text-gray-500">Đã hủy</div>
          <div className="text-2xl font-bold text-red-600">{stats.cancelled}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Doanh thu</div>
          <div className="text-xl font-bold text-blue-600">{formatCurrency(stats.totalRevenue)}</div>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-gray-700">Trạng thái:</label>
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2 text-sm"
          >
            <option value="all">Tất cả</option>
            <option value="Pending">Chờ xác nhận</option>
            <option value="Confirmed">Đã xác nhận</option>
            <option value="Cancelled">Đã hủy</option>
            <option value="Completed">Hoàn thành</option>
          </select>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {bookings.length === 0 ? (
          <div className="p-8 text-center text-gray-500">Không có đơn đặt sân nào</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mã đơn</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Khách hàng</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cơ sở / Sân</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thời gian</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tổng tiền</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {bookings.map((booking) => (
                  <tr key={booking.BookingID} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{booking.BookingID}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{booking.FullName || booking.Username}</div>
                      <div className="text-sm text-gray-500">{booking.Email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{booking.FacilityName}</div>
                      <div className="text-sm text-gray-500">{booking.FieldName} - {booking.FieldType}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{formatDateTime(booking.StartTime)}</div>
                      <div className="text-sm text-gray-500">đến {formatDateTime(booking.EndTime)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(booking.TotalAmount || 0)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(booking.Status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => viewBookingDetail(booking)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Chi tiết
                        </button>
                        {booking.Status === 'Pending' && (
                          <button
                            onClick={() => handleConfirmBooking(booking.BookingID)}
                            className="text-green-600 hover:text-green-800"
                          >
                            Xác nhận
                          </button>
                        )}
                        {(booking.Status === 'Pending' || booking.Status === 'Confirmed') && (
                          <button
                            onClick={() => handleCancelBooking(booking.BookingID)}
                            className="text-red-600 hover:text-red-800"
                          >
                            Hủy
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending Bookings Modal */}
      {showPendingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Đơn đặt sân chờ xác nhận ({stats.pending})</h3>
                <button
                  onClick={() => setShowPendingModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              {pendingBookings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">Không có đơn nào chờ xác nhận</div>
              ) : (
                <div className="space-y-3">
                  {pendingBookings.map((booking) => (
                    <div key={booking.BookingID} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="font-bold text-gray-900">#{booking.BookingID}</span>
                            <span className="text-sm text-gray-500">{booking.FullName || booking.Username}</span>
                          </div>
                          <div className="text-sm text-gray-600 mb-1">
                            <strong>{booking.FacilityName}</strong> - {booking.FieldName} ({booking.FieldType})
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatDateTime(booking.StartTime)} → {formatDateTime(booking.EndTime)}
                          </div>
                          <div className="text-sm font-medium text-blue-600 mt-1">
                            {formatCurrency(booking.TotalAmount || 0)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setShowPendingModal(false);
                              viewBookingDetail(booking);
                            }}
                            className="px-3 py-2 text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                          >
                            Chi tiết
                          </button>
                          <button
                            onClick={() => handleConfirmBooking(booking.BookingID)}
                            className="px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                          >
                            Xác nhận
                          </button>
                          <button
                            onClick={() => handleCancelBooking(booking.BookingID)}
                            className="px-3 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowPendingModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancelled Bookings Modal */}
      {showCancelledModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Thông báo đơn bị hủy ({stats.cancelled})</h3>
                <button
                  onClick={() => setShowCancelledModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              {cancelledBookings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">Không có đơn nào bị hủy</div>
              ) : (
                <div className="space-y-3">
                  {cancelledBookings.map((booking) => (
                    <div key={booking.BookingID} className="border border-red-200 rounded-lg p-4 bg-red-50">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="font-bold text-gray-900">#{booking.BookingID}</span>
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Đã hủy
                            </span>
                          </div>
                          <div className="text-sm text-gray-700 mb-1">
                            <strong>Khách hàng:</strong> {booking.FullName || booking.Username} ({booking.Email})
                          </div>
                          <div className="text-sm text-gray-700 mb-1">
                            <strong>Cơ sở:</strong> {booking.FacilityName} - {booking.FieldName} ({booking.FieldType})
                          </div>
                          <div className="text-sm text-gray-700 mb-1">
                            <strong>Thời gian:</strong> {formatDateTime(booking.StartTime)} → {formatDateTime(booking.EndTime)}
                          </div>
                          <div className="text-sm font-medium text-gray-900 mt-1">
                            <strong>Tổng tiền:</strong> {formatCurrency(booking.TotalAmount || 0)}
                          </div>
                          {booking.CancelReason && (
                            <div className="mt-2 p-2 bg-white rounded border border-red-200">
                              <div className="text-xs text-gray-500 mb-1">Lý do hủy:</div>
                              <div className="text-sm text-gray-700">{booking.CancelReason}</div>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            setShowCancelledModal(false);
                            viewBookingDetail(booking);
                          }}
                          className="px-3 py-2 text-sm bg-white border border-gray-300 text-gray-700 rounded hover:bg-gray-50"
                        >
                          Chi tiết
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowCancelledModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Chi tiết đơn đặt sân</h3>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mã đơn</label>
                    <div className="text-gray-900">#{selectedBooking.BookingID}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                    <div>{getStatusBadge(selectedBooking.Status)}</div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Khách hàng</label>
                  <div className="text-gray-900">{selectedBooking.FullName || selectedBooking.Username}</div>
                  <div className="text-sm text-gray-500">{selectedBooking.Email}</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cơ sở</label>
                  <div className="text-gray-900">{selectedBooking.FacilityName}</div>
                  <div className="text-sm text-gray-500">{selectedBooking.AreaName}</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sân</label>
                  <div className="text-gray-900">{selectedBooking.FieldName} - {selectedBooking.FieldType}</div>
                  <div className="text-sm text-gray-500">Môn: {selectedBooking.SportName}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Thời gian bắt đầu</label>
                    <div className="text-gray-900">{formatDateTime(selectedBooking.StartTime)}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Thời gian kết thúc</label>
                    <div className="text-gray-900">{formatDateTime(selectedBooking.EndTime)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá thuê/giờ</label>
                    <div className="text-gray-900">{formatCurrency(selectedBooking.RentalPrice || 0)}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tổng tiền</label>
                    <div className="text-gray-900 font-bold">{formatCurrency(selectedBooking.TotalAmount || 0)}</div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                {selectedBooking.Status === 'Pending' && (
                  <button
                    onClick={() => handleConfirmBooking(selectedBooking.BookingID)}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                  >
                    Xác nhận đơn
                  </button>
                )}
                {(selectedBooking.Status === 'Pending' || selectedBooking.Status === 'Confirmed') && (
                  <button
                    onClick={() => handleCancelBooking(selectedBooking.BookingID)}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Hủy đơn
                  </button>
                )}
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerBookings;
