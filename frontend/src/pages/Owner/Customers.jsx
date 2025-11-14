import React, { useState, useEffect, useCallback } from 'react';
import { customerAPI } from '../../utils/api';
import Loading from '../../components/Shared/Loading';
import toast from 'react-hot-toast';
import moment from 'moment';
import { 
  Users, Search, Eye, X, Calendar, TrendingUp, 
  DollarSign, Phone, Mail, MapPin, User 
} from 'lucide-react';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [customerBookings, setCustomerBookings] = useState([]);
  const [customerStats, setCustomerStats] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  const loadCustomers = useCallback(async (page = 1, search = '') => {
    setLoading(true);
    try {
      const res = await customerAPI.getAll({ 
        search, 
        page, 
        limit: pagination.limit 
      }, true);
      
      if (res && res.success && Array.isArray(res.data)) {
        setCustomers(res.data);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      } else {
        setCustomers([]);
        toast.error('Không thể tải danh sách khách hàng');
      }
    } catch (err) {
      console.error('Load customers error:', err);
      toast.error('Lỗi khi tải danh sách khách hàng');
    } finally {
      setLoading(false);
    }
  }, [pagination.limit]);

  useEffect(() => {
    loadCustomers(1, searchTerm);
  }, []);

  const handleSearch = () => {
    loadCustomers(1, searchTerm);
  };

  const handlePageChange = (newPage) => {
    loadCustomers(newPage, searchTerm);
  };

  const viewCustomerDetail = async (customer) => {
    setSelectedCustomer(customer);
    setShowDetailModal(true);
    setLoadingDetails(true);
    
    try {
      // Load customer bookings and stats
      const [bookingsRes, statsRes] = await Promise.all([
        customerAPI.getBookings(customer.AccountID, { limit: 10 }, true),
        customerAPI.getStats(customer.AccountID, {}, true)
      ]);

      if (bookingsRes && bookingsRes.success) {
        setCustomerBookings(bookingsRes.data || []);
      }

      if (statsRes && statsRes.success) {
        setCustomerStats(statsRes.data || null);
      }
    } catch (err) {
      console.error('Load customer details error:', err);
      toast.error('Lỗi khi tải chi tiết khách hàng');
    } finally {
      setLoadingDetails(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { 
      style: 'currency', 
      currency: 'VND' 
    }).format(amount || 0);
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A';
    return moment(dateStr).format('DD/MM/YYYY HH:mm');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return moment(dateStr).format('DD/MM/YYYY');
  };

  if (loading) return <Loading />;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Users className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold">Quản lý khách hàng</h2>
        </div>
        <p className="text-gray-600">
          Danh sách khách hàng đã đặt sân tại các cơ sở của bạn
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên, email, số điện thoại..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Tìm kiếm
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {customers.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Chưa có khách hàng nào</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Khách hàng
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Liên hệ
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Số lần đặt
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tổng chi tiêu
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Lần đặt gần nhất
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {customers.map((customer) => (
                    <tr key={customer.AccountID} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {customer.AvatarUrl ? (
                            <img
                              src={customer.AvatarUrl}
                              alt={customer.FullName}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <User className="w-6 h-6 text-blue-600" />
                            </div>
                          )}
                          <div>
                            <div className="font-medium text-gray-900">
                              {customer.FullName || customer.Username}
                            </div>
                            <div className="text-sm text-gray-500">
                              @{customer.Username}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <div className="flex items-center gap-1 text-gray-900 mb-1">
                            <Mail className="w-4 h-4 text-gray-400" />
                            {customer.Email}
                          </div>
                          {customer.PhoneNumber && (
                            <div className="flex items-center gap-1 text-gray-600">
                              <Phone className="w-4 h-4 text-gray-400" />
                              {customer.PhoneNumber}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            {customer.TotalBookings} lần
                          </div>
                          <div className="text-xs text-gray-500">
                            <span className="text-green-600">
                              {customer.CompletedBookings} hoàn thành
                            </span>
                            {customer.CancelledBookings > 0 && (
                              <>
                                {' · '}
                                <span className="text-red-600">
                                  {customer.CancelledBookings} hủy
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-green-600">
                          {formatCurrency(customer.TotalSpent)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {formatDate(customer.LastBookingDate)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {moment(customer.LastBookingDate).fromNow()}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => viewCustomerDetail(customer)}
                          className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                        >
                          <Eye className="w-4 h-4" />
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-6 py-4 bg-gray-50 border-t flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Hiển thị {customers.length} / {pagination.total} khách hàng
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                  >
                    Trước
                  </button>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      let pageNum;
                      if (pagination.totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (pagination.page <= 3) {
                        pageNum = i + 1;
                      } else if (pagination.page >= pagination.totalPages - 2) {
                        pageNum = pagination.totalPages - 4 + i;
                      } else {
                        pageNum = pagination.page - 2 + i;
                      }
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`px-4 py-2 border rounded-lg ${
                            pagination.page === pageNum
                              ? 'bg-blue-600 text-white'
                              : 'hover:bg-gray-100'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Customer Detail Modal */}
      {showDetailModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  {selectedCustomer.AvatarUrl ? (
                    <img
                      src={selectedCustomer.AvatarUrl}
                      alt={selectedCustomer.FullName}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                      <User className="w-8 h-8 text-blue-600" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-2xl font-bold">
                      {selectedCustomer.FullName || selectedCustomer.Username}
                    </h3>
                    <p className="text-gray-600">@{selectedCustomer.Username}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {loadingDetails ? (
                <div className="flex items-center justify-center py-12">
                  <Loading />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Contact Info */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">Thông tin liên hệ</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <Mail className="w-5 h-5 text-gray-400" />
                        <div>
                          <div className="text-sm text-gray-500">Email</div>
                          <div className="text-gray-900">{selectedCustomer.Email}</div>
                        </div>
                      </div>
                      {selectedCustomer.PhoneNumber && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-5 h-5 text-gray-400" />
                          <div>
                            <div className="text-sm text-gray-500">Số điện thoại</div>
                            <div className="text-gray-900">{selectedCustomer.PhoneNumber}</div>
                          </div>
                        </div>
                      )}
                      {selectedCustomer.Address && (
                        <div className="flex items-center gap-2 col-span-2">
                          <MapPin className="w-5 h-5 text-gray-400" />
                          <div>
                            <div className="text-sm text-gray-500">Địa chỉ</div>
                            <div className="text-gray-900">{selectedCustomer.Address}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Statistics Cards */}
                  {customerStats && customerStats.summary && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3">Thống kê</h4>
                      <div className="grid grid-cols-4 gap-4">
                        <div className="bg-blue-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-5 h-5 text-blue-600" />
                            <div className="text-sm text-blue-600">Tổng đơn</div>
                          </div>
                          <div className="text-2xl font-bold text-blue-900">
                            {customerStats.summary.TotalBookings}
                          </div>
                        </div>
                        <div className="bg-green-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="w-5 h-5 text-green-600" />
                            <div className="text-sm text-green-600">Hoàn thành</div>
                          </div>
                          <div className="text-2xl font-bold text-green-900">
                            {customerStats.summary.CompletedBookings}
                          </div>
                        </div>
                        <div className="bg-orange-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-5 h-5 text-orange-600" />
                            <div className="text-sm text-orange-600">Chờ xác nhận</div>
                          </div>
                          <div className="text-2xl font-bold text-orange-900">
                            {customerStats.summary.PendingBookings}
                          </div>
                        </div>
                        <div className="bg-red-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <X className="w-5 h-5 text-red-600" />
                            <div className="text-sm text-red-600">Đã hủy</div>
                          </div>
                          <div className="text-2xl font-bold text-red-900">
                            {customerStats.summary.CancelledBookings}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <div className="bg-green-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <DollarSign className="w-5 h-5 text-green-600" />
                            <div className="text-sm text-green-600">Tổng chi tiêu</div>
                          </div>
                          <div className="text-2xl font-bold text-green-900">
                            {formatCurrency(customerStats.summary.TotalSpent)}
                          </div>
                        </div>
                        <div className="bg-blue-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="w-5 h-5 text-blue-600" />
                            <div className="text-sm text-blue-600">Chi tiêu trung bình</div>
                          </div>
                          <div className="text-2xl font-bold text-blue-900">
                            {formatCurrency(customerStats.summary.AvgSpending)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recent Bookings */}
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">Lịch sử đặt sân gần đây</h4>
                    {customerBookings.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">Chưa có đơn đặt sân nào</p>
                    ) : (
                      <div className="space-y-3">
                        {customerBookings.map((booking) => (
                          <div 
                            key={booking.BookingID}
                            className="border rounded-lg p-4 hover:bg-gray-50"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <div className="font-medium text-gray-900">
                                  {booking.FacilityName}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {booking.FieldName} - {booking.FieldType} ({booking.SportName})
                                </div>
                              </div>
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                booking.Status === 'Confirmed' 
                                  ? 'bg-green-100 text-green-800'
                                  : booking.Status === 'Pending'
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {booking.Status === 'Confirmed' ? 'Đã xác nhận' :
                                 booking.Status === 'Pending' ? 'Chờ xác nhận' : 'Đã hủy'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <div className="text-gray-600">
                                {formatDateTime(booking.StartTime)} - {formatDateTime(booking.EndTime)}
                              </div>
                              <div className="font-bold text-green-600">
                                {formatCurrency(booking.TotalAmount)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Monthly Trend Chart */}
                  {customerStats && customerStats.monthlyTrend && customerStats.monthlyTrend.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3">Xu hướng chi tiêu (6 tháng gần nhất)</h4>
                      <div className="space-y-2">
                        {customerStats.monthlyTrend.map((month) => (
                          <div key={month.Month} className="flex items-center gap-3">
                            <div className="w-20 text-sm text-gray-600">{month.Month}</div>
                            <div className="flex-1">
                              <div className="bg-gray-200 rounded-full h-8 overflow-hidden relative">
                                <div 
                                  className="bg-blue-600 h-full rounded-full flex items-center justify-end px-3"
                                  style={{ 
                                    width: `${Math.min(100, (month.MonthlySpent / Math.max(...customerStats.monthlyTrend.map(m => m.MonthlySpent))) * 100)}%` 
                                  }}
                                >
                                  <span className="text-white text-sm font-medium">
                                    {month.BookingCount} đơn
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="w-32 text-right text-sm font-medium text-gray-900">
                              {formatCurrency(month.MonthlySpent)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Modal Footer */}
              <div className="mt-6 flex items-center justify-end">
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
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

export default Customers;
