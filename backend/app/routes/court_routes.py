from flask import Blueprint, request, jsonify, send_from_directory
from app.controllers.court_controller import add_court, get_courts_by_owner, update_court, delete_court, get_all_courts, change_court_status
import os
from werkzeug.utils import secure_filename
import time

# 2 hàm tạo/xóa sân dành riêng cho Chủ sân
try:
    from app.controllers.court_controller import create_court_by_owner, delete_court_by_owner
except ImportError:
    pass

# nhánh router cho chức năng quản lý sân
court_bp = Blueprint('court', __name__)

#  ROUTES CHO CHỦ SÂN

# create
@court_bp.route('/create', methods=['POST'])
def create_court():
    data = request.get_json()
    try:
        # hàm hỗ trợ lấy user_id
        response, status_code = create_court_by_owner(data)
    except NameError:
        response, status_code = add_court(data)
    return jsonify(response), status_code

@court_bp.route('/list/owner/<int:owner_id>', methods=['GET'])
def list_courts_by_owner(owner_id):
    response, status_code = get_courts_by_owner(owner_id)
    return jsonify(response), status_code

# API Sửa sân
@court_bp.route('/update/<int:court_id>', methods=['PUT'])
def edit_court(court_id):
    data = request.get_json()
    owner_id = data.get('owner_id') 
    response, status_code = update_court(court_id, data, owner_id)
    return jsonify(response), status_code

# API Xóa sân
@court_bp.route('/delete/<int:court_id>', methods=['DELETE'])
def remove_court(court_id):
    try:
        # Dùng hàm xóa triệt để
        response, status_code = delete_court_by_owner(court_id)
    except NameError:
        data = request.get_json() or {}
        owner_id = data.get('owner_id')
        response, status_code = delete_court(court_id, owner_id)
    return jsonify(response), status_code


# ROUTES CHO ADMIN

# API Xem tất cả sân
@court_bp.route('/list/all', methods=['GET'])
def list_all_courts():
    response, status_code = get_all_courts()
    return jsonify(response), status_code

# API Khóa/Mở khóa sân
@court_bp.route('/status/<int:court_id>', methods=['PATCH'])
def update_court_status(court_id):
    data = request.get_json()
    new_status = data.get('status') 
    response, status_code = change_court_status(court_id, new_status)
    return jsonify(response), status_code

# API TỰ ĐỘNG PHÂN LUỒNG
@court_bp.route('/view', methods=['GET'])
def view_courts_by_role():
    role_id = request.args.get('role_id', type=int)
    #Nhận user_id từ Frontend thay vì owner_id
    user_id = request.args.get('user_id', type=int)

    if not role_id:
        return jsonify({"success": False, "message": "Thiếu thông tin quyền (role_id)!"}), 400

    # 1. Admin (Xem tất cả)
    if role_id == 1:
        response, status_code = get_all_courts()
        return jsonify(response), status_code
        
    # 2. Chủ sân (Chỉ xem sân của mình)
    elif role_id == 2:
        if not user_id:
            return jsonify({"success": False, "message": "Thiếu user_id!"}), 400
            
        # Tự động lấy owner_id từ user_id
        from app.models.db import get_db_connection
        connection = get_db_connection()
        owner_id = None
        if connection:
            cursor = connection.cursor(dictionary=True)
            cursor.execute("SELECT owner_id FROM owners WHERE user_id = %s", (user_id,))
            owner = cursor.fetchone()
            if owner:
                owner_id = owner['owner_id']
            cursor.close()
            connection.close()

        # Nếu có owner_id thì gọi hàm lấy sân, nếu không thì trả về mảng rỗng
        if owner_id:
            response, status_code = get_courts_by_owner(owner_id)
            return jsonify(response), status_code
        else:
            return jsonify({"success": True, "data": []}), 200
            
    # 3. Khách hàng
    elif role_id == 3:
        response, status_code = get_all_courts()
        return jsonify(response), status_code
        
    else:
        return jsonify({"success": False, "message": "Quyền không hợp lệ!"}), 403
    
# 1. TẠO THƯ MỤC LƯU ẢNH
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(CURRENT_DIR, 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@court_bp.route('/get-image/<filename>')
def get_image(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)

@court_bp.route('/upload-image', methods=['POST'])
def upload_image():
    if 'image' not in request.files:
        return jsonify({"success": False, "message": "Không tìm thấy file ảnh!"}), 400
        
    file = request.files['image']
    if file.filename == '':
        return jsonify({"success": False, "message": "Chưa chọn file!"}), 400
        
    if file:
        filename = secure_filename(file.filename)
        unique_filename = f"{int(time.time())}_{filename}"
        
        filepath = os.path.join(UPLOAD_FOLDER, unique_filename)
        file.save(filepath)

        base_url = request.host_url.rstrip('/') 

        image_url = f"{base_url}/api/courts/get-image/{unique_filename}"
        
        return jsonify({"success": True, "image_url": image_url}), 200