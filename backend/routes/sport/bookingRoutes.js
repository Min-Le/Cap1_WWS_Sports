const express = require('express');
const router = express.Router();
const bookingController = require('../../controllers/Sport/bookingController');
const { authenticateToken, requireRole } = require('../../middleware/auth');

// Protected routes (require authentication)
router.use(authenticateToken);

// Customer routes
router.post('/', bookingController.createBooking);
router.get('/my-bookings', bookingController.getMyBookings);
// Field availability (public within authenticated users)
router.get('/fields/:fieldId/availability', bookingController.getFieldAvailability);

// Facility owner routes - place fixed owner routes before the generic bookingId param
router.get('/facility/bookings', requireRole(['Court Owner', 'Admin']), bookingController.getFacilityBookings);
router.get('/revenue/stats', requireRole(['Court Owner', 'Admin']), bookingController.getRevenueStats);
router.put('/:bookingId/confirm', requireRole(['Court Owner', 'Admin']), bookingController.confirmBooking);

// Admin: list all bookings with filters (region, status, search)
router.get('/admin/list', requireRole(['Admin']), bookingController.getAllBookings);

// Admin: update booking status (e.g. Confirmed, Cancelled, Refunded, Completed)
router.put('/:bookingId/status', requireRole(['Admin']), bookingController.updateBookingStatusAdmin);
// Booking-specific routes (param routes last so 'facility' or 'fields' won't be mistaken for an id)
router.get('/:bookingId', bookingController.getBookingById);
router.put('/:bookingId/cancel', bookingController.cancelBooking);

module.exports = router;
