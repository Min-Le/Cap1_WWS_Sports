import React, { useState, useEffect, useCallback } from 'react';
import { bookingAPI } from '../../utils/api';
import Loading from '../../components/Shared/Loading';
import toast from 'react-hot-toast';
import moment from 'moment';
import { AlertCircle, X, Eye, Phone, Mail, MapPin } from 'lucide-react';

const BookingCancellations = () => {
  const [cancelledBookings, setCancelledBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    thisWeek: 0,
    thisMonth: 0
  });

  const loadCancelledBookings = useCallback(async (bypassCache = false) => {
    setLoading(true);
    try {
      const res = await bookingAPI.getFacilityBookings({ status: 'Cancelled' }, bypassCache);
      
      if (res && res.success && Array.isArray(res.data)) {
        // Sort by cancellation time (most recent first)
        const sorted = res.data.sort((a, b) => {
          const timeA = new Date(a.CancelledAt || a.StartTime);
          const timeB = new Date(b.CancelledAt || b.StartTime);
          return timeB - timeA;
        });
        
        setCancelledBookings(sorted);
        
        // Calculate stats
        const todayStart = moment().startOf('day');
        const weekStart = moment().startOf('week');
        const monthStart = moment().startOf('month');
        
        const today = sorted.filter(b => {
          const cancelTime = moment(b.CancelledAt || b.StartTime);
          return cancelTime.isAfter(todayStart);
        }).length;
        
        const thisWeek = sorted.filter(b => {
          const cancelTime = moment(b.CancelledAt || b.StartTime);
          return cancelTime.isAfter(weekStart);
        }).length;
        
        const thisMonth = sorted.filter(b => {
          const cancelTime = moment(b.CancelledAt || b.StartTime);
          return cancelTime.isAfter(monthStart);
        }).length;
        
        setStats({
          total: sorted.length,
          today,
          thisWeek,
          thisMonth
        });
      } else {
        setCancelledBookings([]);
        toast.error('Không thể tải danh sách đơn hủy');
      }
    } catch (err) {
      console.error('Load cancelled bookings error:', err);
      toast.error('Lỗi khi tải danh sách đơn hủy');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCancelledBookings();
  }, [loadCancelledBookings]);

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

  const getTimeAgo = (dateStr) => {
    return moment(dateStr).fromNow();
  };

  if (loading) return <Loading />;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-6 h-6 text-red-600" />
          <h2 className="text-2xl font-bold">Thông báo đơn bị hủy</h2>
        </div>
        <p className="text-gray-600">Danh sách các đơn đặt sân bị khách hàng hủy</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-red-500">
          <div className="text-sm text-gray-500">Tổng đơn hủy</div>
          <div className="text-2xl font-bold text-red-600">{stats.total}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Hôm nay</div>
          <div className="text-2xl font-bold text-gray-900">{stats.today}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Tuần này</div>
          <div className="text-2xl font-bold text-gray-900">{stats.thisWeek}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Tháng này</div>
          <div className="text-2xl font-bold text-gray-900">{stats.thisMonth}</div>
        </div>
      </div>

      {/* Cancelled Bookings List */}
      <div className="bg-white rounded-lg shadow-sm">
        {cancelledBookings.length === 0 ? (
          <div className="p-12 text-center">
            <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Không có đơn nào bị hủy</p>
            <p className="text-gray-400 text-sm mt-2">Tất cả đơn đặt sân đều được xử lý tốt</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {cancelledBookings.map((booking) => (
              <div 
                key={booking.BookingID} 
                className="p-5 hover:bg-red-50 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Left side - Booking info */}
                  <div className="flex-1">
                    <div className="flex items-start gap-4 mb-3">
                      <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                        <AlertCircle className="w-6 h-6 text-red-600" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-lg text-gray-900">#{booking.BookingID}</h3>
                          <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            Đã hủy
                          </span>
                          <span className="text-xs text-gray-500">
                            {getTimeAgo(booking.CancelledAt || booking.StartTime)}
                          </span>
                        </div>

                        {/* Customer info */}
                        <div className="mb-2">
                          <div className="flex items-center gap-2 text-gray-700 mb-1">
                            <span className="font-semibold">{booking.FullName || booking.Username}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Mail className="w-4 h-4" />
                              <span>{booking.Email}</span>
                            </div>
                            {booking.Phone && (
                              <div className="flex items-center gap-1">
                                <Phone className="w-4 h-4" />
                                <span>{booking.Phone}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Facility & Field info */}
                        <div className="mb-2">
                          <div className="flex items-start gap-2 text-sm">
                            <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                            <div>
                              <div className="font-medium text-gray-900">{booking.FacilityName}</div>
                              <div className="text-gray-600">
                                {booking.FieldName} - {booking.FieldType} ({booking.SportName})
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Time & Price */}
                        <div className="flex items-center gap-6 text-sm mb-3">
                          <div>
                            <span className="text-gray-500">Thời gian đặt: </span>
                            <span className="font-medium text-gray-900">
                              {formatDateTime(booking.StartTime)} - {formatDateTime(booking.EndTime)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Tổng tiền: </span>
                            <span className="font-bold text-red-600">
                              {formatCurrency(booking.TotalAmount || 0)}
                            </span>
                          </div>
                        </div>

                        {/* Cancellation Reason */}
                        {booking.CancelReason && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                            <div className="text-xs font-medium text-red-800 mb-1">Lý do hủy:</div>
                            <div className="text-sm text-gray-700">{booking.CancelReason}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right side - Actions */}
                  <div className="flex-shrink-0">
                    <button
                      onClick={() => viewBookingDetail(booking)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                      Chi tiết
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                  <h3 className="text-xl font-bold">Chi tiết đơn bị hủy</h3>
                </div>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mã đơn</label>
                    <div className="text-gray-900 font-bold">#{selectedBooking.BookingID}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      Đã hủy
                    </span>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Thông tin khách hàng</h4>
                  <div className="space-y-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Họ tên</label>
                      <div className="text-gray-900">{selectedBooking.FullName || selectedBooking.Username}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <div className="text-gray-900">{selectedBooking.Email}</div>
                      </div>
                      {selectedBooking.Phone && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                          <div className="text-gray-900">{selectedBooking.Phone}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Thông tin đặt sân</h4>
                  <div className="space-y-2">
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
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Thời gian & Chi phí</h4>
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
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Giá thuê/giờ</label>
                      <div className="text-gray-900">{formatCurrency(selectedBooking.RentalPrice || 0)}</div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tổng tiền</label>
                      <div className="text-gray-900 font-bold text-lg">{formatCurrency(selectedBooking.TotalAmount || 0)}</div>
                    </div>
                  </div>
                </div>

                {selectedBooking.CancelledAt && (
                  <div className="border-t pt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Thời gian hủy</label>
                    <div className="text-gray-900">{formatDateTime(selectedBooking.CancelledAt)}</div>
                    <div className="text-sm text-gray-500">{getTimeAgo(selectedBooking.CancelledAt)}</div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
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

export default BookingCancellations;
