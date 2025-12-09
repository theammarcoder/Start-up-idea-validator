from flask import Flask
import os
from pymongo import MongoClient
from .config import Config
from .extensions import jwt, cors, limiter

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    jwt.init_app(app)
    origins_cfg = app.config.get("CORS_ORIGIN")
    if isinstance(origins_cfg, str) and "," in origins_cfg:
        origins = [o.strip() for o in origins_cfg.split(",") if o.strip()]
    else:
        origins = origins_cfg
    cors.init_app(app, resources={r"/api/*": {"origins": origins, "allow_headers": ["Authorization", "Content-Type", "Accept", "X-Requested-With"], "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]}}, supports_credentials=True)
    limiter.init_app(app)
    app.config.setdefault("RATELIMIT_DEFAULT", app.config.get("RATE_LIMIT_DEFAULT"))

    try:
        client = MongoClient(app.config["MONGO_URI"], serverSelectionTimeoutMS=3000)
        client.server_info()
        try:
            db = client.get_default_database()
        except Exception:
            db = None
        if db is None:
            db_name = os.environ.get("MONGO_DB_NAME") or app.config.get("MONGO_DB_NAME") or "startup_validator"
            db = client[db_name]
        app.mongo = db
    except Exception:
        from mongomock import MongoClient as MockClient
        client = MockClient()
        app.mongo = client["startup_validator"]
    app.mongo["users"].create_index("email", unique=True)

    from .blueprints.auth.routes import bp as auth_bp
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    from .blueprints.ideas.routes import bp as ideas_bp
    app.register_blueprint(ideas_bp, url_prefix="/api/ideas")
    from .blueprints.chat.routes import bp as chat_bp
    app.register_blueprint(chat_bp, url_prefix="/api/chat")
    from .blueprints.admin.routes import bp as admin_bp
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    from .blueprints.payment.routes import bp as payment_bp
    app.register_blueprint(payment_bp, url_prefix="/api/payment")

    @app.get("/api/health")
    def health():
        return {"ok": True}

    # Add Cache-Control headers to all responses to prevent caching of user data
    @app.after_request
    def add_cache_headers(response):
        # Prevent caching of API responses (especially authenticated endpoints)
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
        return response

    @jwt.unauthorized_loader
    def _unauthorized(err):
        return {"code": "unauthorized", "message": err or "Missing or invalid token"}, 401

    @jwt.invalid_token_loader
    def _invalid(err):
        return {"code": "invalid_token", "message": err}, 401

    @jwt.expired_token_loader
    def _expired(jwt_header, jwt_payload):
        return {"code": "token_expired", "message": "Token has expired"}, 401

    return app