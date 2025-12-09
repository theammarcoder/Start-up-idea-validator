from app import create_app
import os

# Set API key if not in environment
if not os.environ.get("GEMINI_API_KEY"):
    os.environ["GEMINI_API_KEY"] = "AIzaSyD-j6-szBsLygEpvAeR9oEaIJsnxC1SqY0"

if not os.environ.get("JWT_SECRET"):
    os.environ["JWT_SECRET"] = "dev-secret-key-change-in-production"

app = create_app()

if __name__ == "__main__":
    print("=" * 60)
    print("STARTUP VALIDATOR BACKEND SERVER")
    print("=" * 60)
    print(f"MongoDB: {'Connected' if hasattr(app, 'mongo') else 'Not connected'}")
    print(f"Gemini API Key: {'SET' if os.environ.get('GEMINI_API_KEY') else 'NOT SET'}")
    print("=" * 60)
    print("Starting server on http://0.0.0.0:8000")
    print("API Base: http://localhost:8000/api")
    print("Health Check: http://localhost:8000/api/health")
    print("=" * 60)
    print("Press Ctrl+C to stop")
    print("=" * 60)
    app.run(host="0.0.0.0", port=8000, debug=True)