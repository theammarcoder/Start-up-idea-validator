from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity
from pydantic import ValidationError
from datetime import datetime, timedelta
from bson import ObjectId
import time
from app.models.admin import AdminLoginInput

bp = Blueprint("admin", __name__)

# Hard-coded admin credentials
ADMIN_EMAIL = "ammar12@gmail.com"
ADMIN_PASSWORD = "Ammar12@"

def safe_objectid(oid):
    """Safely convert string to ObjectId, returning None if invalid."""
    if isinstance(oid, ObjectId):
        return oid
    if isinstance(oid, str) and ObjectId.is_valid(oid):
        return ObjectId(oid)
    return None

@bp.post("/login")
def admin_login():
    """Admin login with hard-coded credentials"""
    try:
        data = AdminLoginInput(**request.json)
    except ValidationError as e:
        return {"code": "validation_error", "errors": e.errors()}, 400
    
    # Check credentials
    if data.email != ADMIN_EMAIL or data.password != ADMIN_PASSWORD:
        return {"code": "invalid_credentials", "message": "Invalid email or password"}, 401
    
    # Create tokens with admin flag in additional claims
    # Use "admin" as the identity string (not an object)
    access_token = create_access_token(
        identity="admin",
        additional_claims={"email": ADMIN_EMAIL, "role": "admin"},
        expires_delta=timedelta(hours=24)
    )
    refresh_token = create_refresh_token(
        identity="admin",
        additional_claims={"email": ADMIN_EMAIL, "role": "admin"},
        expires_delta=timedelta(days=7)
    )
    
    return {
        "accessToken": access_token,
        "refreshToken": refresh_token,
        "admin": {
            "email": ADMIN_EMAIL,
            "role": "admin"
        }
    }, 200

