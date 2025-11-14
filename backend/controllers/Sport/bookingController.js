const BookingModel = require('../../models/Sport/Booking');
const InvoiceModel = require('../../models/Sport/Invoice');
const SportFieldModel = require('../../models/Sport/sportField');

/**
 * Create new booking
 */
async function createBooking(req, res) {
  try {
    console.log('📦 Received booking request body:', JSON.stringify(req.body, null, 2));
    console.log('👤 User from token:', req.user);
    
    const { fieldId, startTime, endTime, deposit } = req.body;
    const customerId = req.user?.AccountID;
    
    // Validate required fields
    if (!fieldId || !startTime || !endTime) {
      console.log('❌ Validation failed:', { fieldId, startTime, endTime });
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin bắt buộc: sân, thời gian bắt đầu, thời gian kết thúc'
      });
    }
    
    // Validate time
    const start = new Date(startTime);
    const end = new Date(endTime);
    const now = new Date();
    
    if (start <= now) {
      return res.status(400).json({
        success: false,
        message: 'Thời gian đặt sân phải là trong tương lai'
      });
    }
    
    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'Thời gian kết thúc phải sau thời gian bắt đầu'
      });
    }
    
    // Get field info for pricing
    const fieldResult = await SportFieldModel.getSportFieldById(fieldId);
    if (!fieldResult || !fieldResult.success) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sân'
      });
    }
    
    const field = fieldResult.data;
    
    // Create booking
    const result = await BookingModel.createBooking({
      FieldID: parseInt(fieldId),
      CustomerID: customerId,
      StartTime: startTime,
      EndTime: endTime,
      Deposit: deposit || 0
    });
    
    if (result.success) {
      // Calculate total amount and create invoice
      const calculation = InvoiceModel.calculateBookingAmount(
        startTime, 
        endTime, 
        field.RentalPrice, 
        deposit || 0
      );
      
      const totalAmount = calculation.totalAmount;
      
      // Update TotalAmount in booking record
      const { poolPromise } = require('../../config/db');
      const sql = require('mssql');
      const pool = await poolPromise;
      await pool.request()
        .input('BookingID', sql.Int, result.data.BookingID)
        .input('TotalAmount', sql.Decimal(18, 2), totalAmount)
        .query('UPDATE Booking SET TotalAmount = @TotalAmount WHERE BookingID = @BookingID');
      
      // Create invoice
      if (totalAmount > 0) {
        await InvoiceModel.createInvoice({
          bookingId: result.data.BookingID,
          totalAmount: totalAmount
        });
      }
      
      res.status(201).json({
        success: true,
        message: 'Đặt sân thành công',
        data: {
          booking: result.data,
          pricing: calculation
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message || 'Không thể đặt sân'
      });
    }
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi đặt sân',
      error: error.message
    });
  }
}

/**
 * Get booking by ID
 */
async function getBookingById(req, res) {
  try {
    const { bookingId } = req.params;
    
    const result = await BookingModel.getBookingById(parseInt(bookingId));
    
    if (result && result.success) {
      // Check if user can view this booking
      const booking = result.data;
      const userId = req.user.AccountID;
      
      // User can view if they're the customer or the facility owner
      if (booking.CustomerID === userId || booking.OwnerID === userId || req.user.isAdmin) {
        res.json({
          success: true,
          message: 'Lấy thông tin booking thành công',
          data: booking
        });
      } else {
        res.status(403).json({
          success: false,
          message: 'Không có quyền xem booking này'
        });
      }
    } else {
      res.status(404).json({
        success: false,
        message: 'Không tìm thấy booking'
      });
    }
  } catch (error) {
    console.error('Get booking by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin booking',
      error: error.message
    });
  }
}

/**
 * Get user's bookings
 */
async function getMyBookings(req, res) {
  try {
    const customerId = req.user.AccountID;
    const { status, page = 1, limit = 20 } = req.query;
    
    const result = await BookingModel.getBookingsByCustomer(
      customerId, 
      status, 
      parseInt(page), 
      parseInt(limit)
    );
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Lấy danh sách booking thành công',
        data: result.data,
        pagination: result.pagination
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Không thể lấy danh sách booking'
      });
    }
  } catch (error) {
    console.error('Get my bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách booking',
      error: error.message
    });
  }
}

/**
 * Admin: Get all bookings with optional filters
 */
async function getAllBookings(req, res) {
  try {
    const { region, status, search, page = 1, limit = 20 } = req.query;
    const result = await BookingModel.getAllBookings({ region, status, search, page: parseInt(page, 10), limit: parseInt(limit, 10) });

    if (result.success) {
      res.json({ success: true, message: 'Lấy danh sách booking thành công', data: result.data, pagination: result.pagination, totals: result.totals });
    } else {
      res.status(500).json({ success: false, message: 'Không thể lấy danh sách booking' });
    }
  } catch (error) {
    console.error('Get all bookings (admin) error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách booking', error: error.message });
  }
}

