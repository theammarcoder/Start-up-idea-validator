#!/usr/bin/env python3
"""Start backend server with proper configuration"""
import os
import sys

from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Ensure we're in the right directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    from app import create_app
    
    app = create_app()
    
    print("=" * 60)
    print("STARTUP VALIDATOR BACKEND")
    print("=" * 60)
    print(f"MongoDB: {'Connected' if hasattr(app, 'mongo') else 'Not connected'}")
    print(f"Gemini API Key: {'SET' if os.environ.get('GEMINI_API_KEY') else 'NOT SET'}")
    print("=" * 60)
    print("Starting server on http://0.0.0.0:8000")
    print("Press Ctrl+C to stop")
    print("=" * 60)
    
    try:
        app.run(host="0.0.0.0", port=8000, debug=True)
    except KeyboardInterrupt:
        print("\nServer stopped.")
        sys.exit(0)
