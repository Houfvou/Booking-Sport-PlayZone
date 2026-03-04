from flask import Blueprint, request, jsonify
from app.controllers.booking_controller import (
    create_booking, 
    process_payment, 
    get_bookings_by_role, 
    cancel_booking,
    get_court_matrix,
    confirm_payment_by_owner
)

booking_bp = Blueprint('booking', __name__)

@booking_bp.route('/create', methods=['POST'])
def make_booking():
    data = request.get_json()
    response, status = create_booking(data)
    return jsonify(response), status

@booking_bp.route('/pay', methods=['POST'])
def pay_booking():
    data = request.get_json()
    response, status = process_payment(data)
    return jsonify(response), status

@booking_bp.route('/list', methods=['GET'])
def list_bookings():
    role_id = request.args.get('role_id', type=int)
    user_id = request.args.get('user_id', type=int)
    owner_id = request.args.get('owner_id', type=int)
    response, status = get_bookings_by_role(role_id, user_id, owner_id)
    return jsonify(response), status

@booking_bp.route('/cancel/<int:booking_id>', methods=['PUT'])
def cancel(booking_id):
    response, status = cancel_booking(booking_id)
    return jsonify(response), status

@booking_bp.route('/matrix/<int:court_id>', methods=['GET'])
def matrix_view(court_id):
    date_str = request.args.get('date')
    response, status = get_court_matrix(court_id, date_str)
    return jsonify(response), status

# API duyệt tiền cho Chủ sân
@booking_bp.route('/confirm-payment/<int:booking_id>', methods=['PUT'])
def confirm_payment(booking_id):
    from app.controllers.booking_controller import confirm_payment_by_owner
    response, status = confirm_payment_by_owner(booking_id)
    return jsonify(response), status

@booking_bp.route('/court-config/<int:court_id>', methods=['GET'])
def get_config(court_id):
    from app.controllers.booking_controller import get_court_config
    response, status = get_court_config(court_id)
    return jsonify(response), status

@booking_bp.route('/court-config/<int:court_id>', methods=['POST'])
def save_config(court_id):
    from app.controllers.booking_controller import save_court_config
    data = request.get_json()
    response, status = save_court_config(court_id, data)
    return jsonify(response), status