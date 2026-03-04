from app.models.db import get_db_connection

def add_timeslot(data):
    court_id = data.get('court_id')
    start_time = data.get('start_time')
    end_time = data.get('end_time')
    price = data.get('price')

    if not court_id or not start_time or not end_time or not price:
        return {"success": False, "message": "Vui lòng nhập đầy đủ thông tin khung giờ!"}, 400

    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)
        # Kiểm tra trùng khung giờ theo đúng UC Quản lý khung giờ
        cursor.execute("""
            SELECT * FROM timeslots 
            WHERE court_id = %s AND start_time = %s AND end_time = %s
        """, (court_id, start_time, end_time))
        
        if cursor.fetchone():
            return {"success": False, "message": "Khung giờ này đã tồn tại cho sân của bạn!"}, 409

        cursor.execute("""
            INSERT INTO timeslots (court_id, start_time, end_time, price, is_active)
            VALUES (%s, %s, %s, %s, 1)
        """, (court_id, start_time, end_time, price))
        connection.commit()

        return {"success": True, "message": "Thêm khung giờ thành công!"}, 201
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()

def get_timeslots(court_id):
    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT * FROM timeslots WHERE court_id = %s AND is_active = 1", (court_id,))
        timeslots = cursor.fetchall()
        
        # MySQL trả về kiểu timedelta cho cột TIME, cần ép về string để JSON hiểu được
        for t in timeslots:
            t['start_time'] = str(t['start_time'])
            t['end_time'] = str(t['end_time'])
            
        return {"success": True, "data": timeslots}, 200
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()

def delete_timeslot(timeslot_id):
    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)
        # Rẽ nhánh: Nếu khung giờ đã có lịch đặt thì không cho xóa
        cursor.execute("SELECT * FROM bookings WHERE timeslot_id = %s AND status != 'CANCELLED'", (timeslot_id,))
        if cursor.fetchone():
            return {"success": False, "message": "Không thể xóa! Khung giờ này đang có lịch đặt."}, 400

        cursor.execute("DELETE FROM timeslots WHERE timeslot_id = %s", (timeslot_id,))
        connection.commit()
        return {"success": True, "message": "Xóa khung giờ thành công!"}, 200
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()