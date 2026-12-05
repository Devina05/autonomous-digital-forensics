from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from dotenv import load_dotenv
from detection import detect_suspicious_activity
import os

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

app = FastAPI(
    title="Autonomous Digital Forensics Platform",
    description="Linux-based Digital Forensics and Incident Timeline Reconstruction",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database model
class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String(100), nullable=False)
    source = Column(String(100))
    description = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow)
    severity = Column(String(20))
    details = Column(JSONB)


# Request model
class EventCreate(BaseModel):
    event_type: str
    source: str | None = None
    description: str | None = None
    severity: str | None = None
    details: dict | None = None


# Response model
class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_type: str
    source: str | None
    description: str | None
    timestamp: datetime
    severity: str | None
    details: dict | None


# Database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
def home():
    return {
        "message": "Digital Forensics Backend is running",
        "status": "active"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


# Receive and store forensic events
@app.post("/events", response_model=EventResponse)
def create_event(event: EventCreate, db: Session = Depends(get_db)):
    new_event = Event(**event.model_dump())

    db.add(new_event)
    db.commit()
    db.refresh(new_event)

    return new_event


# Retrieve forensic events
@app.get("/events", response_model=list[EventResponse])
def get_events(db: Session = Depends(get_db)):
    return db.query(Event).order_by(Event.timestamp.desc()).all()
@app.get("/detect")
def detect_events(db: Session = Depends(get_db)):
    return detect_suspicious_activity(db, Event)
