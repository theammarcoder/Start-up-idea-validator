from flask import Blueprint, current_app, request, Response, stream_with_context
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from pydantic import BaseModel, Field, ValidationError
from ...extensions import limiter
from ...services import gemini
import json
import time

bp = Blueprint("ideas", __name__)

class ValidateInput(BaseModel):
    title: str = Field(min_length=1)
    ideaText: str = Field(min_length=10)
    model: str | None = Field(default="flash")

class CreateIdeaInput(BaseModel):
    title: str
    ideaText: str
    analysisReport: dict
    feasibilityScore: int

class VoteInput(BaseModel):
    voteValue: int = Field(ge=-1, le=1)

def _json():
    return request.get_json(force=True, silent=False) or {}

def sse_event(event: str, data: dict):
    # Ensure proper SSE format with double newlines
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"

@bp.post("/validate")
@jwt_required()
@limiter.limit("5/minute")
def validate():
    try:
        payload = ValidateInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400

    print(f"DEBUG: Starting validation for idea: {payload.title}")

    def generator():
        yield sse_event("progress", {"message": "Starting analysis"})
        try:
            chunk_count = 0
            print(f"DEBUG: Calling gemini.stream_markdown for {payload.title}")
            for text in gemini.stream_markdown(payload.title, payload.ideaText, payload.model or "flash"):
                chunk_count += 1
                yield sse_event("section", {"markdown": text})
            
            print(f"DEBUG: Finished streaming. Total chunks: {chunk_count}")
            if chunk_count == 0:
                print("ERROR: No chunks received from Gemini")
                yield sse_event("error", {"message": "No response received from AI model"})
        except Exception as ex:
            import traceback
            error_msg = str(ex)
            print(f"ERROR: Exception during validation streaming: {error_msg}")
            traceback.print_exc()
            yield sse_event("error", {"message": f"Analysis failed: {error_msg}"})
        yield sse_event("done", {"ok": True})

    return Response(
        stream_with_context(generator()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )

def _parse_sections(markdown: str):
    sections = []
    lines = markdown.split("\n")
    current = None
    for line in lines:
        if line.startswith('#'):
            if current:
                sections.append({
                    'type': current['type'],
                    'markdown': f"# {current['type']}\n" + "\n".join(current['content'])
                })
            heading = line.lstrip('#').strip()
            current = { 'type': heading, 'content': [] }
        elif current:
            current['content'].append(line)
    if current:
        sections.append({
            'type': current['type'],
            'markdown': f"# {current['type']}\n" + "\n".join(current['content'])
        })
    return sections

def _extract_score(markdown: str):
    import re
    m = re.search(r"Feasibility Score[:\s]*(\d+)", markdown, re.IGNORECASE)
    return int(m.group(1)) if m else 50

@bp.post("/validate_sync")
@jwt_required()
@limiter.limit("10/minute")
def validate_sync():
    try:
        payload = ValidateInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    try:
        md = gemini.generate_markdown(payload.title, payload.ideaText, payload.model or "flash")
        sections = _parse_sections(md)
        score = _extract_score(md)
        return {"ok": True, "markdown": md, "sections": sections, "feasibilityScore": score}
    except Exception as ex:
        return {"code": "analysis_error", "message": str(ex)}, 500

@bp.post("")
@jwt_required()
def create():
    try:
        payload = CreateIdeaInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    print(f"DEBUG: Received create idea request. Title: {payload.title}")
    uid = get_jwt_identity()
    print(f"DEBUG: User ID from token: {uid}")
    doc = {
        "userId": ObjectId(uid),
        "title": payload.title,
        "ideaText": payload.ideaText,
        "analysisReport": payload.analysisReport,
        "feasibilityScore": payload.feasibilityScore,
        "createdAt": int(time.time()),
        "updatedAt": int(time.time()),
    }
    try:
        res = current_app.mongo["ideas"].insert_one(doc)
        print(f"DEBUG: Idea saved to MongoDB. Inserted ID: {res.inserted_id}")
        doc["_id"] = res.inserted_id
    except Exception as e:
        print(f"DEBUG: Error saving idea to MongoDB: {e}")
        raise e
    return {"idea": {**doc, "_id": str(doc["_id"]), "userId": str(doc["userId"])}}

@bp.get("")
@jwt_required()
def list_ideas():
    uid = get_jwt_identity()
    print(f"DEBUG list_ideas: uid={uid}, type={type(uid)}")
    uid_obj = ObjectId(uid) if isinstance(uid, str) else uid
    print(f"DEBUG list_ideas: uid_obj={uid_obj}")
    items = []
    # Strictly filter by userId - handle both ObjectId and string types
    cursor = current_app.mongo["ideas"].find(
        {"$or": [{"userId": uid_obj}, {"userId": str(uid_obj)}]}, 
        {"title": 1, "ideaText": 1, "feasibilityScore": 1, "createdAt": 1, "_id": 1}
    ).sort("createdAt", -1).limit(50)
    for it in cursor:
        it["_id"] = str(it["_id"])
        # Never include userId in response for list endpoint
        items.append(it)
    print(f"DEBUG list_ideas: returning {len(items)} items for user {uid}")
    return {"items": items}

@bp.get("/<id>")
@jwt_required()
def get_idea(id):
    uid = get_jwt_identity()
    print(f"DEBUG get_idea: uid={uid}, type={type(uid)}, id={id}")
    uid_obj = ObjectId(uid) if isinstance(uid, str) else uid
    
    # Optimize with aggregation - handle both ObjectId and string userId types
    pipeline = [
        {"$match": {"_id": ObjectId(id), "$or": [{"userId": uid_obj}, {"userId": str(uid_obj)}]}},
        {"$lookup": {
            "from": "votes",
            "let": {"idea_id": "$_id"},
            "pipeline": [
                {"$match": {"$expr": {"$eq": ["$ideaId", "$$idea_id"]}}}
            ],
            "as": "all_votes"
        }},
        {"$addFields": {
            "upvotes": {
                "$size": {
                    "$filter": {
                        "input": "$all_votes",
                        "as": "v",
                        "cond": {"$eq": ["$$v.voteValue", 1]}
                    }
                }
            },
            "downvotes": {
                "$size": {
                    "$filter": {
                        "input": "$all_votes",
                        "as": "v",
                        "cond": {"$eq": ["$$v.voteValue", -1]}
                    }
                }
            },
            "userVote": {
                "$filter": {
                    "input": "$all_votes",
                    "as": "v",
                    "cond": {"$eq": ["$$v.userId", ObjectId(uid)]}
                }
            }
        }}
    ]
    
    docs = list(current_app.mongo["ideas"].aggregate(pipeline))
    if not docs:
        print(f"DEBUG get_idea: Idea not found or not owned by user {uid}")
        return {"code": "not_found", "message": "Idea not found"}, 404
        
    doc = docs[0]
    
    # Verify ownership - strict check
    print(f"DEBUG get_idea: doc['userId']={doc['userId']}, uid_obj={uid_obj}")
    if str(doc["userId"]) != str(uid_obj):
        print(f"DEBUG get_idea: SECURITY VIOLATION - Attempt to access idea owned by different user. Requested by: {uid}, Owned by: {doc['userId']}")
        return {"code": "not_found", "message": "Idea not found"}, 404

    doc["_id"] = str(doc["_id"])
    doc["userId"] = str(doc["userId"])
    
    user_vote_val = 0
    if doc.get("userVote") and len(doc["userVote"]) > 0:
        user_vote_val = doc["userVote"][0]["voteValue"]
        
    doc["votes"] = {
        "up": doc.get("upvotes", 0),
        "down": doc.get("downvotes", 0),
        "score": doc.get("upvotes", 0) - doc.get("downvotes", 0),
        "userVote": user_vote_val
    }
    
    # Cleanup temporary fields
    doc.pop("all_votes", None)
    doc.pop("upvotes", None)
    doc.pop("downvotes", None)
    
    return {"idea": doc}

@bp.post("/<id>/vote")
@jwt_required()
@limiter.limit("10/minute")
def vote_idea(id):
    try:
        payload = VoteInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
    uid = get_jwt_identity()
    print(f"DEBUG vote_idea: uid={uid}, type={type(uid)}")
    uid_obj = ObjectId(uid) if isinstance(uid, str) else uid
    idea = current_app.mongo["ideas"].find_one({"_id": ObjectId(id), "$or": [{"userId": uid_obj}, {"userId": str(uid_obj)}]})
    if not idea:
        return {"code": "not_found", "message": "Idea not found or not owned by user"}, 404

    # Only allow voting on your own ideas (or adjust logic if public voting is desired)
    current_app.mongo["votes"].update_one(
        {"userId": uid_obj, "ideaId": ObjectId(id)},
        {"$set": {"voteValue": payload.voteValue, "createdAt": int(time.time())}},
        upsert=True
    )

    return {"message": "Vote recorded successfully"}

@bp.delete("/<id>")
@jwt_required()
def delete_idea(id):
    uid = get_jwt_identity()
    print(f"DEBUG delete_idea: uid={uid}, type={type(uid)}")
    uid_obj = ObjectId(uid) if isinstance(uid, str) else uid
    result = current_app.mongo["ideas"].delete_one({"_id": ObjectId(id), "$or": [{"userId": uid_obj}, {"userId": str(uid_obj)}]})
    
    if result.deleted_count == 0:
        return {"code": "not_found", "message": "Idea not found or unauthorized"}, 404
        
    return {"message": "Idea deleted successfully"}

@bp.put("/<id>")
@jwt_required()
@limiter.limit("5/minute")
def update_idea(id):
    try:
        payload = ValidateInput(**_json())
    except ValidationError as e:
        return {"code": "bad_request", "message": "Invalid input", "details": e.errors()}, 400
        
    uid = get_jwt_identity()
    
    # Verify ownership - handle both ObjectId and string userId types
    uid_obj = ObjectId(uid) if isinstance(uid, str) else uid
    existing = current_app.mongo["ideas"].find_one({"_id": ObjectId(id), "$or": [{"userId": uid_obj}, {"userId": str(uid_obj)}]})
    if not existing:
        return {"code": "not_found", "message": "Idea not found or unauthorized"}, 404

    # Re-analyze
    try:
        md = gemini.generate_markdown(payload.title, payload.ideaText, payload.model or "flash")
        sections = _parse_sections(md)
        score = _extract_score(md)
        
        analysis_report = {
            "markdown": md,
            "sections": sections
        }
        
        current_app.mongo["ideas"].update_one(
            {"_id": ObjectId(id)},
            {
                "$set": {
                    "title": payload.title,
                    "ideaText": payload.ideaText,
                    "analysisReport": analysis_report,
                    "feasibilityScore": score,
                    "updatedAt": int(time.time())
                }
            }
        )
        
        updated_doc = current_app.mongo["ideas"].find_one({"_id": ObjectId(id)})
        updated_doc["_id"] = str(updated_doc["_id"])
        updated_doc["userId"] = str(updated_doc["userId"])
        
        return {"idea": updated_doc}
        
    except Exception as ex:
        return {"code": "analysis_error", "message": str(ex)}, 500