/**
 * Get bookings for facility owner
 */
async function getFacilityBookings(req, res) {
  try {
    const ownerId = req.user.AccountID;
    const { status, page = 1, limit = 20 } = req.query;
    
    const result = await BookingModel.getBookingsByFacilityOwner(
      ownerId, 
      status, 
      parseInt(page), 
      parseInt(limit)
    );
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Lấy danh sách booking của cơ sở thành công',
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Không thể lấy danh sách booking của cơ sở'
      });
    }
  } catch (error) {
    console.error('Get facility bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách booking của cơ sở',
      error: error.message
    });
  }
}

/**
 * Confirm booking (facility owner only)
 */
async function confirmBooking(req, res) {
  try {
    const { bookingId } = req.params;
    const ownerId = req.user.AccountID;
    
    // First check if the user owns this facility
    const bookingResult = await BookingModel.getBookingById(parseInt(bookingId));
    if (!bookingResult || !bookingResult.success) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy booking'
      });
    }
    
    // TODO: Add facility owner check logic here
    
    const result = await BookingModel.updateBookingStatus(parseInt(bookingId), 'Confirmed');
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Xác nhận booking thành công',
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Không thể xác nhận booking'
      });
    }
  } catch (error) {
    console.error('Confirm booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi xác nhận booking',
      error: error.message
    });
  }
}

/**
 * Cancel booking
 */
async function cancelBooking(req, res) {
  try {
    const { bookingId } = req.params;
    const userId = req.user.AccountID;
    
    const result = await BookingModel.cancelBooking(parseInt(bookingId), userId);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Hủy booking thành công',
        data: result.data
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message || 'Không thể hủy booking'
      });
    }
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi hủy booking',
      error: error.message
    });
  }
}

/**
 * Get field availability
 */
async function getFieldAvailability(req, res) {
  try {
    const { fieldId } = req.params;
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin ngày'
      });
    }
    
    const result = await SportFieldModel.getFieldAvailability(parseInt(fieldId), date);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Lấy lịch trống của sân thành công',
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Không thể lấy lịch trống của sân'
      });
    }
  } catch (error) {
    console.error('Get field availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy lịch trống của sân',
      error: error.message
    });
  }
}

/**
 * Get revenue statistics (facility owner only)
 */
async function getRevenueStats(req, res) {
  try {
    const ownerId = req.user.AccountID;
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin ngày bắt đầu hoặc ngày kết thúc'
      });
    }
    
    const result = await BookingModel.getRevenueStats(ownerId, startDate, endDate);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Lấy thống kê doanh thu thành công',
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Không thể lấy thống kê doanh thu'
      });
    }
  } catch (error) {
    console.error('Get revenue stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thống kê doanh thu',
      error: error.message
    });
  }
}

/**
 * Admin: update booking status (e.g. Confirmed, Cancelled, Refunded, Completed)
 */
async function updateBookingStatusAdmin(req, res) {
  try {
    const { bookingId } = req.params;
    const { status, invoiceId, refundAmount } = req.body || {};

    if (!status) {
      return res.status(400).json({ success: false, message: 'Thiếu trường status' });
    }

    const allowed = ['Pending', 'Confirmed', 'Cancelled', 'Completed', 'Refunded'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status không hợp lệ' });
    }

    // If refund requested, try to process refund on invoice first.
    // If invoiceId not provided, try to locate invoice by bookingId.
    if (status === 'Refunded') {
      let invoiceToUse = invoiceId;
      try {
        if (!invoiceToUse) {
          const inv = await InvoiceModel.getInvoiceByBookingId(parseInt(bookingId, 10));
          if (inv && inv.InvoiceID) invoiceToUse = inv.InvoiceID;
          else if (inv && inv.success && inv.data && inv.data.InvoiceID) invoiceToUse = inv.data.InvoiceID;
        }

        if (invoiceToUse) {
          const invRes = await InvoiceModel.processRefund(parseInt(invoiceToUse, 10), refundAmount || 0);
          if (!invRes || !invRes.success) {
            console.warn('Refund processing failed or returned false', invRes);
          }
        } else {
          console.warn('No invoice found for booking', bookingId, '– skipping refund step');
        }
      } catch (e) {
        console.error('Invoice refund error:', e && e.message);
      }
    }

    const result = await BookingModel.updateBookingStatus(parseInt(bookingId, 10), status);

    if (result.success) {
      res.json({ success: true, message: 'Cập nhật trạng thái thành công', data: result.data });
    } else {
      res.status(500).json({ success: false, message: 'Không thể cập nhật trạng thái' });
    }
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật trạng thái', error: error.message });
  }
}

module.exports = {
  createBooking,
  getBookingById,
  getMyBookings,
  getAllBookings,
  getFacilityBookings,
  confirmBooking,
  cancelBooking,
  getFieldAvailability,
  getRevenueStats
};
// Export admin update status
module.exports.updateBookingStatusAdmin = updateBookingStatusAdmin;