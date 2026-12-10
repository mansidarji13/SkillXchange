from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from .config import Config


db = SQLAlchemy()
jwt = JWTManager()


def create_app():
    app = Flask(__name__)

    app.config.from_object(Config)

    db.init_app(app)
    jwt.init_app(app)

    CORS(app)

    from .routes.profile_routes import profile_bp
    app.register_blueprint(profile_bp, url_prefix="/api/profile")

    from .routes.auth_routes import auth_bp
    app.register_blueprint(auth_bp, url_prefix="/api/auth")

    from .routes.skill_routes import skill_bp
    app.register_blueprint(skill_bp, url_prefix="/api/skills")

    from .routes.exchange_routes import exchange_bp
    app.register_blueprint(exchange_bp, url_prefix="/api/exchanges")

    from .routes.dashboard_routes import dashboard_bp
    app.register_blueprint(dashboard_bp, url_prefix="/api/dashboard")

    from .routes.message_routes import message_bp
    app.register_blueprint(message_bp, url_prefix="/api/messages")

    from .routes.sessions_routes import sessions_bp
    app.register_blueprint(sessions_bp, url_prefix="/api/sessions")

    from .routes.review_routes import review_bp
    app.register_blueprint(review_bp, url_prefix="/api/reviews")

    from .routes.notification_routes import notification_bp
    app.register_blueprint(notification_bp, url_prefix="/api/notifications")

    @app.route("/")
    def home():
        return {
            "message": "SkillXchange backend is running",
            "status": "success"
        }

    @app.route("/api/db-test")
    def db_test():
        try:
            with db.engine.connect() as connection:
                connection.exec_driver_sql("SELECT 1")

            return {
                "message": "MySQL database connection is working",
                "status": "success"
            }

        except Exception as e:
            return {
                "message": "MySQL database connection failed",
                "status": "error",
                "error": str(e)
            }, 500

    return app