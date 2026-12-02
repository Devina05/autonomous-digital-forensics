from fastapi import FastAPI

app = FastAPI(
    title="Autonomous Digital Forensics Platform",
    description="Linux-based Digital Forensics and Incident Timeline Reconstruction",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Digital Forensics Backend is running",
        "status": "active"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
