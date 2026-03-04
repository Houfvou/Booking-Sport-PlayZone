from app.models.db import get_db_connection
from datetime import datetime

# 1. Hàm Đặt sân
def create_booking(data):
    user_id = data.get('user_id')
    court_id = data.get('court_id')
    sub_court_id = data.get('sub_court_id')
    booking_date = data.get('booking_date')
    start_time = int(data.get('start_time'))
    end_time = int(data.get('end_time'))

    if not all([user_id, court_id, sub_court_id, booking_date]) or start_time is None or end_time is None:
        return {"success": False, "message": "Vui lòng nhập đủ thông tin đặt sân!"}, 400

    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        
        # Kiểm tra trùng lịch
        cursor.execute("""
            SELECT * FROM bookings 
            WHERE sub_court_id = %s AND booking_date = %s AND status != 'CANCELLED'
            AND (start_time < %s AND end_time > %s)
        """, (sub_court_id, booking_date, end_time, start_time))
        
        if cursor.fetchone():
            return {"success": False, "message": "Khung giờ này đã có người đặt, vui lòng chọn giờ khác!"}, 409

        # Lấy danh sách giá tiền của từng giờ để tính tổng tiền
        cursor.execute("SELECT hour_of_day, price FROM court_prices WHERE court_id = %s", (court_id,))
        prices = {row['hour_of_day']: row['price'] for row in cursor.fetchall()}
        
        total_price = 0
        # Cộng dồn tiền từng giờ mà khách đã chọn
        for h in range(start_time, end_time):
            if h not in prices:
                return {"success": False, "message": f"Khung giờ {h}:00 chưa được chủ sân thiết lập!"}, 400
            total_price += prices[h]

        cursor.execute("""
            INSERT INTO bookings (user_id, court_id, sub_court_id, booking_date, start_time, end_time, total_price, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s, 'PENDING')
        """, (user_id, court_id, sub_court_id, booking_date, start_time, end_time, total_price))
        
        booking_id = cursor.lastrowid
        connection.commit()

        cursor.execute("""
            SELECT o.bank_name, o.bank_account, o.bank_owner_name
            FROM courts c
            JOIN owners o ON c.owner_id = o.owner_id
            WHERE c.court_id = %s
        """, (court_id,))
        owner_bank_info = cursor.fetchone()

        return {
            "success": True, 
            "booking_id": booking_id,
            "total_price": float(total_price),
            "owner_bank": owner_bank_info
        }, 201
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()

# 2. Hàm Lấy dữ liệu Ma trận lưới
def get_court_matrix(court_id, date_str):
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        
        cursor.execute("SELECT court_name, location FROM courts WHERE court_id = %s", (court_id,))
        court = cursor.fetchone()
        
        cursor.execute("SELECT sub_court_id, sub_court_name FROM sub_courts WHERE court_id = %s", (court_id,))
        sub_courts = cursor.fetchall()
        
        cursor.execute("""
            SELECT sub_court_id, start_time, end_time 
            FROM bookings 
            WHERE court_id = %s AND booking_date = %s AND status != 'CANCELLED'
        """, (court_id, date_str))
        bookings = cursor.fetchall()
        
        # BỔ SUNG: Lấy các khung giờ chủ sân ĐÃ THÊM và giá tiền của chúng
        cursor.execute("SELECT hour_of_day, price FROM court_prices WHERE court_id = %s", (court_id,))
        active_hours = cursor.fetchall()

        return {
            "success": True, 
            "court": court,
            "sub_courts": sub_courts,
            "bookings": bookings,
            "active_hours": active_hours # Trả về cho Frontend
        }, 200
    except Exception as e:
        return {"success": False, "message": str(e)}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()

def process_payment(data):
    booking_id = data.get('booking_id')
    amount = data.get('amount')
    method = data.get('method', 'VNPay')
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("UPDATE bookings SET status = 'BOOKED' WHERE booking_id = %s", (booking_id,))
        connection.commit()
        return {"success": True, "message": "Thanh toán thành công!"}, 200
    except Exception as e: return {"success": False}, 500
    finally:
        if connection.is_connected(): cursor.close(); connection.close()

