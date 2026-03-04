from app.models.db import get_db_connection

# Hàm cập nhật Hồ sơ cá nhân cho cả Người dùng và Chủ sân
def update_user_profile(user_id, data):
    full_name = data.get('full_name')
    phone = data.get('phone')
    
    # Dữ liệu ngân hàng
    bank_name = data.get('bank_name')
    bank_account = data.get('bank_account')
    bank_owner_name = data.get('bank_owner_name')

    if not full_name:
        return {"success": False, "message": "Họ tên không được để trống!"}, 400

    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)
        
        # 1. Cập nhật bảng users
        cursor.execute("UPDATE users SET full_name = %s, phone = %s WHERE user_id = %s", (full_name, phone, user_id))
        
        # 2. Cập nhật bảng owners NẾU LÀ CHỦ SÂN
        cursor.execute("SELECT role_id FROM users WHERE user_id = %s", (user_id,))
        user = cursor.fetchone()
        
        if user and user['role_id'] == 2 and bank_name:
            # Kiểm tra xem chủ sân này đã có trong bảng owners chưa
            cursor.execute("SELECT owner_id FROM owners WHERE user_id = %s", (user_id,))
            owner = cursor.fetchone()
            
            if owner:
                cursor.execute("""
                    UPDATE owners 
                    SET bank_name = %s, bank_account = %s, bank_owner_name = %s 
                    WHERE user_id = %s
                """, (bank_name, bank_account, bank_owner_name, user_id))
            else:
                # Nếu chưa có thì Insert mới
                cursor.execute("""
                    INSERT INTO owners (user_id, bank_name, bank_account, bank_owner_name) 
                    VALUES (%s, %s, %s, %s)
                """, (user_id, bank_name, bank_account, bank_owner_name))

        connection.commit()

        # Lấy lại thông tin user gửi về
        cursor.execute("SELECT user_id, email, full_name, phone, role_id FROM users WHERE user_id = %s", (user_id,))
        updated_user = cursor.fetchone()

        return {"success": True, "message": "Cập nhật hồ sơ thành công!", "user": updated_user}, 200
    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()