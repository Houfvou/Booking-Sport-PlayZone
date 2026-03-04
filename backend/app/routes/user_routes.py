from flask import Blueprint, request, jsonify
from app.controllers.user_controller import update_user_profile

# Khởi tạo Blueprint cho user
user_bp = Blueprint('user', __name__)

# API: PUT /api/users/update/<user_id>
@user_bp.route('/update/<int:user_id>', methods=['PUT'])
def update_profile(user_id):
    data = request.get_json()
    response, status = update_user_profile(user_id, data)
    return jsonify(response), status