# 3. Hàm Lấy danh sách Lịch đặt theo vai trò
def get_bookings_by_role(role_id, user_id=None, owner_id=None):
    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)
        
        base_query = """
            SELECT b.booking_id, b.booking_date, b.total_price, b.status, b.start_time, b.end_time,
                   c.court_id, c.court_name, sc.sub_court_name, 
                   u.user_id, u.full_name as customer_name, u.phone as customer_phone
            FROM bookings b
            JOIN courts c ON b.court_id = c.court_id
            LEFT JOIN sub_courts sc ON b.sub_court_id = sc.sub_court_id
            JOIN users u ON b.user_id = u.user_id
        """
        
        # ĐÃ SỬA LẠI: Đổi b.booking_date thành b.booking_id DESC để đơn vừa tạo luôn nằm đầu tiên
        if role_id == 3: 
            cursor.execute(base_query + " WHERE b.user_id = %s ORDER BY b.booking_id DESC", (user_id,))
        elif role_id == 2: 
            cursor.execute(base_query + " JOIN owners o ON c.owner_id = o.owner_id WHERE o.user_id = %s ORDER BY b.booking_id DESC", (user_id,))
        elif role_id == 1: 
            cursor.execute(base_query + " ORDER BY b.booking_id DESC")
        else:
            return {"success": False, "message": "Quyền không hợp lệ!"}, 403

        bookings = cursor.fetchall()
        for b in bookings:
            b['duration'] = b['end_time'] - b['start_time'] if b['end_time'] and b['start_time'] else 0
            b['start_time'] = f"{b['start_time']:02d}:00" if b['start_time'] is not None else ""
            b['end_time'] = f"{b['end_time']:02d}:00" if b['end_time'] is not None else ""
            b['booking_date'] = str(b['booking_date'])

        return {"success": True, "data": bookings}, 200

    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()

def confirm_payment_by_owner(booking_id):
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("UPDATE bookings SET status = 'BOOKED' WHERE booking_id = %s", (booking_id,))
        connection.commit()
        return {"success": True, "message": "Thành công!"}, 200
    except Exception as e: return {"success": False}, 500
    finally:
        if connection.is_connected(): cursor.close(); connection.close()

# 6. Hủy lịch đặt
def cancel_booking(booking_id):
    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor()
        cursor.execute("UPDATE bookings SET status = 'CANCELLED' WHERE booking_id = %s", (booking_id,))
        connection.commit()
        return {"success": True, "message": "Đã hủy lịch đặt thành công!"}, 200
    except Exception as e:
        return {"success": False, "message": str(e)}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()


# API QUẢN LÝ CẤU HÌNH SÂN (DÀNH CHO CHỦ SÂN
def get_court_config(court_id):
    from app.models.db import get_db_connection
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        # Lấy danh sách sân con
        cursor.execute("SELECT * FROM sub_courts WHERE court_id = %s", (court_id,))
        sub_courts = cursor.fetchall()

        # Lấy bảng giá theo giờ
        cursor.execute("SELECT hour_of_day, price FROM court_prices WHERE court_id = %s", (court_id,))
        prices_data = cursor.fetchall()
        prices = {str(p['hour_of_day']): float(p['price']) for p in prices_data}

        return {"success": True, "sub_courts": sub_courts, "prices": prices}, 200
    except Exception as e: 
        return {"success": False, "message": str(e)}, 500
    finally:
        if connection.is_connected(): cursor.close(); connection.close()

def save_court_config(court_id, data):
    sub_courts = data.get('sub_courts', [])
    prices = data.get('prices', {})
    from app.models.db import get_db_connection
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        
        # 1. Cập nhật Sân con (Xóa cũ, thêm mới cho đồng bộ)
        cursor.execute("DELETE FROM sub_courts WHERE court_id = %s", (court_id,))
        for sc in sub_courts:
            cursor.execute("INSERT INTO sub_courts (court_id, sub_court_name) VALUES (%s, %s)", (court_id, sc['sub_court_name']))

        # 2. Cập nhật Giá tiền (Xóa cũ, thêm mới)
        cursor.execute("DELETE FROM court_prices WHERE court_id = %s", (court_id,))
        for hour, price in prices.items():
            if price: # Chỉ lưu những giờ có nhập giá
                cursor.execute("INSERT INTO court_prices (court_id, hour_of_day, price) VALUES (%s, %s, %s)", (court_id, int(hour), float(price)))

        connection.commit()
        return {"success": True, "message": "Lưu cấu hình thành công!"}, 200
    except Exception as e: 
        return {"success": False, "message": str(e)}, 500
    finally:
        if connection.is_connected(): cursor.close(); connection.close()