import React from 'react';
import { getEndTime, timeSlots } from "../../utils/bookingUtils";
import { bookingAPI } from "../../utils/api";
import { determineFieldStatus } from '../../utils/statusUtils';
import toast from 'react-hot-toast';
import { useI18n } from '../../i18n/hooks';

// Modal đặt sân
const BookingModal = ({ san, onClose, initialDate = null, initialSelectedSlots = [], initialArea = null, onBookingSuccess }) => {
  const [date, setDate] = React.useState(initialDate || new Date().toISOString().split('T')[0]);
  const { t } = useI18n();
  // activeArea will be an object { id, name } when available
  const [activeArea, setActiveArea] = React.useState(
    initialArea ? (typeof initialArea === 'object' ? initialArea : { id: initialArea, name: null }) : null
  );
  const [selectedSlots, setSelectedSlots] = React.useState(Array.isArray(initialSelectedSlots) ? initialSelectedSlots : []);
  const [form, _setForm] = React.useState({ note: "" });

  // Fetch areas from facility data (not from assets)
  // areas: array of { id, name }
  const [areas, setAreas] = React.useState([]);
  const [availabilityLoading, setAvailabilityLoading] = React.useState(false);
  const [availabilityError, setAvailabilityError] = React.useState(null);
  const [bookedIntervals, setBookedIntervals] = React.useState([]); // array of { start: Date, end: Date }

  React.useEffect(() => {
    // Prefer explicit sportFields (each sport field becomes a selectable "area")
    if (san && Array.isArray(san.sportFields) && san.sportFields.length > 0) {
      // If sportFields were enriched with status info upstream, reuse it; otherwise compute fallback using shared util
      const areaObjs = san.sportFields.map(sf => {
        const code = sf._statusCode || determineFieldStatus(sf);
        const display = sf.TrangThai || sf.Status || (code === 'available' ? t('booking.available','Available') : (code === 'maintenance' ? t('booking.maintenance','Maintenance') : (code === 'unavailable' ? t('booking.unavailable','Unavailable') : 'Unknown')));
        return {
          id: sf.FieldID || sf.SanID || sf.FieldId || null,
          name: sf.FieldName || sf.TenSan || (`Field ${sf.FieldID || sf.SanID || ''}`),
          _statusCode: code,
          TrangThai: display,
          // include any media attached to the sportField so area thumbnails can use it directly
          images: Array.isArray(sf.images) ? sf.images : (sf.images ? [sf.images] : [])
        };
      });
      setAreas(areaObjs);
      setActiveArea(areaObjs[0]);
      return;
    }

    // Get areas from the facility's FieldArea if sportFields not present
    if (san && san.FieldArea) {
      const list = san.FieldArea.includes(',') ? san.FieldArea.split(',').map(a => a.trim()) : [san.FieldArea];
      const areaObjs = list.map(name => ({ id: null, name }));
      setAreas(areaObjs);
      setActiveArea(areaObjs[0]);
      return;
    }

    if (san && san.KhuVuc) {
      const list = san.KhuVuc.includes(',') ? san.KhuVuc.split(',').map(a => a.trim()) : [san.KhuVuc];
      const areaObjs = list.map(name => ({ id: null, name }));
      setAreas(areaObjs);
      setActiveArea(areaObjs[0]);
      return;
    }

    // Fallback if no area data
    const fallback = [{ id: null, name: 'Main area' }];
    setAreas(fallback);
    setActiveArea(fallback[0]);
  }, [san, t]);

  // Get image for an area (prefer sportField image if available, fallback to facility image)
  const getAreaImage = (area) => {
    // Prefer sportField-level images when area maps to a sportField id
    try {
      // If area object already carries images (we set this when mapping), prefer it
      if (area && area.images && Array.isArray(area.images) && area.images.length > 0) {
        const am = area.images[0];
        return am.ImageUrl || am.URL || am.Data || area.HinhAnh || area.Image;
      }
      const areaId = area && (area.id || area.FieldID || area.SanID);
      if (areaId && san && Array.isArray(san.sportFields)) {
        const sf = san.sportFields.find(s => String(s.FieldID || s.SanID || s.id) === String(areaId));
        if (sf) {
          const m = sf.images && sf.images[0];
          if (m) return m.ImageUrl || m.URL || m.Data || sf.HinhAnh || sf.Image;
          // fallback to legacy field image
          if (sf.HinhAnh || sf.Image) return sf.HinhAnh || sf.Image;
        }
      }

      // Fallback to facility-level image
      const fm = san && (san.images && san.images[0]);
      if (fm) return fm.ImageUrl || fm.URL || fm.Data || san?.HinhAnh;
  } catch { /* ignore */ }
    return san?.HinhAnh || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140" fill="%23E2E8F0"%3E%3Crect width="200" height="140" fill="%23E2E8F0"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14" fill="%23718096"%3ENo Image%3C/text%3E%3C/svg%3E';
  };

  // Determine slot status (try real data first, fallback heuristics)
  const getSlotStatus = (areaObj, slot) => {
    // Parse slot datetime
    let slotDt;
    try {
      slotDt = new Date(`${date}T${slot}:00`);
      const now = new Date();
      if (slotDt < now) return 'past';
    } catch { /* ignore parse errors and continue */ }

    // Check real booked intervals (overlap)
    for (const it of bookedIntervals) {
      if (!it || !it.start || !it.end) continue;
      const slotEnd = new Date(slotDt.getTime() + 30 * 60 * 1000);
      if (slotDt && slotEnd > it.start && slotDt < it.end) return 'booked';
    }

    // Fallback mock heuristics
    if (date === '2025-09-12' && slot > '18:00') return 'booked';
    if (slot < '08:00' && areaObj && areaObj.name === 'A1') return 'booked';
    if (slot > '20:00' && areaObj && (areaObj.name === 'A3' || areaObj.name === 'B1')) return 'booked';
    return 'available';
  };

  // Chọn slot
  const handleSelectSlot = (slot) => {
    const st = getSlotStatus(activeArea, slot);
    if (st === 'booked' || st === 'past') return;

    if (selectedSlots.includes(slot)) {
      setSelectedSlots(prev => prev.filter(s => s !== slot));
    } else {
      setSelectedSlots(prev => [...prev, slot].sort());
    }
  };

  // Initialize from props when they change
  React.useEffect(() => { if (initialDate) setDate(initialDate); }, [initialDate]);

  // Sync initialArea prop (can be id or object)
  React.useEffect(() => {
    if (!initialArea) return;
    if (typeof initialArea === 'object' && initialArea.id) setActiveArea(initialArea);
    else setActiveArea({ id: initialArea, name: null });
  }, [initialArea]);

  React.useEffect(() => {
    if (Array.isArray(initialSelectedSlots) && initialSelectedSlots.length) {
      setSelectedSlots(initialSelectedSlots);
    }
  }, [initialSelectedSlots]);

  // Fetch real availability for the selected date and active area/field
  React.useEffect(() => {
    // Determine the field id to fetch availability for. Prefer the active sport field id.
    const fieldId = (activeArea && activeArea.id) ? activeArea.id : (san && (san.FieldID || san.SanID) ? (san.FieldID || san.SanID) : null);
    if (!fieldId || !date) {
      setBookedIntervals([]);
      return;
    }
    let cancelled = false;
    const fetchAvail = async () => {
      setAvailabilityLoading(true);
      setAvailabilityError(null);
      try {
        const resp = await bookingAPI.getFieldAvailability(fieldId, date);
        if (cancelled) return;
        if (resp && resp.success && Array.isArray(resp.data)) {
          const intervals = resp.data.map(b => {
            try { return { start: new Date(b.StartTime), end: new Date(b.EndTime) }; } catch { return null; }
          }).filter(Boolean);
          setBookedIntervals(intervals);
        } else {
          setBookedIntervals([]);
        }
      } catch (err) {
        console.error('Error fetching availability:', err);
        setAvailabilityError(t('booking.loadAvailabilityError','Unable to load availability'));
        setBookedIntervals([]);
      } finally {
        if (!cancelled) setAvailabilityLoading(false);
      }
    };
    fetchAvail();
    return () => { cancelled = true; };
  }, [san, date, activeArea, t]);

  // When active area changes, clear selected slots (user should reselect for that area)
  React.useEffect(() => {
    setSelectedSlots([]);
  }, [activeArea]);

  // Tổng tiền
  const tongTien = selectedSlots.length * (san?.GiaThue || 200000);

  // Form xác nhận
  const handleSubmit = async () => {
    // Block booking if facility or selected area is not available
    if (san && san._statusCode && san._statusCode !== 'available') {
      toast.error(t('booking.cannotBookFacility','This facility is not available for booking'));
      return;
    }
    if (activeArea && activeArea._statusCode && activeArea._statusCode !== 'available') {
      toast.error(t('booking.cannotBookArea','Selected area is not available for booking'));
      return;
    }

    if (selectedSlots.length === 0) {
      toast.error(t('booking.selectAtLeastOne'));
      return;
    }

    // Get user info from localStorage
    let userData = null;
    try {
      const userStr = localStorage.getItem('userData');
      if (userStr && userStr !== 'undefined') {
        userData = JSON.parse(userStr);
      }
    } catch (err) {
      console.error('Failed to parse user data:', err);
    }

    if (!userData) {
      toast.error(t('booking.pleaseLogin'));
      return;
    }

    try {
      // Convert selected slots to start/end times
      // Assuming each slot is 30 minutes
      const firstSlot = selectedSlots[0];
      const lastSlot = selectedSlots[selectedSlots.length - 1];
      
      // Create full datetime strings
      const startTime = `${date}T${firstSlot}:00`;
      const endTime = `${date}T${getEndTime(lastSlot)}:00`;

      // Prepare booking data in backend format
      const bookingData = {
        fieldId: (activeArea && activeArea.id) ? activeArea.id : (san.FieldID || san.SanID),
        startTime: startTime,
        endTime: endTime,
        deposit: 0, // Optional
        customerName: userData.FullName || userData.Username || 'Customer',
        customerPhone: userData.PhoneNumber || userData.Phone || '',
        customerEmail: userData.Email || '',
        note: form.note || ''
      };

      console.log('Booking data:', bookingData);
      const result = await bookingAPI.create(bookingData);
      
      if (result.success) {
          toast.success(t('booking.bookingSuccess'));
        // Notify parent to refresh availability calendar or bookings list
        if (typeof onBookingSuccess === 'function') onBookingSuccess(result.data);
        onClose();
      } else {
          toast.error(t('booking.bookingFailed').replace('{msg}', result.message || 'Unable to create booking'));
      }
    } catch (error) {
      console.error('Booking error:', error);
        toast.error(t('booking.bookingError').replace('{msg}', error.message || 'Please try again'));
    }
  };

  // Render guard after hooks
  if (!san) {
    console.error("BookingModal: san is undefined");
    return (
      <div data-testid="booking-modal" className="fixed inset-0 bg-white flex items-center justify-center z-50 p-4 overflow-y-auto">
        <div className="bg-white rounded-xl shadow-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-4 border-b flex justify-between items-center">
            <h3 className="text-xl font-bold">{t('booking.facilityNotFound','Facility not found')}</h3>
            <button data-testid="booking-close" onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl">&times;</button>
          </div>
          <div className="p-4">{t('booking.facilityLoadError','An error occurred while loading facility details')}</div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="booking-modal" className="fixed inset-0 bg-white flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
          <div className="p-0 border-b sticky top-0 bg-white z-50">
          {/* Area image */}
            <div className="w-full h-40 overflow-hidden rounded-t-xl">
            <img src={getAreaImage(activeArea)} alt={`Area ${activeArea ? activeArea.name : ''}`} className="w-full h-full object-cover" />
          </div>
          <div className="p-4 border-b flex justify-between items-center">
            <h3 className="text-xl font-bold">{t('booking.book','Book')} - {san?.TenSan || ''} ({t('booking.area','Area')} {activeArea ? activeArea.name : ''})</h3>
            <button data-testid="booking-close" onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl">&times;</button>
          </div>
        </div>

        {/* Chọn ngày và khu vực */}
        <div className="p-4 flex flex-wrap gap-4 border-b">
          <div>
            <label className="block font-medium mb-2">{t('booking.dateLabel','Date')}</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="border rounded px-3 py-2" min={new Date().toISOString().split('T')[0]} />
          </div>
          <div>
            <label className="block font-medium mb-2">{t('booking.area','Area')}</label>
            <div className="flex flex-wrap gap-2">
              {areas.map(area => {
                const imgSrc = getAreaImage(area);
                const isSelected = activeArea && ((activeArea.id && area.id && activeArea.id === area.id) || (activeArea.name && activeArea.name === area.name));
                const disabledArea = area._statusCode === 'unavailable';
                return (
                  <button
                    key={area.id || area.name}
                    onClick={() => { if (!disabledArea) setActiveArea(area); }}
                    className={`flex flex-col items-center overflow-hidden rounded-md border ${isSelected ? 'ring-2 ring-indigo-500' : 'hover:shadow-md'} ${disabledArea ? 'opacity-70 cursor-not-allowed' : ''} focus:outline-none`}
                    aria-pressed={isSelected}
                    type="button"
                    disabled={disabledArea}
                    aria-label={area.TrangThai || ''}
                  >
                    <img src={imgSrc} alt={`Khu ${area.name}`} className="w-20 h-12 object-cover" />
                    <div className={`w-full text-center text-xs py-1 ${isSelected ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700'}`}>{area.name}</div>
                    <div className={`w-full text-center text-[11px] py-1 ${area._statusCode === 'available' ? 'text-green-600' : (area._statusCode === 'maintenance' ? 'text-yellow-600' : 'text-red-600')}`}>
                      {area.TrangThai}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bảng chọn giờ */}
        <div className="p-4">
          <h4 className="text-lg font-semibold mb-3">{t('booking.selectTimeSlots','Select time slots - Area {area}').replace('{area}', activeArea ? activeArea.name : '')}</h4>
          <div className="flex items-center justify-between mb-2">
            <div />
            <div className="text-sm text-gray-500">
              {availabilityLoading ? t('booking.loadingAvailability','Loading availability...') : availabilityError ? availabilityError : ''}
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-56 overflow-y-auto">
            {timeSlots.map((slot) => {
              const status = getSlotStatus(activeArea, slot); // 'available' | 'booked' | 'past'
              const isSelected = selectedSlots.includes(slot);

              // Determine classes and disabled state
              let classes = 'px-2 py-3 rounded text-sm';
              let disabled = false;
              if (status === 'past') {
                classes += ' bg-gray-100 text-gray-400 cursor-not-allowed';
                disabled = true;
              } else if (status === 'booked') {
                // light red for already-booked slots (non-editable)
                classes += ' bg-red-100 text-red-600 cursor-not-allowed relative border-red-200';
                disabled = true;
              } else {
                // available
                if (isSelected) classes += ' bg-green-500 text-white';
                else classes += ' bg-white hover:bg-green-50 border';
              }

              return (
                <button
                  key={slot}
                  className={classes}
                  onClick={() => handleSelectSlot(slot)}
                  disabled={disabled}
                  aria-disabled={disabled}
                  title={status === 'booked' ? t('booking.booked','Booked') : status === 'past' ? t('booking.past','Past') : ''}
                >
                  <div className="flex items-center justify-center">
                    <span>{slot}</span>
                    {status === 'booked' && (
                      <span className="ml-2 text-xs text-red-600 font-medium">{t('booking.legend.booked')}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Giờ đã chọn */}
        <div className="p-4 border-t">
          <h4 className="text-lg font-semibold mb-2">{t('booking.selectedSlots') || t('booking.timeSlotsLabel')}</h4>
          {selectedSlots.length === 0 ? (
            <p className="text-gray-500">{t('booking.noSlotsSelected')}</p>
          ) : (
            <div className="mb-4">
              <ul className="flex flex-wrap gap-2 mb-3">
                {selectedSlots.map(slot => (
                  <li key={slot} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg flex items-center">
                    <span>{slot} - {getEndTime(slot)}</span>
                    <button 
                      className="ml-2 text-blue-500 hover:text-blue-700"
                      onClick={() => setSelectedSlots(prev => prev.filter(s => s !== slot))}
                    >
                      &times;
                    </button>
                  </li>
                ))}
              </ul>
              <div className="font-bold text-lg">{t('booking.total','Total')}: <span className="text-green-600">{tongTien.toLocaleString()}đ</span></div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t flex justify-end">
          <button 
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded mr-2"
            onClick={onClose}
          >
            {t('common.cancel')}
          </button>
          <button 
            className={`px-4 py-2 ${(!(san && san._statusCode === 'available') || (activeArea && activeArea._statusCode && activeArea._statusCode !== 'available') || selectedSlots.length === 0) ? 'bg-gray-300 text-gray-700' : 'bg-blue-600 text-white hover:bg-blue-700'} rounded`}
            disabled={!(san && san._statusCode === 'available') || (activeArea && activeArea._statusCode && activeArea._statusCode !== 'available') || selectedSlots.length === 0}
            onClick={handleSubmit}
          >
            {t('booking.confirmButton')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
