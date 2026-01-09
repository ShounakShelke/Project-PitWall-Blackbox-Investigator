from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.utils.db_init import init_db
from backend.routers import auth, investigations, upload, admin, manuals

app = FastAPI(title="Aerothon Flight Investigator API")


origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://localhost:8080",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    conn = init_db()

    from backend.utils.db_init import ensure_schema
    ensure_schema(conn)
    conn.close()


from fastapi.staticfiles import StaticFiles
from pathlib import Path

# Static files for manuals and uploads
root_dir = Path(__file__).resolve().parent.parent
data_dir = root_dir / "data"
app.mount("/data", StaticFiles(directory=str(data_dir)), name="data")

app.include_router(auth.router)
app.include_router(investigations.router)
app.include_router(upload.router)
app.include_router(admin.router)
app.include_router(manuals.router)

@app.get("/")
async def root():
    return {"message": "Flight Investigator API is running (Modular Structure)"}

if __name__ == "__main__":
    import uvicorn
   
    conn = init_db()
    from backend.utils.db_init import ensure_schema
    ensure_schema(conn)
    conn.close()
    
    print("Starting server...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
