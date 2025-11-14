# Chức năng Quản lý đặt sân (Booking Management)

## Tổng quan
Đã bổ sung đầy đủ chức năng quản lý đơn đặt sân cho chủ cơ sở (Court Owner), bao gồm:
- ✅ Xem danh sách tất cả đơn đặt sân của cơ sở
- ✅ Lọc đơn theo trạng thái (Pending, Confirmed, Cancelled, Completed)
- ✅ Xem chi tiết đơn đặt sân
- ✅ Xác nhận đơn đặt sân
- ✅ Hủy đơn đặt sân
- ✅ Thống kê tổng quan (tổng đơn, đơn chờ, đơn đã xác nhận, đơn đã hủy, doanh thu)
- ✅ Làm mới dữ liệu tự động sau mỗi thao tác (không cần Ctrl+F5)

## Các file đã thay đổi

### Backend

#### 1. `backend/DAL/Sport/bookingDAL.js`
**Thêm mới:**
- `getByFacilityOwner(ownerId, status, page, limit)` - Lấy tất cả đơn đặt sân của chủ cơ sở

```javascript
// Lấy đơn đặt sân theo chủ cơ sở với khả năng lọc theo trạng thái
static async getByFacilityOwner(ownerId, status = null, page = 1, limit = 100)
```

#### 2. `backend/models/Sport/Booking.js`
**Thêm mới:**
- `getBookingsByFacilityOwner(ownerId, status, page, limit)` - Model method wrap DAL call
- `updateBookingStatus(bookingId, status)` - Cập nhật trạng thái đơn

#### 3. `backend/controllers/Sport/bookingController.js`
**Đã có sẵn:** (không cần sửa)
- `getFacilityBookings()` - Controller endpoint cho chủ cơ sở
- `confirmBooking()` - Xác nhận đơn đặt sân
- `cancelBooking()` - Hủy đơn đặt sân
- `getRevenueStats()` - Thống kê doanh thu

#### 4. `backend/routes/sport/bookingRoutes.js`
**Đã có sẵn:** (không cần sửa)
- `GET /api/bookings/facility/bookings` - Lấy danh sách đơn của cơ sở
- `PUT /api/bookings/:bookingId/confirm` - Xác nhận đơn
- `PUT /api/bookings/:bookingId/cancel` - Hủy đơn
- `GET /api/bookings/revenue/stats` - Thống kê doanh thu

### Frontend

#### 1. `frontend/src/utils/api.js`
**Cập nhật `bookingAPI`:**
```javascript
bookingAPI: {
  getMyBookings(params)           // Thêm params (status, page, limit)
  getFacilityBookings(params, bypassCache)  // MỚI - Lấy đơn của cơ sở
  confirm(bookingId)              // MỚI - Xác nhận đơn
  getRevenueStats(params)         // MỚI - Thống kê doanh thu
  // ... các method khác
}
```

#### 2. `frontend/src/pages/Owner/Bookings.jsx`
**Viết lại hoàn toàn:**
- Thay mock data bằng API thực tế
- UI dạng bảng với đầy đủ thông tin đơn đặt sân
- Cards thống kê tổng quan ở đầu trang
- Dropdown lọc theo trạng thái
- Modal chi tiết đơn đặt sân
- Nút hành động: Xác nhận, Hủy
- Tự động refresh sau mỗi thao tác (bypass cache)

**Features:**
- ✅ Hiển thị danh sách đơn dạng bảng với đầy đủ thông tin
- ✅ 5 cards thống kê: Tổng đơn, Chờ xác nhận, Đã xác nhận, Đã hủy, Doanh thu
- ✅ Lọc theo trạng thái (All, Pending, Confirmed, Cancelled, Completed)
- ✅ Badge màu sắc cho từng trạng thái
- ✅ Xem chi tiết đơn trong modal
- ✅ Xác nhận/Hủy đơn ngay trong bảng hoặc modal
- ✅ Format tiền VND và ngày giờ đẹp mắt
- ✅ Responsive design với Tailwind CSS

## Cách sử dụng

### 1. Khởi động Backend
```bash
cd backend
npm run dev
```

### 2. Khởi động Frontend
```bash
cd frontend
npm run dev
```

### 3. Truy cập trang quản lý đơn đặt sân
- Đăng nhập với tài khoản **Court Owner**
- Vào menu **Quản lý đặt sân** (Owner -> Bookings)
- URL: `http://localhost:5173/owner/bookings`

### 4. Chức năng

