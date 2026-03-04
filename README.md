# 🏟️ PlayZone - Hệ thống Quản lý và Đặt sân Thể thao Đa năng

Dự án Xây dựng hệ thống Đặt lịch sân thể thao (Booking Sports) với kiến trúc Client-Server, hỗ trợ quản lý đa nền tảng (Admin, Chủ sân, Khách hàng).

## Công nghệ sử dụng
- **Frontend:** ReactJS, Bootstrap 5, Recharts
- **Backend:** Python (Flask RESTful API), Werkzeug (Mã hóa bảo mật).
- **Database:** MySQL

## Chức năng Nổi bật

### 1. Phân hệ Quản trị (Admin System)
- **Business Intelligence Dashboard:** Thống kê doanh thu, lượng đặt sân trực quan bằng biểu đồ kết hợp (Composed Chart).
- **Workflow Phê duyệt:** Kiểm duyệt tài khoản Chủ sân (Owner) trước khi cấp quyền hoạt động.
- **Data Export:** Xuất báo cáo tài chính, tỉ trọng môn thể thao ra file Excel (CSV).
- **Soft Delete:** Cơ chế "Thùng rác" cho phép xóa mềm và khôi phục cụm sân, bảo toàn toàn vẹn dữ liệu (Foreign Key).

### 2. Phân hệ Chủ sân (Owner Portal)
- Quản lý linh hoạt danh sách Cụm sân và Sân nhỏ (Sub-courts).
- Cấu hình thuật toán **Giá động (Dynamic Pricing):** Tự động áp giá Giờ Vàng (150k) và Giờ Thường (80k).
- Cảnh báo rủi ro: Tự động đánh dấu đỏ (Highlight) các khách hàng có "Tỉ lệ hủy đơn" cao.

### 3. Phân hệ Khách hàng (User Booking)
- Tìm kiếm, lọc sân theo đa tiêu chí (Bóng đá, Tennis, Pickleball, Cầu lông, Bóng rổ).
- Thuật toán chống trùng lịch: Khóa ngay lập tức các slot giờ đã có người đặt.

## Hướng dẫn cài đặt (Installation)
1. Cài đặt các thư viện Frontend: `cd frontend` -> `npm install` -> `npm start`
2. Cài đặt môi trường Backend: `cd backend` -> `pip install -r requirements.txt` -> `python run.py`
3. Import Database: Chạy file script SQL đính kèm để khởi tạo dữ liệu mẫu (Seed Data).