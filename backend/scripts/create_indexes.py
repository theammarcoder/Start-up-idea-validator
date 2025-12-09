import os
import sys
from pymongo import MongoClient, ASCENDING

# Add parent directory to path to import config
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.config import Config

def create_indexes():
    print("Connecting to MongoDB...")
    client = MongoClient(Config.MONGO_URI)
    db = client.get_database()
    
    print("Creating indexes...")

    # Index for ideas collection
    print("Indexing ideas collection...")
    db.ideas.create_index([("userId", ASCENDING), ("createdAt", -1)])

    # Index for chat_messages collection
    print("Indexing chat_messages collection...")
    db.chat_messages.create_index([("userId", ASCENDING), ("timestamp", -1)])
    db.chat_messages.create_index([("sessionId", ASCENDING), ("userId", ASCENDING)])

    # Index for votes collection
    print("Indexing votes collection...")
    db.votes.create_index([("ideaId", ASCENDING), ("voteValue", ASCENDING)])
    db.votes.create_index([("ideaId", ASCENDING), ("userId", ASCENDING)], unique=True)

    print("Indexes created successfully!")

if __name__ == "__main__":
    create_indexes()
