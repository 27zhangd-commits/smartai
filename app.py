from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import os
import shutil
from pathlib import Path
import aiofiles
import requests
from typing import Optional

app = FastAPI(title="SmartAI", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory
UPLOAD_DIR = "uploads"
Path(UPLOAD_DIR).mkdir(exist_ok=True)

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Free AI API (using Hugging Face)
HUGGINGFACE_API = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1"
HF_TOKEN = os.getenv("HF_TOKEN", "")

@app.get("/")
async def root():
    return FileResponse("static/index.html")

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    try:
        file_path = Path(UPLOAD_DIR) / file.filename
        async with aiofiles.open(file_path, 'wb') as f:
            content = await file.read()
            await f.write(content)
        return JSONResponse({"message": "File uploaded successfully", "filename": file.filename})
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/analyze")
async def analyze_file(filename: str, query: Optional[str] = None):
    try:
        file_path = Path(UPLOAD_DIR) / filename
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")
        
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read()[:2000]  # Read first 2000 chars
        
        prompt = f"Analyze this content: {content[:500]}. Query: {query or 'Summarize'}"
        
        response = requests.post(
            HUGGINGFACE_API,
            headers={"Authorization": f"Bearer {HF_TOKEN}"},
            json={"inputs": prompt}
        )
        
        result = response.json()
        return JSONResponse({"analysis": result})
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/chat")
async def chat(message: str):
    try:
        response = requests.post(
            HUGGINGFACE_API,
            headers={"Authorization": f"Bearer {HF_TOKEN}"},
            json={"inputs": message}
        )
        result = response.json()
        return JSONResponse({"response": result})
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/files")
async def list_files():
    files = [f.name for f in Path(UPLOAD_DIR).glob("*")]
    return JSONResponse({"files": files})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)