@bp.get("/dashboard")
@jwt_required()
def get_dashboard_stats():
    """Get dashboard statistics"""
    try:
        identity = get_jwt_identity()
        from flask_jwt_extended import get_jwt
        claims = get_jwt()
        print(f"[ADMIN] dashboard called - identity: {identity}, claims: {claims}")
        
        # Check if user is admin (role is in claims, not identity)
        if claims.get("role") != "admin":
            print(f"[ADMIN] Access denied - role: {claims.get('role')}")
            return {"code": "forbidden", "message": "Admin access required"}, 403
        
        db = current_app.mongo
        
        # Get counts
        total_users = db["users"].count_documents({})
        total_ideas = db["ideas"].count_documents({})
        total_chats = db["chat_messages"].count_documents({})
        
        # Get recent users (last 7 days) - users use datetime for createdAt
        seven_days_ago = datetime.utcnow() - timedelta(days=7)
        recent_users = db["users"].count_documents({
            "createdAt": {"$gte": seven_days_ago}
        })
        
        # Get recent ideas - ideas use int timestamp for createdAt
        seven_days_ago_ts = int(time.time()) - (7 * 24 * 60 * 60)
        recent_ideas = db["ideas"].count_documents({
            "createdAt": {"$gte": seven_days_ago_ts}
        })
        
        return {
            "totalUsers": total_users,
            "totalIdeas": total_ideas,
            "totalChats": total_chats,
            "recentUsers": recent_users,
            "recentIdeas": recent_ideas
        }, 200
    except Exception as e:
        print(f"[ADMIN] ERROR in dashboard: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"code": "error", "message": str(e)}, 500

@bp.get("/users")
@jwt_required()
def get_users():
    """Get all users with pagination"""
    try:
        identity = get_jwt_identity()
        from flask_jwt_extended import get_jwt
        claims = get_jwt()
        print(f"[ADMIN] get_users called - identity: {identity}, claims: {claims}")
        
        if claims.get("role") != "admin":
            print(f"[ADMIN] Access denied - role: {claims.get('role')}")
            return {"code": "forbidden", "message": "Admin access required"}, 403
        
        db = current_app.mongo
        
        # Get pagination params
        page = int(request.args.get("page", 1))
        limit = int(request.args.get("limit", 20))
        search = request.args.get("search", "")
        print(f"[ADMIN] Fetching users - page: {page}, limit: {limit}, search: '{search}'")
        
        # Build query
        query = {}
        if search:
            query["$or"] = [
                {"email": {"$regex": search, "$options": "i"}},
                {"name": {"$regex": search, "$options": "i"}}
            ]
        
        # Get total count
        total = db["users"].count_documents(query)
        print(f"[ADMIN] Total users in database: {total}")
        
        # Get users
        users = list(db["users"].find(query)
                     .sort("createdAt", -1)
                     .skip((page - 1) * limit)
                     .limit(limit))
        
        print(f"[ADMIN] Retrieved {len(users)} users from database")
        
        # Convert ObjectId to string
        for user in users:
            user["_id"] = str(user["_id"])
            user.pop("password", None)  # Remove password hash
            user.pop("passwordHash", None)  # Remove password hash (alternative field name)
            # Ensure createdAt is serializable
            if isinstance(user.get("createdAt"), datetime):
                user["createdAt"] = user["createdAt"].isoformat()
        
        response_data = {
            "users": users,
            "total": total,
            "page": page,
            "limit": limit,
            "totalPages": (total + limit - 1) // limit
        }
        print(f"[ADMIN] Returning response with {len(users)} users")
        return response_data, 200
    except Exception as e:
        print(f"[ADMIN] ERROR in get_users: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"code": "error", "message": str(e)}, 500

@bp.delete("/users/<user_id>")
@jwt_required()
def delete_user(user_id):
    """Delete a user and all of their related data (ideas, chats)."""
    from flask_jwt_extended import get_jwt
    claims = get_jwt()
    if claims.get("role") != "admin":
        return {"code": "forbidden", "message": "Admin access required"}, 403
    
    db = current_app.mongo
    
    try:
        oid = safe_objectid(user_id)
        if not oid:
            # Try as string if not valid ObjectId (though unlikely for _id)
            oid = user_id

        # Delete user
        result = db["users"].delete_one({"_id": oid})
        
        if result.deleted_count == 0:
            return {"code": "not_found", "message": "User not found"}, 404
        
        # Also delete user's ideas and chats
        # Try both ObjectId and string for userId in related collections to be safe
        db["ideas"].delete_many({"userId": oid})
        if isinstance(oid, ObjectId):
            db["ideas"].delete_many({"userId": str(oid)})
            
        db["chat_messages"].delete_many({"userId": oid})
        if isinstance(oid, ObjectId):
            db["chat_messages"].delete_many({"userId": str(oid)})
        
        return {"message": "User deleted successfully"}, 200
    except Exception as e:
        return {"code": "error", "message": str(e)}, 500

@bp.get("/ideas")
@jwt_required()
def get_ideas():
    """Get all ideas with pagination"""
    try:
        identity = get_jwt_identity()
        from flask_jwt_extended import get_jwt
        claims = get_jwt()
        print(f"[ADMIN] get_ideas called - identity: {identity}, claims: {claims}")
        
        if claims.get("role") != "admin":
            print(f"[ADMIN] Access denied - role: {claims.get('role')}")
            return {"code": "forbidden", "message": "Admin access required"}, 403
        
        db = current_app.mongo
        
        # Get pagination params
        page = int(request.args.get("page", 1))
        limit = int(request.args.get("limit", 20))
        search = request.args.get("search", "")
        user_id = request.args.get("userId", "")
        print(f"[ADMIN] Fetching ideas - page: {page}, limit: {limit}, search: '{search}', userId: '{user_id}'")
        
        # Build query
        query = {}
        if search:
            query["$or"] = [
                {"title": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}},
                {"ideaText": {"$regex": search, "$options": "i"}}
            ]
        if user_id:
            uid = safe_objectid(user_id)
            if uid:
                query["userId"] = uid
            else:
                query["userId"] = user_id # Fallback to string
        
        # Get total count
        total = db["ideas"].count_documents(query)
        print(f"[ADMIN] Total ideas in database: {total}")
        
        # Get ideas
        ideas = list(db["ideas"].find(query)
                     .sort("createdAt", -1)
                     .skip((page - 1) * limit)
                     .limit(limit))
        
        print(f"[ADMIN] Retrieved {len(ideas)} ideas from database")
        
        # Convert ObjectId to string and enrich with user info
        for idea in ideas:
            # Always stringify the primary id
            idea["_id"] = str(idea["_id"])

            # Stringify userId so the whole document is JSON serializable
            if "userId" in idea:
                if isinstance(idea["userId"], ObjectId):
                    idea["userId"] = str(idea["userId"])

            # Expose a "description" field expected by the admin frontend
            if "description" not in idea and "ideaText" in idea:
                idea["description"] = idea.get("ideaText", "")
            
            # Get user info
            if idea.get("userId"):
                uid = idea["userId"]
                user = None
                # Try ObjectId lookup
                if isinstance(uid, ObjectId):
                    user = db["users"].find_one({"_id": uid})
                # Try string lookup
                elif isinstance(uid, str):
                    if ObjectId.is_valid(uid):
                        user = db["users"].find_one({"_id": ObjectId(uid)})
                    if not user:
                        user = db["users"].find_one({"_id": uid})
                
                if user:
                    idea["userEmail"] = user.get("email")
                    idea["userName"] = user.get("name")
                else:
                    print(f"[ADMIN] WARNING: Could not find user for userId: {uid}")
                    idea["userEmail"] = "Unknown"
                    idea["userName"] = "Unknown"
        
        response_data = {
            "ideas": ideas,
            "total": total,
            "page": page,
            "limit": limit,
            "totalPages": (total + limit - 1) // limit
        }
        print(f"[ADMIN] Returning response with {len(ideas)} ideas")
        return response_data, 200
    except Exception as e:
        print(f"[ADMIN] ERROR in get_ideas: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"code": "error", "message": str(e)}, 500

@bp.delete("/ideas/<idea_id>")
@jwt_required()
def delete_idea(idea_id):
    """Delete an idea"""
    from flask_jwt_extended import get_jwt
    claims = get_jwt()
    if claims.get("role") != "admin":
        return {"code": "forbidden", "message": "Admin access required"}, 403
    
    db = current_app.mongo
    
    try:
        oid = safe_objectid(idea_id) or idea_id
        result = db["ideas"].delete_one({"_id": oid})
        
        if result.deleted_count == 0:
            return {"code": "not_found", "message": "Idea not found"}, 404
        
        return {"message": "Idea deleted successfully"}, 200
    except Exception as e:
        return {"code": "error", "message": str(e)}, 500

@bp.get("/chats")
@jwt_required()
def get_chats():
    """Get all chat sessions"""
    try:
        identity = get_jwt_identity()
        from flask_jwt_extended import get_jwt
        claims = get_jwt()
        print(f"[ADMIN] get_chats called - identity: {identity}, claims: {claims}")
        
        if claims.get("role") != "admin":
            print(f"[ADMIN] Access denied - role: {claims.get('role')}")
            return {"code": "forbidden", "message": "Admin access required"}, 403
        
        db = current_app.mongo
        
        # Get pagination params
        page = int(request.args.get("page", 1))
        limit = int(request.args.get("limit", 20))
        user_id = request.args.get("userId", "")
        print(f"[ADMIN] Fetching chats - page: {page}, limit: {limit}, userId: '{user_id}'")
        
        # First, check total messages in database
        total_messages = db["chat_messages"].count_documents({})
        print(f"[ADMIN] Total chat messages in database: {total_messages}")
        
        # Build aggregation pipeline to group by sessionId
        pipeline = []
        
        if user_id:
            uid = safe_objectid(user_id) or user_id
            pipeline.append({"$match": {"userId": uid}})
        
        pipeline.extend([
            {
                "$group": {
                    "_id": "$sessionId",
                    "messageCount": {"$sum": 1},
                    "lastMessage": {"$max": "$timestamp"},
                    "userId": {"$first": "$userId"}
                }
            },
            {"$sort": {"lastMessage": -1}},
            {"$skip": (page - 1) * limit},
            {"$limit": limit}
        ])
        
        print(f"[ADMIN] Running aggregation pipeline...")
        sessions = list(db["chat_messages"].aggregate(pipeline))
        print(f"[ADMIN] Retrieved {len(sessions)} chat sessions from database")
        
        # Get total count
        count_pipeline = []
        if user_id:
            uid = safe_objectid(user_id) or user_id
            count_pipeline.append({"$match": {"userId": uid}})
            
        count_pipeline.append({"$group": {"_id": "$sessionId"}})
        count_pipeline.append({"$count": "total"})
        
        count_result = list(db["chat_messages"].aggregate(count_pipeline))
        total = count_result[0]["total"] if count_result else 0
        print(f"[ADMIN] Total unique sessions: {total}")
        
        # Enrich with user info
        for session in sessions:
            session["sessionId"] = session.pop("_id")

            # Ensure userId is JSON serializable for the frontend
            if "userId" in session and isinstance(session["userId"], ObjectId):
                session["userId"] = str(session["userId"])
            
            # Enrich user info
            if session.get("userId"):
                uid = session["userId"]
                user = None
                if isinstance(uid, ObjectId):
                    user = db["users"].find_one({"_id": uid})
                elif isinstance(uid, str):
                    if ObjectId.is_valid(uid):
                        user = db["users"].find_one({"_id": ObjectId(uid)})
                    if not user:
                        user = db["users"].find_one({"_id": uid})
                        
                if user:
                    session["userEmail"] = user.get("email")
                    session["userName"] = user.get("name")
                else:
                    print(f"[ADMIN] WARNING: Could not find user for userId: {uid}")
                    session["userEmail"] = "Unknown"
                    session["userName"] = "Unknown"
        
        response_data = {
            "sessions": sessions,
            "total": total,
            "page": page,
            "limit": limit,
            "totalPages": (total + limit - 1) // limit
        }
        print(f"[ADMIN] Returning response with {len(sessions)} sessions")
        return response_data, 200
    except Exception as e:
        print(f"[ADMIN] ERROR in get_chats: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"code": "error", "message": str(e)}, 500

@bp.delete("/chats/<session_id>")
@jwt_required()
def delete_chat_session(session_id):
    """Delete a chat session"""
    from flask_jwt_extended import get_jwt
    claims = get_jwt()
    if claims.get("role") != "admin":
        return {"code": "forbidden", "message": "Admin access required"}, 403
    
    db = current_app.mongo
    
    try:
        result = db["chat_messages"].delete_many({"sessionId": session_id})
        
        if result.deleted_count == 0:
            return {"code": "not_found", "message": "Chat session not found"}, 404
        
        return {"message": f"Chat session deleted ({result.deleted_count} messages)"}, 200
    except Exception as e:
        return {"code": "error", "message": str(e)}, 500

@bp.get("/chats/<session_id>/messages")
@jwt_required()
def get_chat_messages(session_id):
    """Get messages for a specific chat session"""
    from flask_jwt_extended import get_jwt
    claims = get_jwt()
    if claims.get("role") != "admin":
        return {"code": "forbidden", "message": "Admin access required"}, 403
    
    db = current_app.mongo
    
    messages = list(db["chat_messages"].find({"sessionId": session_id})
                   .sort("timestamp", 1))
    
    # Convert ObjectId to string
    for msg in messages:
        msg["_id"] = str(msg["_id"])
        if "userId" in msg:
            msg["userId"] = str(msg["userId"])
    
    return {"messages": messages}, 200

@bp.get("/stats/chat-activity")
@jwt_required()
def get_chat_activity():
    """Get chat activity statistics for the last 30 days"""
    try:
        from flask_jwt_extended import get_jwt
        claims = get_jwt()
        if claims.get("role") != "admin":
            return {"code": "forbidden", "message": "Admin access required"}, 403
        
        db = current_app.mongo
        
        # Calculate date range (last 30 days)
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=30)
        
        # Aggregation pipeline
        pipeline = [
            {
                "$match": {
                    "timestamp": {"$gte": start_date, "$lte": end_date}
                }
            },
            {
                "$group": {
                    "_id": {
                        "$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}
                    },
                    "count": {"$sum": 1}
                }
            },
            {
                "$sort": {"_id": 1}
            }
        ]
        
        results = list(db["chat_messages"].aggregate(pipeline))
        
        # Fill in missing dates with 0
        date_map = {r["_id"]: r["count"] for r in results}
        final_data = []
        
        current = start_date
        while current <= end_date:
            date_str = current.strftime("%Y-%m-%d")
            final_data.append({
                "date": date_str,
                "value": date_map.get(date_str, 0)
            })
            current += timedelta(days=1)
            
        return {"data": final_data}, 200
    except Exception as e:
        print(f"[ADMIN] ERROR in get_chat_activity: {str(e)}")
        return {"code": "error", "message": str(e)}, 500

@bp.get("/stats/user-growth")
@jwt_required()
def get_user_growth():
    """Get cumulative user growth statistics for the last 30 days"""
    try:
        from flask_jwt_extended import get_jwt
        claims = get_jwt()
        if claims.get("role") != "admin":
            return {"code": "forbidden", "message": "Admin access required"}, 403
        
        db = current_app.mongo
        
        # Calculate date range (last 30 days)
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=30)
        
        # 1. Get total users count BEFORE the start date
        initial_count = db["users"].count_documents({
            "createdAt": {"$lt": start_date}
        })
        
        # 2. Get daily new users in the range
        pipeline = [
            {
                "$match": {
                    "createdAt": {"$gte": start_date, "$lte": end_date}
                }
            },
            {
                "$group": {
                    "_id": {
                        "$dateToString": {"format": "%Y-%m-%d", "date": "$createdAt"}
                    },
                    "count": {"$sum": 1}
                }
            },
            {
                "$sort": {"_id": 1}
            }
        ]
        
        daily_new = list(db["users"].aggregate(pipeline))
        daily_map = {r["_id"]: r["count"] for r in daily_new}
        
        # 3. Build cumulative data
        final_data = []
        current_count = initial_count
        current = start_date
        
        while current <= end_date:
            date_str = current.strftime("%Y-%m-%d")
            new_users = daily_map.get(date_str, 0)
            current_count += new_users
            
            final_data.append({
                "date": date_str,
                "value": current_count
            })
            current += timedelta(days=1)
            
        return {"data": final_data}, 200
    except Exception as e:
        print(f"[ADMIN] ERROR in get_user_growth: {str(e)}")
        return {"code": "error", "message": str(e)}, 500