#### Xem danh sách đơn
- Trang tự động load tất cả đơn đặt sân của các cơ sở thuộc sở hữu
- Hiển thị thông tin: Mã đơn, Khách hàng, Cơ sở/Sân, Thời gian, Tổng tiền, Trạng thái

#### Lọc đơn
- Chọn trạng thái từ dropdown: All, Pending, Confirmed, Cancelled, Completed
- Danh sách tự động cập nhật

#### Xem chi tiết
- Click nút **Chi tiết** để mở modal
- Xem đầy đủ thông tin đơn đặt sân

#### Xác nhận đơn (Pending → Confirmed)
- Click nút **Xác nhận** (màu xanh lá)
- Xác nhận trong dialog
- UI tự động refresh hiển thị trạng thái mới

#### Hủy đơn
- Click nút **Hủy** (màu đỏ)
- Xác nhận trong dialog
- UI tự động refresh

## API Endpoints

### Lấy danh sách đơn của cơ sở
```
GET /api/bookings/facility/bookings?status=Pending&page=1&limit=20
Headers: Authorization: Bearer <token>
Required Role: Court Owner, Admin
```

**Response:**
```json
{
  "success": true,
  "message": "Lấy danh sách booking của cơ sở thành công",
  "data": [
    {
      "BookingID": 123,
      "CustomerID": 45,
      "FieldID": 67,
      "StartTime": "2025-11-03T10:00:00.000Z",
      "EndTime": "2025-11-03T12:00:00.000Z",
      "Status": "Pending",
      "TotalAmount": 500000,
      "Deposit": 100000,
      "CreatedDate": "2025-11-02T08:30:00.000Z",
      "FieldName": "Sân 1",
      "FieldType": "Sân 5 người",
      "FacilityName": "Sân bóng ABC",
      "SportName": "Bóng đá",
      "AreaName": "Quận 1",
      "Username": "user123",
      "FullName": "Nguyễn Văn A",
      "Email": "user@example.com"
    }
  ]
}
```

### Xác nhận đơn đặt sân
```
PUT /api/bookings/:bookingId/confirm
Headers: Authorization: Bearer <token>
Required Role: Court Owner, Admin
```

**Response:**
```json
{
  "success": true,
  "message": "Xác nhận booking thành công",
  "data": { /* booking data */ }
}
```

### Hủy đơn đặt sân
```
PUT /api/bookings/:bookingId/cancel
Headers: Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Hủy booking thành công",
  "data": { /* booking data */ }
}
```

## Trạng thái đơn đặt sân

| Trạng thái | Mô tả | Màu badge |
|-----------|-------|-----------|
| `Pending` | Chờ xác nhận từ chủ cơ sở | Vàng |
| `Confirmed` | Đã được xác nhận | Xanh lá |
| `Cancelled` | Đã bị hủy | Đỏ |
| `Completed` | Đã hoàn thành | Xanh dương |

## Quy trình xử lý đơn

```
Khách hàng tạo đơn → [Pending]
                         ↓
         Chủ cơ sở xác nhận → [Confirmed]
                         ↓
              Hoàn thành sử dụng → [Completed]
                         
Bất kỳ lúc nào: Hủy → [Cancelled]
```

## Lưu ý
- ✅ Tất cả thao tác đều tự động refresh UI (không cần Ctrl+F5)
- ✅ Cache bypass được áp dụng sau mỗi mutation
- ✅ Authorization: Chỉ Court Owner và Admin mới xem được đơn của cơ sở
- ✅ Responsive: Giao diện tự động điều chỉnh theo màn hình
- ✅ Toast notifications: Thông báo rõ ràng sau mỗi hành động

## Test checklist
- [ ] Đăng nhập với tài khoản Court Owner
- [ ] Xem danh sách đơn đặt sân
- [ ] Lọc đơn theo trạng thái
- [ ] Xem chi tiết đơn
- [ ] Xác nhận đơn Pending → kiểm tra UI refresh
- [ ] Hủy đơn → kiểm tra UI refresh
- [ ] Kiểm tra stats cards cập nhật đúng
- [ ] Test responsive trên mobile/tablet

## Tích hợp với các tính năng khác
- ✅ Tích hợp với `facilityAPI` (cơ sở)
- ✅ Tích hợp với `sportFieldAPI` (sân)
- ✅ Tích hợp với authentication middleware
- ✅ Tích hợp với role-based access control
- ✅ Sử dụng chung Loading component
- ✅ Sử dụng chung toast notifications (react-hot-toast)

---
**Hoàn thành:** 02/11/2025
**Version:** 1.0.0
