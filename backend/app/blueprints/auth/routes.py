from flask import Blueprint, current_app, request
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity
from bson import ObjectId
from pydantic import ValidationError
import bcrypt
import secrets
import sys
from datetime import datetime, timedelta
from ...models.auth import RegisterInput, LoginInput, ForgotPasswordInput, ResetPasswordInput
from ...extensions import limiter

bp = Blueprint("auth", __name__)

def _json():
    return request.get_json(force=True, silent=False) or {}

def _user_by_email(email):
    # Normalize email: lowercase and strip whitespace (registration stores lowercase)
    email_norm = (email or "").strip().lower()
    try:
        return current_app.mongo["users"].find_one({"email": email_norm})
    except Exception as e:
        print(f"Error finding user by email: {e}", file=sys.stderr)
        return None

def _insert_user(email, password, name):
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")
    doc = {
        "email": (email or "").strip().lower(),
        "passwordHash": hashed,
        "name": name,
        "createdAt": datetime.utcnow(),
        "isPro": False,
        "plan": "free",
        "stripeCustomerId": None,
        "subscriptionId": None
    }
    res = current_app.mongo["users"].insert_one(doc)
    doc["_id"] = res.inserted_id
    return doc

def _verify_password(password, hashed):
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))

def _tokens_for(user):
    uid = str(user["_id"]) if isinstance(user["_id"], ObjectId) else user["_id"]
    claims = {"email": user["email"], "name": user.get("name", "")}
    access = create_access_token(identity=uid, additional_claims=claims)
    refresh = create_refresh_token(identity=uid, additional_claims=claims)
    return {"access": access, "refresh": refresh}

@bp.post("/register")
@limiter.limit("10/minute")
def register():
    try:
        payload = RegisterInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    if _user_by_email(payload.email):
        return {"code": "conflict", "message": "Email already registered"}, 409
    user = _insert_user(payload.email, payload.password, payload.name)
    tokens = _tokens_for(user)
    return {"user": {"_id": str(user["_id"]), "email": user["email"], "name": user["name"], "isPro": user.get("isPro", False)}, "tokens": tokens}

@bp.post("/login")
@limiter.limit("20/minute")
def login():
    try:
        payload = LoginInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    
    user = _user_by_email(payload.email)
    if not user:
        return {"code": "unauthorized", "message": "Invalid email or password"}, 401
    
    try:
        password_valid = _verify_password(payload.password, user["passwordHash"])
    except Exception as e:
        return {"code": "unauthorized", "message": "Invalid email or password"}, 401
    
    if not password_valid:
        return {"code": "unauthorized", "message": "Invalid email or password"}, 401
    
    tokens = _tokens_for(user)
    return {"user": {"_id": str(user["_id"]), "email": user["email"], "name": user.get("name", ""), "isPro": user.get("isPro", False)}, "tokens": tokens}

@bp.post("/refresh")
@limiter.limit("30/minute")
@jwt_required(refresh=True)
def refresh():
    uid = get_jwt_identity()
    user = current_app.mongo["users"].find_one({"_id": ObjectId(uid)})
    if not user:
        return {"code": "unauthorized", "message": "User not found"}, 401
    access = create_access_token(identity=uid, additional_claims={"email": user["email"], "name": user.get("name", "")})
    return {"access": access}

@bp.post("/forgot-password")
@limiter.limit("5/minute")
def forgot_password():
    try:
        payload = ForgotPasswordInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    user = _user_by_email(payload.email)
    if not user:
        # Don't reveal if email exists for security
        return {"message": "If an account exists with this email, a password reset link has been sent."}, 200
    # Generate reset token
    reset_token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=1)
    current_app.mongo["password_resets"].update_one(
        {"email": payload.email},
        {"$set": {"token": reset_token, "expires_at": expires_at, "used": False}},
        upsert=True
    )
    # In a real app, send email here. For now, return token for testing
    return {"message": "If an account exists with this email, a password reset link has been sent.", "token": reset_token}, 200

@bp.post("/reset-password")
@limiter.limit("10/minute")
def reset_password():
    try:
        payload = ResetPasswordInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    reset_record = current_app.mongo["password_resets"].find_one({"token": payload.token, "used": False})
    if not reset_record:
        return {"code": "invalid_token", "message": "Invalid or expired reset token"}, 400
    if reset_record["expires_at"] < datetime.utcnow():
        return {"code": "expired_token", "message": "Reset token has expired"}, 400
    user = _user_by_email(reset_record["email"])
    if not user:
        return {"code": "not_found", "message": "User not found"}, 404
    # Update password
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(payload.password.encode("utf-8"), salt).decode("utf-8")
    current_app.mongo["users"].update_one({"_id": user["_id"]}, {"$set": {"passwordHash": hashed}})
    # Mark token as used
    current_app.mongo["password_resets"].update_one({"_id": reset_record["_id"]}, {"$set": {"used": True}})
    return {"message": "Password reset successfully"}, 200