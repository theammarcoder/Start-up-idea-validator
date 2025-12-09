#!/usr/bin/env python3
import sys
sys.path.insert(0, '.')
from app import create_app
from bson import ObjectId

app = create_app()

with app.app_context():
    print("Checking ideas collection...")
    ideas = list(app.mongo['ideas'].find({}).limit(10))
    print(f"Total ideas found: {len(ideas)}\n")
    
    for idea in ideas:
        print(f"ID: {idea.get('_id')}")
        print(f"userId: {idea.get('userId')} (type: {type(idea.get('userId'))})")
        print(f"Title: {idea.get('title')}")
        print(f"CreatedAt: {idea.get('createdAt')}")
        print("---")
    
    # Check if userId field is populated for all ideas
    ideas_without_userid = app.mongo['ideas'].find({"userId": {"$exists": False}})
    count = len(list(ideas_without_userid))
    print(f"\nIdeas without userId field: {count}")
    
    # Check for null userId
    ideas_null_userid = app.mongo['ideas'].find({"userId": None})
    count = len(list(ideas_null_userid))
    print(f"Ideas with null userId: {count}")
