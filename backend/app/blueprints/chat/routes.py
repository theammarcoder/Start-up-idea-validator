from flask import Blueprint, current_app, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from pydantic import ValidationError
import time
from ...models.chat import SaveMessageInput, GetMessagesQuery
from ...extensions import limiter

bp = Blueprint("chat", __name__)

def _json():
    return request.get_json(force=True, silent=False) or {}

@bp.post("/messages")
@jwt_required()
@limiter.limit("30/minute")
def save_message():
    """Save a chat message to the database"""
    try:
        payload = SaveMessageInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    
    print(f"DEBUG: Received save_message request. Payload: {payload}")
    uid = get_jwt_identity()
    print(f"DEBUG: User ID from token: {uid}")
    
    # Create message document
    doc = {
        "userId": ObjectId(uid),
        "sessionId": payload.sessionId,
        "role": payload.role,
        "content": payload.content,
        "metadata": payload.metadata or {},
        "timestamp": int(time.time()),
        "createdAt": time.time()
    }
    
    try:
        res = current_app.mongo["chat_messages"].insert_one(doc)
        print(f"DEBUG: Message saved to MongoDB. Inserted ID: {res.inserted_id}")
        doc["_id"] = res.inserted_id
    except Exception as e:
        print(f"DEBUG: Error saving message to MongoDB: {e}")
        raise e
    
    return {
        "message": {
            "_id": str(doc["_id"]),
            "userId": str(doc["userId"]),
            "sessionId": doc["sessionId"],
            "role": doc["role"],
            "content": doc["content"],
            "metadata": doc["metadata"],
            "timestamp": doc["timestamp"]
        }
    }

@bp.get("/messages")
@jwt_required()
def get_messages():
    """Retrieve chat messages, optionally filtered by sessionId"""
    uid = get_jwt_identity()
    
    # Parse query parameters
    session_id = request.args.get("sessionId")
    limit = int(request.args.get("limit", "50"))
    limit = min(max(limit, 1), 500)  # Clamp between 1 and 500
    
    # Build query
    query = {"userId": ObjectId(uid)}
    if session_id:
        query["sessionId"] = session_id
    
    # Fetch messages
    messages = []
    cursor = current_app.mongo["chat_messages"].find(query, {"sessionId": 1, "role": 1, "content": 1, "timestamp": 1, "_id": 1}).sort("timestamp", 1).limit(limit)

    for msg in cursor:
        messages.append({
            "_id": str(msg["_id"]),
            "sessionId": msg["sessionId"],
            "role": msg["role"],
            "content": msg["content"],
            "timestamp": msg["timestamp"]
        })

    return {"messages": messages}

@bp.get("/sessions")
@jwt_required()
def get_sessions():
    """Get list of unique chat sessions for the user"""
    uid = get_jwt_identity()
    
    # Aggregate to get distinct sessionIds with latest message timestamp
    pipeline = [
        {"$match": {"userId": ObjectId(uid)}},
        {"$sort": {"timestamp": -1}},
        {"$group": {
            "_id": "$sessionId",
            "lastTimestamp": {"$first": "$timestamp"},
            "messageCount": {"$sum": 1},
            "lastRole": {"$first": "$role"},
            "lastContent": {"$first": "$content"}
        }},
        {"$sort": {"lastTimestamp": -1}},
        {"$limit": 50}
    ]
    
    results = list(current_app.mongo["chat_messages"].aggregate(pipeline))
    
    sessions = []
    for result in results:
        sessions.append({
            "sessionId": result["_id"],
            "lastTimestamp": result["lastTimestamp"],
            "messageCount": result["messageCount"],
            "preview": {
                "role": result["lastRole"],
                "content": result["lastContent"][:100] + "..." if len(result["lastContent"]) > 100 else result["lastContent"]
            }
        })
    
    return {"sessions": sessions}

@bp.get("/stats/activity")
@jwt_required()
def get_chat_activity():
    """Get chat activity statistics for the current user (last 30 days)"""
    try:
        uid = get_jwt_identity()
        db = current_app.mongo
        
        # Calculate date range (last 30 days)
        from datetime import datetime, timedelta
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=30)
        
        # Aggregation pipeline
        pipeline = [
            {
                "$match": {
                    "userId": ObjectId(uid),
                    "timestamp": {"$gte": start_date.timestamp()} # timestamp is int/float in chat_messages
                }
            },
            {
                "$project": {
                    "date": {
                        "$dateToString": {
                            "format": "%Y-%m-%d", 
                            "date": {"$toDate": {"$multiply": ["$timestamp", 1000]}}
                        }
                    }
                }
            },
            {
                "$group": {
                    "_id": "$date",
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
        print(f"[CHAT] ERROR in get_chat_activity: {str(e)}")
        return {"code": "error", "message": str(e)}, 500
