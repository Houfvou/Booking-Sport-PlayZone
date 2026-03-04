from app.models.db import get_db_connection
# 1. HÀM THÊM SÂN MỚI 
def create_court_by_owner(data):
    user_id = data.get('user_id')
    court_name = data.get('court_name')
    sport_type = data.get('sport_type')
    location = data.get('location')
    description = data.get('description', '') 
    image_url = data.get('image_url', '')    

    if not all([user_id, court_name, sport_type, location]):
        return {"success": False, "message": "Vui lòng điền đủ thông tin bắt buộc!"}, 400

    from app.models.db import get_db_connection
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT owner_id FROM owners WHERE user_id = %s", (user_id,))
        owner = cursor.fetchone()
        owner_id = owner['owner_id'] if owner else cursor.execute("INSERT INTO owners (user_id) VALUES (%s)", (user_id,)) or cursor.lastrowid

        sql_insert = """
            INSERT INTO courts (owner_id, court_name, sport_type, location, description, image_url, status, price_per_hour, open_time, close_time)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(sql_insert, (owner_id, court_name, sport_type, location, description, image_url, 1, 100000, 5, 23))
        connection.commit()
        return {"success": True, "message": "Thêm sân thành công!"}, 201
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected(): cursor.close(); connection.close()

def add_court(data): return create_court_by_owner(data)

# 2. HÀM SỬA THÔNG TIN SÂN 
def update_court(court_id, data, user_id_from_frontend):
    court_name = data.get('court_name')
    location = data.get('location')
    sport_type = data.get('sport_type')
    description = data.get('description', '') 
    image_url = data.get('image_url', '')     

    from app.models.db import get_db_connection
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT owner_id FROM owners WHERE user_id = %s", (user_id_from_frontend,))
        owner = cursor.fetchone()
        if not owner: return {"success": False, "message": "Không tìm thấy tài khoản!"}, 403
            
        sql_update = """
            UPDATE courts 
            SET court_name = %s, location = %s, sport_type = %s, description = %s, image_url = %s
            WHERE court_id = %s AND owner_id = %s
        """
        cursor.execute(sql_update, (court_name, location, sport_type, description, image_url, court_id, owner['owner_id']))
        connection.commit()
        return {"success": True, "message": "Cập nhật thành công!"}, 200
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected(): cursor.close(); connection.close()

# 3. HÀM XÓA SÂN 
def delete_court(court_id, user_id_from_frontend=None):
    from app.models.db import get_db_connection
    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)
        
        # 1. Xác thực xem sân có đúng của người này không
        if user_id_from_frontend:
            cursor.execute("SELECT owner_id FROM owners WHERE user_id = %s", (user_id_from_frontend,))
            owner = cursor.fetchone()
            if not owner:
                return {"success": False, "message": "Không có quyền thao tác!"}, 403
                
            real_owner_id = owner['owner_id']
            cursor.execute("SELECT court_id FROM courts WHERE court_id = %s AND owner_id = %s", (court_id, real_owner_id))
            if not cursor.fetchone():
                return {"success": False, "message": "Sân này không thuộc về bạn!"}, 403

        # 2. XÓA MỀM: Không đụng đến các bảng con, chỉ đổi trạng thái của bảng cha thành -1 tức là vào Thùng rác
        cursor.execute("UPDATE courts SET status = -1 WHERE court_id = %s", (court_id,))
        connection.commit()
        
        return {"success": True, "message": "Đã chuyển sân vào Thùng rác thành công!"}, 200

    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()

# Hàm phụ tương thích Route cũ
def delete_court_by_owner(court_id):
    return delete_court(court_id)


# 4. HÀM LẤY DANH SÁCH SÂN THEO QUYỀN
def get_all_courts(role_id=None, user_id=None):
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        
        # NẾU LÀ CHỦ SÂN: Join lấy sân của riêng họ
        if role_id == 2 and user_id:
            cursor.execute("""
                SELECT c.* FROM courts c
                JOIN owners o ON c.owner_id = o.owner_id
                WHERE o.user_id = %s
            """, (user_id,))
        else:
            # NẾU LÀ KHÁCH HÀNG: Lấy tất cả
            cursor.execute("SELECT * FROM courts")
            
        courts = cursor.fetchall()
        return {"success": True, "data": courts}, 200
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()


def get_courts_by_owner(owner_id):
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT * FROM courts WHERE owner_id = %s AND status = 1", (owner_id,))
        return {"success": True, "data": cursor.fetchall()}, 200
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()


# 5. HÀM ĐỔI TRẠNG THÁI SÂN
def change_court_status(court_id, new_status):
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute("UPDATE courts SET status = %s WHERE court_id = %s", (new_status, court_id))
        if cursor.rowcount == 0:
            return {"success": False, "message": "Không tìm thấy sân này!"}, 404
            
        connection.commit()
        status_text = "Mở khóa" if new_status == 1 else "Khóa"
        return {"success": True, "message": f"Đã {status_text} sân thành công!"}, 200
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()