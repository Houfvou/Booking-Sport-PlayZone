from flask import Flask
from flask_cors import CORS

def create_app():
    app = Flask(__name__)
    CORS(app) 
    

    from app.routes.auth_routes import auth_bp
    from app.routes.court_routes import court_bp
    from app.routes.timeslot_routes import timeslot_bp   
    from app.routes.booking_routes import booking_bp     
    from app.routes.user_routes import user_bp
    from app.routes.admin_routes import admin_bp

    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(court_bp, url_prefix='/api/courts')
    app.register_blueprint(timeslot_bp, url_prefix='/api/timeslots') 
    app.register_blueprint(booking_bp, url_prefix='/api/bookings')   
    app.register_blueprint(user_bp, url_prefix='/api/users')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    @app.route('/', methods=['GET'])
    def home():
        return {"message": "Server Backend Hệ thống đặt sân đang chạy rất mượt!"}, 200

    return app