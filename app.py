import uvicorn
import os
import sys

if __name__ == "__main__":
    # Add the current directory to sys.path to ensure backend module is found
    # This allows running 'python app.py' from the root directory
    current_dir = os.path.dirname(os.path.abspath(__file__))
    sys.path.append(current_dir)
    
    print("Starting Aerothon Backend Server...")
    # Run the uvicorn server programmatically
    # equivalent to: uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
