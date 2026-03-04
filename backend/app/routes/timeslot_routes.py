from flask import Blueprint, request, jsonify
from app.controllers.timeslot_controller import add_timeslot, get_timeslots, delete_timeslot

timeslot_bp = Blueprint('timeslot', __name__)

@timeslot_bp.route('/add', methods=['POST'])
def create_timeslot():
    data = request.get_json()
    response, status = add_timeslot(data)
    return jsonify(response), status

@timeslot_bp.route('/list/<int:court_id>', methods=['GET'])
def list_timeslots(court_id):
    response, status = get_timeslots(court_id)
    return jsonify(response), status

@timeslot_bp.route('/delete/<int:timeslot_id>', methods=['DELETE'])
def remove_timeslot(timeslot_id):
    response, status = delete_timeslot(timeslot_id)
    return jsonify(response), status