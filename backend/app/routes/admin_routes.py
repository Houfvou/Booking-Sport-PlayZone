from flask import Blueprint, jsonify, request
from app.models.db import get_db_connection

admin_bp = Blueprint('admin', __name__)

# 1. LẤY TOÀN BỘ DỮ LIỆU HỆ THỐNG CHO ADMIN
@admin_bp.route('/dashboard-data', methods=['GET'])
def get_dashboard_data():
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        # Lấy danh sách users
        cursor.execute("SELECT user_id, full_name, email, phone, role_id, status FROM users")
        users = cursor.fetchall()
        
        # Lấy danh sách bookings kèm tên môn thể thao
        cursor.execute("""
            SELECT b.*, c.court_name, c.sport_type 
            FROM bookings b 
            JOIN courts c ON b.court_id = c.court_id
        """)
        bookings = cursor.fetchall()
        
        return jsonify({"success": True, "users": users, "bookings": bookings}), 200
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn.is_connected(): cursor.close(); conn.close()

# 2. DUYỆT CHỦ SÂN / KHÓA TÀI KHOẢN
@admin_bp.route('/toggle-user-status/<int:user_id>', methods=['PUT'])
def toggle_user_status(user_id):
    data = request.json
    new_status = data.get('status')
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET status = %s WHERE user_id = %s", (new_status, user_id))
        conn.commit()
        return jsonify({"success": True, "message": "Cập nhật thành công!"})
    finally:
        if conn.is_connected(): cursor.close(); conn.close()

# 3. XÓA SÂN VÀO THÙNG RÁC
@admin_bp.route('/delete-court/<int:court_id>', methods=['DELETE'])
def admin_delete_court(court_id):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        # Chuyển status = -1 nghĩa là vào Thùng rác
        cursor.execute("UPDATE courts SET status = -1 WHERE court_id = %s", (court_id,))
        conn.commit()
        return jsonify({"success": True, "message": "Đã chuyển sân vào Thùng rác!"})
    finally:
        if conn.is_connected(): cursor.close(); conn.close()

# 4. KHÔI PHỤC SÂN TỪ THÙNG RÁC
@admin_bp.route('/restore-court/<int:court_id>', methods=['PUT'])
def admin_restore_court(court_id):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE courts SET status = 1 WHERE court_id = %s", (court_id,))
        conn.commit()
        return jsonify({"success": True, "message": "Khôi phục sân thành công!"})
    finally:
        if conn.is_connected(): cursor.close(); conn.close()

# 5. ADMIN SỬA THÔNG TIN SÂN
@admin_bp.route('/update-court/<int:court_id>', methods=['PUT'])
def admin_update_court(court_id):
    data = request.json
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        sql = """UPDATE courts SET court_name=%s, location=%s, sport_type=%s, description=%s, status=%s WHERE court_id=%s"""
        cursor.execute(sql, (data.get('court_name'), data.get('location'), data.get('sport_type'), data.get('description'), data.get('status'), court_id))
        conn.commit()
        return jsonify({"success": True, "message": "Cập nhật thành công!"})
    finally:
        if conn.is_connected(): cursor.close(); conn.close()