from app.models.db import get_db_connection
from werkzeug.security import generate_password_hash, check_password_hash # Thư viện mã hóa mật khẩu có sẵn của Flask

def register_user(data):
    # 1. Lấy dữ liệu từ Frontend gửi lên
    full_name = data.get('full_name')
    email = data.get('email')
    password = data.get('password')
    phone = data.get('phone')
    role_id = data.get('role_id') # 2: Owner (Chủ sân), 3: User (Người dùng)

    # Kiểm tra dữ liệu trống 
    if not full_name or not email or not password or not role_id:
        return {"success": False, "message": "Vui lòng nhập đầy đủ thông tin bắt buộc!"}, 400

    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối cơ sở dữ liệu!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)

        # 2. Kiểm tra xem email đã tồn tại chưa 
        cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        existing_user = cursor.fetchone()
        if existing_user:
            return {"success": False, "message": "Email đã tồn tại trong hệ thống!"}, 409

        # 3. Xử lý nghiệp vụ: Phân luồng trạng thái tài khoản 
        # role_id = 2 là Chủ sân (cần duyệt -> status = 0), role_id = 3 là User (hoạt động ngay -> status = 1)
        status = 0 if int(role_id) == 2 else 1

        # 4. Mã hóa mật khẩu 
        hashed_password = generate_password_hash(password)

        # 5. Lưu vào database
        sql_insert = """
            INSERT INTO users (full_name, email, password, phone, role_id, status)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor.execute(sql_insert, (full_name, email, hashed_password, phone, role_id, status))
        connection.commit()

        return {"success": True, "message": "Đăng ký tài khoản thành công!"}, 201

    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()
def login_user(data):
    from app.models.db import get_db_connection
    
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return {"success": False, "message": "Vui lòng nhập email và mật khẩu!"}, 400

    connection = get_db_connection()
    if not connection:
        return {"success": False, "message": "Lỗi kết nối CSDL!"}, 500

    try:
        cursor = connection.cursor(dictionary=True)
        # 1. Tìm user theo email
        cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()

        # 2. Xử lý Tài khoản không tồn tại
        if not user:
            return {"success": False, "message": "Tài khoản không tồn tại!"}, 404

        # 3. Kiểm tra xem tài khoản có bị khóa không 
        if user['status'] == 0:
            return {"success": False, "message": "Tài khoản đang chờ duyệt hoặc đã bị khóa!"}, 403

        # 4. Xử lý Kiểm tra mật khẩu
        if not check_password_hash(user['password'], password):
            return {"success": False, "message": "Sai email hoặc mật khẩu!"}, 401

        # 5. Xử lý Đăng nhập thành công
        # Trả về thông tin user
        user_data = {
            "user_id": user['user_id'],
            "full_name": user['full_name'],
            "email": user['email'],
            "role_id": user['role_id'],
            "phone": user.get('phone', '')
        }

        return {
            "success": True, 
            "message": "Đăng nhập thành công!",
            "user": user_data
        }, 200

    except Exception as e:
        return {"success": False, "message": f"Lỗi hệ thống: {str(e)}"}, 500
    finally:
        if connection.is_connected():
            cursor.close()
            connection.close()